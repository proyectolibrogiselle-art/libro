import crypto from 'crypto';
import { NextRequest, NextResponse } from 'next/server';
import { ZodError } from 'zod';
import { getSupabaseAdminClient } from '@/lib/supabase/admin';
import { createCheckoutSchema, applyPickupAddress } from '@/schemas/order.schema';
import { calculateOrderTotals } from '@/lib/shop-config';
import { createGetnetSession, isGetnetConfigured } from '@/lib/getnet';
import {
  checkRateLimit,
  NO_STORE_HEADERS,
  readBoundedJson,
  resolveClientIp,
  verifyTurnstileToken,
} from '@/lib/security';

function resolveSafeSiteOrigin(req: NextRequest): string {
  const configuredDomain = process.env.NEXT_PUBLIC_ROOT_DOMAIN?.trim().toLowerCase();
  if (
    process.env.NODE_ENV === 'production' &&
    configuredDomain &&
    configuredDomain !== 'localhost' &&
    configuredDomain !== '127.0.0.1'
  ) {
    return `https://${configuredDomain.replace(/^https?:\/\//, '').replace(/\/+$/, '')}`;
  }
  if (req.nextUrl.hostname === 'localhost' || req.nextUrl.hostname === '127.0.0.1') {
    return req.nextUrl.origin;
  }
  return 'https://carmenibanez.cl';
}

function generateOrderNumber(): string {
  const year = new Date().getFullYear();
  const suffix = crypto.randomBytes(3).toString('hex').toUpperCase();
  return `CI-${year}-${suffix}`;
}

