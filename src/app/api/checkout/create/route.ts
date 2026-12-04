import crypto from 'crypto';
import { NextRequest, NextResponse } from 'next/server';
import { ZodError } from 'zod';
import { getSupabaseAdminClient } from '@/lib/supabase/admin';
import { createCheckoutSchema } from '@/schemas/order.schema';
import { calculateOrderTotals } from '@/lib/shop-config';
import { createGetnetSession, isGetnetConfigured } from '@/lib/getnet';

function resolveSafeSiteOrigin(req: NextRequest): string {
  const configuredDomain = process.env.NEXT_PUBLIC_ROOT_DOMAIN?.trim().toLowerCase();
  if (process.env.NODE_ENV === 'production' && configuredDomain && configuredDomain !== 'localhost') {
    return `https://${configuredDomain.replace(/^https?:\/\//, '').replace(/\/+$/, '')}`;
  }
  const reqOrigin = req.nextUrl.origin;
  if (reqOrigin.startsWith('http://localhost') || reqOrigin.startsWith('http://127.0.0.1')) {
    return reqOrigin;
  }
  return 'https://carmenibanez.cl';
}

function resolveClientIp(req: NextRequest): string {
  const realIp = req.headers.get('x-real-ip')?.trim();
  if (realIp) return realIp;
  const forwarded = req.headers.get('x-forwarded-for')?.split(',')[0]?.trim();
  return forwarded || '127.0.0.1';
}

function generateOrderNumber(): string {
  const year = new Date().getFullYear();
  const suffix = crypto.randomBytes(3).toString('hex').toUpperCase();
  return `CI-${year}-${suffix}`;
}

export async function POST(req: NextRequest) {
  try {
    const rawBody = await req.json().catch(() => null);
    if (!rawBody || typeof rawBody !== 'object') {
      return NextResponse.json(
        { success: false, error: 'Solicitud JSON inválida.' },
        { status: 400 }
      );
    }

    const parsed = createCheckoutSchema.parse(rawBody);
    const totals = calculateOrderTotals(parsed.bookSlug, parsed.quantity);
    const orderNumber = generateOrderNumber();
    const statusToken = crypto.randomBytes(24).toString('hex');

    const admin = getSupabaseAdminClient();
    const getnetReady = isGetnetConfigured();

    const { data: insertedOrder, error: insertError } = await admin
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

    if (insertError || !insertedOrder) {
      console.error('[CheckoutCreate] Error insertando pedido:', insertError?.message);
      return NextResponse.json(
        { success: false, error: 'No se pudo registrar el pedido. Intenta nuevamente.' },
        { status: 500 }
      );
    }

    const siteOrigin = resolveSafeSiteOrigin(req);
    const returnQuery = `ref=${encodeURIComponent(orderNumber)}&token=${encodeURIComponent(statusToken)}`;
    const localReturnPath = `/checkout/retorno?${returnQuery}`;

    if (!getnetReady) {
      return NextResponse.json({
        success: true,
        mode: 'awaiting_gateway',
        orderNumber,
        statusToken,
        returnUrl: localReturnPath,
      });
    }

    const session = await createGetnetSession({
      reference: orderNumber,
      description: `Libro ${totals.product.title} x${totals.quantity} - Despacho por pagar (${parsed.shippingCourier})`,
      totalClp: totals.totalClp,
      returnUrl: `${siteOrigin}/checkout/retorno?${returnQuery}`,
      cancelUrl: `${siteOrigin}/checkout/retorno?${returnQuery}&cancelled=1`,
      ipAddress: resolveClientIp(req),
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

    const { error: updateErr } = await admin
      .from('pedidos')
      .update({
        getnet_request_id: session.requestId,
        getnet_process_url: session.processUrl,
        getnet_status_reason: session.statusReason || null,
        getnet_status_message: session.statusMessage || null,
      })
      .eq('id', insertedOrder.id);

    if (updateErr) {
      console.warn('[CheckoutCreate] Advertencia guardando requestId de Getnet:', updateErr.message);
    }

    return NextResponse.json({
      success: true,
      mode: 'getnet',
      orderNumber,
      statusToken,
      processUrl: session.processUrl,
    });
  } catch (err) {
    if (err instanceof ZodError) {
      return NextResponse.json(
        { success: false, error: err.issues[0]?.message || 'Datos de compra inválidos.' },
        { status: 400 }
      );
    }
    console.error('[CheckoutCreate] Excepción creando checkout:', err);
    return NextResponse.json(
      { success: false, error: 'No pudimos iniciar el pago en este momento. Intenta nuevamente.' },
      { status: 500 }
    );
  }
}
