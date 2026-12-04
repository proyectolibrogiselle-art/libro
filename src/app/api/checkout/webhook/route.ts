import { NextRequest, NextResponse } from 'next/server';
import { getSupabaseAdminClient } from '@/lib/supabase/admin';
import {
  getGetnetSessionStatus,
  isGetnetConfigured,
  verifyGetnetWebhookSignature,
} from '@/lib/getnet';

export async function POST(req: NextRequest) {
  if (!isGetnetConfigured()) {
    return NextResponse.json(
      { success: false, error: 'Pasarela Getnet no configurada.' },
      { status: 503 }
    );
  }

  try {
    const body = await req.json().catch(() => null);
    const requestId = Number(body?.requestId);
    const reference = typeof body?.reference === 'string' ? body.reference.trim() : '';
    const signature = typeof body?.signature === 'string' ? body.signature.trim() : '';
    const rawStatus = typeof body?.status?.status === 'string' ? body.status.status.trim() : '';
    const statusDate = typeof body?.status?.date === 'string' ? body.status.date.trim() : '';

    if (!Number.isFinite(requestId) || requestId <= 0 || !reference || !signature || !rawStatus || !statusDate) {
      return NextResponse.json(
        { success: false, error: 'Payload de notificación incompleto.' },
        { status: 400 }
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
        { status: 401 }
      );
    }

    // Reconsultar estado autoritativo directo en Getnet antes de actualizar el pedido
    const remote = await getGetnetSessionStatus(requestId);
    const admin = getSupabaseAdminClient();

    const { error } = await admin
      .from('pedidos')
      .update({
        payment_status: remote.mappedStatus,
        getnet_status_reason: remote.reason,
        getnet_status_message: remote.message,
        getnet_authorization: remote.authorization,
        getnet_payment_method: remote.paymentMethod,
      })
      .eq('order_number', reference)
      .eq('getnet_request_id', requestId);

    if (error) {
      console.error('[GetnetWebhook] Error actualizando pedido:', error.message);
      return NextResponse.json(
        { success: false, error: 'Error interno procesando notificación.' },
        { status: 500 }
      );
    }

    return NextResponse.json({ success: true });
  } catch (err) {
    console.error('[GetnetWebhook] Excepción:', err);
    return NextResponse.json(
      { success: false, error: 'Error procesando notificación.' },
      { status: 500 }
    );
  }
}
