import { NextRequest, NextResponse } from 'next/server';
import { getSupabaseAdminClient } from '@/lib/supabase/admin';
import { sendOrderApprovedEmails } from '@/lib/order-emails';
import {
  getGetnetSessionStatus,
  isGetnetWebhookReady,
  isVerifiedApprovedPayment,
  verifyGetnetWebhookSignature,
} from '@/lib/getnet';
import { NO_STORE_HEADERS, readBoundedJson } from '@/lib/security';

const MAX_WEBHOOK_AGE_MS = 24 * 60 * 60 * 1000;

export async function POST(req: NextRequest) {
  if (!isGetnetWebhookReady()) {
    return NextResponse.json(
      { success: false, error: 'Pasarela Getnet no configurada.' },
      { status: 503, headers: NO_STORE_HEADERS }
    );
  }

  try {
    const bounded = await readBoundedJson(req, 16384);
    if (!bounded.ok) {
      return NextResponse.json(
        { success: false, error: bounded.error },
        { status: bounded.status, headers: NO_STORE_HEADERS }
      );
    }

    const body = bounded.data as Record<string, any>;
    const requestId = Number(body?.requestId);
    const reference = typeof body?.reference === 'string' ? body.reference.trim() : '';
    const signature = typeof body?.signature === 'string' ? body.signature.trim() : '';
    const rawStatus = typeof body?.status?.status === 'string' ? body.status.status.trim() : '';
    const statusDate = typeof body?.status?.date === 'string' ? body.status.date.trim() : '';

    if (
      !Number.isInteger(requestId) ||
      requestId <= 0 ||
      !reference ||
      !signature ||
      !rawStatus ||
      !statusDate
    ) {
      return NextResponse.json(
        { success: false, error: 'Payload de notificación incompleto o inválido.' },
        { status: 400, headers: NO_STORE_HEADERS }
      );
    }

    const parsedDateMs = Date.parse(statusDate);
    if (Number.isNaN(parsedDateMs) || Math.abs(Date.now() - parsedDateMs) > MAX_WEBHOOK_AGE_MS) {
      return NextResponse.json(
        { success: false, error: 'Notificación fuera de ventana temporal válida.' },
        { status: 400, headers: NO_STORE_HEADERS }
      );
    }

    const validSignature = verifyGetnetWebhookSignature({
      requestId,
      status: rawStatus,
      date: statusDate,
      signature,
    });

    if (!validSignature) {
      return NextResponse.json(
        { success: false, error: 'Firma de notificación inválida.' },
        { status: 401, headers: NO_STORE_HEADERS }
      );
    }

    const admin = getSupabaseAdminClient();
    const { data: order, error: findErr } = await admin
      .from('pedidos')
      .select('id, order_number, total_clp, payment_status')
      .eq('order_number', reference)
      .eq('getnet_request_id', requestId)
      .single();

    if (findErr || !order) {
      return NextResponse.json(
        { success: false, error: 'Orden asociada no encontrada.' },
        { status: 404, headers: NO_STORE_HEADERS }
      );
    }

    // Nunca degradar ni reprocesar un pedido ya aprobado
    if (order.payment_status === 'approved') {
      return NextResponse.json({ success: true }, { headers: NO_STORE_HEADERS });
    }

    const remote = await getGetnetSessionStatus(requestId);
    let nextStatus = remote.mappedStatus;

    if (nextStatus === 'approved') {
      if (!isVerifiedApprovedPayment(remote, order.order_number, order.total_clp)) {
        console.error('[SECURITY FRAUD ALERT] Desajuste de pago en Getnet (webhook):', {
          orderNumber: order.order_number,
          expectedTotal: order.total_clp,
          paidTotal: remote.paidTotal,
          paidCurrency: remote.paidCurrency,
          remoteReference: remote.reference,
          isPartial: remote.isPartial,
        });
        return NextResponse.json({ success: true }, { headers: NO_STORE_HEADERS });
      }
    }

    const { data: updatedRows, error } = await admin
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

    if (error) {
      console.error('[GetnetWebhook] Error actualizando pedido:', error.message);
      return NextResponse.json(
        { success: false, error: 'Error interno procesando notificación.' },
        { status: 500, headers: NO_STORE_HEADERS }
      );
    }

    // Solo quien hizo la transición a 'approved' (filtro neq) recibe la fila: correo único.
    if (nextStatus === 'approved' && updatedRows && updatedRows.length > 0) {
      await sendOrderApprovedEmails(order.id);
    }

    return NextResponse.json({ success: true }, { headers: NO_STORE_HEADERS });
  } catch (err) {
    console.error('[GetnetWebhook] Excepción:', err);
    return NextResponse.json(
      { success: false, error: 'Error procesando notificación.' },
      { status: 500, headers: NO_STORE_HEADERS }
    );
  }
}
