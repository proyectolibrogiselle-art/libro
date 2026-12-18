import crypto from 'crypto';
import { NextRequest, NextResponse } from 'next/server';
import { getSupabaseAdminClient } from '@/lib/supabase/admin';
import { sendOrderApprovedEmails } from '@/lib/order-emails';
import {
  getGetnetSessionStatus,
  isGetnetConfigured,
  isVerifiedApprovedPayment,
} from '@/lib/getnet';
import { checkRateLimit, NO_STORE_HEADERS } from '@/lib/security';

function safeTokenEqual(a: string, b: string): boolean {
  const bufA = Buffer.from(a, 'utf8');
  const bufB = Buffer.from(b, 'utf8');
  if (bufA.length !== bufB.length) return false;
  return crypto.timingSafeEqual(bufA, bufB);
}

export async function GET(req: NextRequest) {
  const rate = await checkRateLimit(req, 'checkout-status', 30, 1);
  if (!rate.allowed) {
    return NextResponse.json(
      { success: false, error: rate.error },
      { status: rate.status || 429, headers: NO_STORE_HEADERS }
    );
  }

  const { searchParams } = new URL(req.url);
  const ref = (searchParams.get('ref') || '').trim();
  const token = (searchParams.get('token') || '').trim();
  const cancelled = searchParams.get('cancelled') === '1';

  if (!ref || !token || ref.length > 40 || token.length < 16 || token.length > 128) {
    return NextResponse.json(
      { success: false, error: 'Referencia o token de pedido inválido.' },
      { status: 400, headers: NO_STORE_HEADERS }
    );
  }

  try {
    const admin = getSupabaseAdminClient();
    const { data: order, error } = await admin
      .from('pedidos')
      .select(
        'id, order_number, book_slug, book_title, quantity, unit_price_clp, shipping_cost_clp, total_clp, shipping_mode, shipping_courier, buyer_name, buyer_surname, shipping_region, shipping_commune, payment_provider, payment_status, fulfillment_status, tracking_code, getnet_request_id, getnet_status_reason, getnet_status_message, getnet_authorization, getnet_payment_method, status_token, created_at, updated_at'
      )
      .eq('order_number', ref)
      .single();

    if (error || !order || !safeTokenEqual(order.status_token, token)) {
      return NextResponse.json(
        { success: false, error: 'Pedido no encontrado.' },
        { status: 404, headers: NO_STORE_HEADERS }
      );
    }

    let currentPaymentStatus = order.payment_status;
    let statusMessage = order.getnet_status_message;
    let authorization = order.getnet_authorization;
    let paymentMethod = order.getnet_payment_method;

    const msSinceUpdate = Date.now() - new Date(order.updated_at).getTime();
    const shouldThrottlePoll = order.getnet_status_reason !== null && msSinceUpdate < 4000;

    // Solo reconsultar si NO es un pago ya aprobado definitivamente
    if (
      order.getnet_request_id &&
      isGetnetConfigured() &&
      (order.payment_status === 'pending' ||
        order.payment_status === 'cancelled' ||
        order.payment_status === 'rejected') &&
      !shouldThrottlePoll
    ) {
      try {
        const remote = await getGetnetSessionStatus(order.getnet_request_id);
        let nextStatus = remote.mappedStatus;

        if (nextStatus === 'approved') {
          if (!isVerifiedApprovedPayment(remote, order.order_number, order.total_clp)) {
            console.error('[SECURITY FRAUD ALERT] Desajuste de pago en Getnet (status):', {
              orderNumber: order.order_number,
              expectedTotal: order.total_clp,
              paidTotal: remote.paidTotal,
              paidCurrency: remote.paidCurrency,
              remoteReference: remote.reference,
              isPartial: remote.isPartial,
            });
            nextStatus = 'pending';
          }
        }

        const { data: updatedRows, error: updError } = await admin
          .from('pedidos')
          .update({
            payment_status: nextStatus,
            getnet_status_reason: remote.reason,
            getnet_status_message: remote.message,
            getnet_authorization: remote.authorization,
            getnet_payment_method: remote.paymentMethod,
          })
          .eq('id', order.id)
          .neq('payment_status', 'approved')
          .select('id');

        if (updError) {
          console.warn('[CheckoutStatus] Advertencia actualizando estado:', updError.message);
        }

        // Solo quien hizo la transición a 'approved' (filtro neq) recibe la fila: correo único.
        if (!updError && nextStatus === 'approved' && updatedRows && updatedRows.length > 0) {
          await sendOrderApprovedEmails(order.id);
        }

        // El parámetro ?cancelled=1 viene del navegador: solo afecta lo que se muestra,
        // nunca el estado persistido (que solo cambia según la consulta a Getnet).
        currentPaymentStatus = cancelled && nextStatus === 'pending' ? 'cancelled' : nextStatus;
        statusMessage = remote.message;
        authorization = remote.authorization;
        paymentMethod = remote.paymentMethod;
      } catch (remoteErr) {
        console.warn('[CheckoutStatus] Error consultando Getnet:', remoteErr);
      }
    } else if (cancelled && order.payment_status === 'pending') {
      currentPaymentStatus = 'cancelled';
    }

    return NextResponse.json(
      {
        success: true,
        order: {
          orderNumber: order.order_number,
          bookSlug: order.book_slug,
          bookTitle: order.book_title,
          quantity: order.quantity,
          unitPriceClp: order.unit_price_clp,
          shippingCostClp: order.shipping_cost_clp,
          totalClp: order.total_clp,
          shippingMode: order.shipping_mode,
          shippingCourier: order.shipping_courier,
          buyerFullName: `${order.buyer_name} ${order.buyer_surname}`.trim(),
          shippingRegion: order.shipping_region,
          shippingCommune: order.shipping_commune,
          paymentProvider: order.payment_provider,
          paymentStatus: currentPaymentStatus,
          fulfillmentStatus: order.fulfillment_status,
          trackingCode: order.tracking_code,
          statusMessage,
          authorization,
          paymentMethod,
          createdAt: order.created_at,
        },
      },
      { headers: NO_STORE_HEADERS }
    );
  } catch (err) {
    console.error('[CheckoutStatus] Excepción:', err);
    return NextResponse.json(
      { success: false, error: 'Error al consultar el estado del pedido.' },
      { status: 500, headers: NO_STORE_HEADERS }
    );
  }
}