export async function POST(req: NextRequest) {
  try {
    const bounded = await readBoundedJson(req, 16384);
    if (!bounded.ok) {
      return NextResponse.json(
        { success: false, error: bounded.error },
        { status: bounded.status, headers: NO_STORE_HEADERS }
      );
    }

    const parsed = createCheckoutSchema.parse(applyPickupAddress(bounded.data));

    // Honeypot invisible anti-bots
    if (parsed.website_hp && parsed.website_hp.length > 0) {
      return NextResponse.json(
        { success: true, mode: 'awaiting_gateway', returnUrl: '/' },
        { headers: NO_STORE_HEADERS }
      );
    }

    const clientIp = resolveClientIp(req);

    // 1. Verificación Cloudflare Turnstile (fail-closed en producción)
    const turnstile = await verifyTurnstileToken(parsed.turnstileToken, clientIp);
    if (!turnstile.ok) {
      return NextResponse.json(
        { success: false, error: turnstile.error },
        { status: turnstile.status, headers: NO_STORE_HEADERS }
      );
    }

    // 2. Rate limiting por IP (máx 5 pedidos cada 15 min aprox / ventana 1h con 8 intentos)
    const rate = await checkRateLimit(req, 'checkout-create', 8, 1);
    if (!rate.allowed) {
      return NextResponse.json(
        { success: false, error: rate.error },
        { status: rate.status || 429, headers: NO_STORE_HEADERS }
      );
    }

    // 3. Bloquear en producción si Getnet aún no está configurado (salvo bandera explícita)
    const getnetReady = isGetnetConfigured();
    const isProd = process.env.NODE_ENV === 'production';
    const allowAwaitingInProd = process.env.ALLOW_AWAITING_GATEWAY === 'true';

    if (!getnetReady && isProd && !allowAwaitingInProd) {
      return NextResponse.json(
        {
          success: false,
          error:
            'La pasarela de pagos Getnet está en validación bancaria. Escríbenos a contacto@carmenibanez.cl para reservar tu ejemplar.',
        },
        { status: 503, headers: NO_STORE_HEADERS }
      );
    }

    const totals = calculateOrderTotals(parsed.bookSlug, parsed.quantity, new Date(), parsed.shippingCourier);
    const statusToken = crypto.randomBytes(24).toString('hex');
    const admin = getSupabaseAdminClient();

    // 4. Insertar pedido con reintento único en caso de colisión de order_number (23505)
    let orderNumber = generateOrderNumber();
    let insertedOrder: { id: string; order_number: string } | null = null;
    let insertError: { code?: string; message?: string } | null = null;

    for (let attempt = 0; attempt < 2; attempt++) {
      const res = await admin
        .from('pedidos')
        .insert({
          order_number: orderNumber,
          book_slug: totals.product.slug,
          book_title: totals.product.title,
          quantity: totals.quantity,
          unit_price_clp: totals.unitPriceClp,
          shipping_cost_clp: totals.shippingCostClp,
          total_clp: totals.totalClp,
          shipping_mode: totals.shippingMode,
          shipping_courier: parsed.shippingCourier,
          buyer_name: parsed.buyerName,
          buyer_surname: parsed.buyerSurname,
          buyer_rut: parsed.buyerRut,
          buyer_email: parsed.buyerEmail,
          buyer_phone: parsed.buyerPhone,
          shipping_region: parsed.shippingRegion,
          shipping_commune: parsed.shippingCommune,
          shipping_address: parsed.shippingAddress,
          shipping_apartment: parsed.shippingApartment,
          shipping_notes: parsed.shippingNotes,
          dedication_note: parsed.dedicationNote,
          payment_provider: 'getnet',
          payment_status: getnetReady ? 'pending' : 'awaiting_gateway',
          fulfillment_status: 'nuevo',
          status_token: statusToken,
        })
        .select('id, order_number')
        .single();

      insertedOrder = res.data;
      insertError = res.error;
      if (!insertError || insertError.code !== '23505') break;
      orderNumber = generateOrderNumber();
    }

    if (insertError || !insertedOrder) {
      console.error('[CheckoutCreate] Error insertando pedido:', insertError?.message);
      return NextResponse.json(
        { success: false, error: 'No se pudo registrar el pedido. Intenta nuevamente.' },
        { status: 500, headers: NO_STORE_HEADERS }
      );
    }

    const siteOrigin = resolveSafeSiteOrigin(req);
    const returnQuery = `ref=${encodeURIComponent(orderNumber)}&token=${encodeURIComponent(statusToken)}`;
    const localReturnPath = `/checkout/retorno?${returnQuery}`;

    if (!getnetReady) {
      return NextResponse.json(
        {
          success: true,
          mode: 'awaiting_gateway',
          orderNumber,
          statusToken,
          returnUrl: localReturnPath,
        },
        { headers: NO_STORE_HEADERS }
      );
    }

    // 5. Iniciar sesión en Getnet; si falla, marcar pedido como failed (no dejar huérfano pending)
    let session;
    try {
      session = await createGetnetSession({
        reference: orderNumber,
        description:
          parsed.shippingCourier === 'retiro'
            ? `Libro ${totals.product.title} x${totals.quantity} - Retiro en oficina (sin costo de envio)`
            : `Libro ${totals.product.title} x${totals.quantity} - Despacho por pagar (${parsed.shippingCourier})`,
        totalClp: totals.totalClp,
        returnUrl: `${siteOrigin}/checkout/retorno?${returnQuery}`,
        cancelUrl: `${siteOrigin}/checkout/retorno?${returnQuery}&cancelled=1`,
        ipAddress: clientIp,
        userAgent: req.headers.get('user-agent') || 'CarmenIbanezWeb/1.0',
        buyer: {
          name: parsed.buyerName,
          surname: parsed.buyerSurname,
          rut: parsed.buyerRut,
          email: parsed.buyerEmail,
          phone: parsed.buyerPhone,
          region: parsed.shippingRegion,
          commune: parsed.shippingCommune,
          address: parsed.shippingAddress,
        },
      });
    } catch (gatewayErr) {
      console.error('[CheckoutCreate] Fallo creando sesión Getnet:', gatewayErr);
      await admin
        .from('pedidos')
        .update({ payment_status: 'failed', getnet_status_message: 'Error iniciando sesión en Getnet' })
        .eq('id', insertedOrder.id);

      return NextResponse.json(
        {
          success: false,
          error: 'No pudimos conectar con Getnet en este momento. No se realizó ningún cobro.',
        },
        { status: 502, headers: NO_STORE_HEADERS }
      );
    }

    // 6. Guardar requestId y processUrl en BD (reintento único; si falla, abortar sin entregar processUrl)
    let linkSaved = false;
    for (let attempt = 0; attempt < 2; attempt++) {
      const { error: updateErr } = await admin
        .from('pedidos')
        .update({
          getnet_request_id: session.requestId,
          getnet_process_url: session.processUrl,
          getnet_status_reason: session.statusReason || null,
          getnet_status_message: session.statusMessage || null,
        })
        .eq('id', insertedOrder.id);

      if (!updateErr) {
        linkSaved = true;
        break;
      }
      console.warn('[CheckoutCreate] Reintentando guardado de getnet_request_id:', updateErr.message);
    }

    if (!linkSaved) {
      await admin
        .from('pedidos')
        .update({ payment_status: 'failed' })
        .eq('id', insertedOrder.id);

      return NextResponse.json(
        {
          success: false,
          error: 'No se pudo vincular la sesión de pago en el servidor. Intenta nuevamente.',
        },
        { status: 500, headers: NO_STORE_HEADERS }
      );
    }

    return NextResponse.json(
      {
        success: true,
        mode: 'getnet',
        orderNumber,
        statusToken,
        processUrl: session.processUrl,
      },
      { headers: NO_STORE_HEADERS }
    );
  } catch (err) {
    if (err instanceof ZodError) {
      return NextResponse.json(
        { success: false, error: err.issues[0]?.message || 'Datos de compra inválidos.' },
        { status: 400, headers: NO_STORE_HEADERS }
      );
    }
    console.error('[CheckoutCreate] Excepción creando checkout:', err);
    return NextResponse.json(
      { success: false, error: 'No pudimos iniciar el pago en este momento. Intenta nuevamente.' },
      { status: 500, headers: NO_STORE_HEADERS }
    );
  }
}
