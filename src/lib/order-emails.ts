import 'server-only';
import nodemailer from 'nodemailer';
import { getSupabaseAdminClient } from '@/lib/supabase/admin';
import { formatClp, PICKUP_LOCATION } from '@/lib/shop-config';

/**
 * Correos automáticos de pedido pagado (comprador + aviso a la autora).
 * Se envían por SMTP desde la casilla del dominio (Enacom). Variables:
 *   SMTP_USER / SMTP_PASS (obligatorias), SMTP_HOST (mail.carmenibanez.cl),
 *   SMTP_PORT (465), ORDER_NOTIFY_TO (angela@carmenibanez.cl).
 * Nunca lanza: un fallo de correo no debe afectar la confirmación del pago.
 */

export interface OrderEmailData {
  order_number: string;
  book_title: string;
  quantity: number;
  unit_price_clp: number;
  shipping_cost_clp: number;
  total_clp: number;
  shipping_mode: string;
  shipping_courier: string;
  buyer_name: string;
  buyer_surname: string;
  buyer_rut: string;
  buyer_email: string;
  buyer_phone: string;
  shipping_region: string;
  shipping_commune: string;
  shipping_address: string;
  shipping_apartment: string | null;
  shipping_notes: string | null;
  dedication_note: string | null;
  getnet_authorization: string | null;
  created_at: string;
}

const SITE_URL = 'https://carmenibanez.cl';

export function esc(value: unknown): string {
  return String(value ?? '')
    .replace(/&/g, '&amp;')
    .replace(/</g, '&lt;')
    .replace(/>/g, '&gt;')
    .replace(/"/g, '&quot;')
    .replace(/'/g, '&#39;');
}

function isPickup(o: { shipping_courier: string }): boolean {
  return o.shipping_courier === 'retiro';
}

function courierLabel(courier: string): string {
  const c = courier.toLowerCase();
  if (c === 'retiro') return 'Retiro en oficina';
  if (c.includes('chilexpress')) return 'Chilexpress';
  if (c.includes('starken')) return 'Starken';
  return courier;
}

function shippingLabel(o: OrderEmailData): string {
  const courier = courierLabel(o.shipping_courier);
  if (isPickup(o)) return 'Retiro en oficina · sin costo de envío';
  return o.shipping_mode === 'por_pagar' ? `${courier} · por pagar al recibir` : courier;
}

function addressLabel(o: OrderEmailData): string {
  return isPickup(o) ? 'Lugar de retiro' : 'Dirección';
}

function fullAddress(o: OrderEmailData): string {
  if (isPickup(o)) return PICKUP_LOCATION.label;
  return [o.shipping_address, o.shipping_apartment, o.shipping_commune, o.shipping_region].filter(Boolean).join(', ');
}

function formatDate(iso: string): string {
  return new Date(iso).toLocaleString('es-CL', {
    timeZone: 'America/Santiago',
    day: '2-digit',
    month: 'long',
    year: 'numeric',
    hour: '2-digit',
    minute: '2-digit',
  });
}

/* ---------- Plantilla base (tablas + estilos en línea: compatible con Gmail/Outlook) ---------- */

function row(label: string, value: string): string {
  return `<tr>
    <td style="padding:10px 0;border-bottom:1px solid #E6DCC8;font:400 13px/1.5 Helvetica,Arial,sans-serif;color:#7A6A55;width:42%;vertical-align:top;">${label}</td>
    <td style="padding:10px 0;border-bottom:1px solid #E6DCC8;font:400 14px/1.5 Helvetica,Arial,sans-serif;color:#1E1A16;vertical-align:top;">${value}</td>
  </tr>`;
}

export function layout(opts: { preheader: string; kicker: string; title: string; intro: string; body: string; footer: string }): string {
  return `<!DOCTYPE html>
<html lang="es"><head><meta charset="utf-8"><meta name="viewport" content="width=device-width,initial-scale=1"><title>${esc(opts.title)}</title></head>
<body style="margin:0;padding:0;background:#EFE8DB;">
<div style="display:none;max-height:0;overflow:hidden;opacity:0;">${esc(opts.preheader)}</div>
<table role="presentation" width="100%" cellpadding="0" cellspacing="0" style="background:#EFE8DB;padding:32px 12px;">
<tr><td align="center">
  <table role="presentation" width="100%" cellpadding="0" cellspacing="0" style="max-width:600px;background:#FBF8F2;border:1px solid #D9C9A8;">
    <tr><td style="background:#0B0B0D;padding:30px 36px;text-align:center;">
      <div style="font:400 26px/1.2 Georgia,'Times New Roman',serif;color:#F7F3EA;letter-spacing:0.5px;">Carmen Ibáñez</div>
      <div style="margin-top:8px;font:600 10px/1 Helvetica,Arial,sans-serif;letter-spacing:3px;text-transform:uppercase;color:#C7A36B;">Escritora · Sello literario</div>
    </td></tr>
    <tr><td style="height:3px;background:linear-gradient(90deg,#8A6420,#D9B26F,#8A6420);background-color:#C7A36B;font-size:0;line-height:0;">&nbsp;</td></tr>
    <tr><td style="padding:40px 36px 12px;">
      <div style="font:600 11px/1 Helvetica,Arial,sans-serif;letter-spacing:2.5px;text-transform:uppercase;color:#8A6420;">${opts.kicker}</div>
      <h1 style="margin:14px 0 0;font:400 30px/1.2 Georgia,'Times New Roman',serif;color:#1E1A16;">${opts.title}</h1>
      <p style="margin:18px 0 0;font:400 15px/1.7 Helvetica,Arial,sans-serif;color:#4D453D;">${opts.intro}</p>
    </td></tr>
    <tr><td style="padding:12px 36px 36px;">${opts.body}</td></tr>
    <tr><td style="padding:24px 36px 32px;border-top:1px solid #E6DCC8;font:400 12px/1.7 Helvetica,Arial,sans-serif;color:#8C7E6C;text-align:center;">${opts.footer}</td></tr>
  </table>
</td></tr></table>
</body></html>`;
}

function orderTable(o: OrderEmailData): string {
  return `<table role="presentation" width="100%" cellpadding="0" cellspacing="0">
    ${row('N° de pedido', `<strong>${esc(o.order_number)}</strong>`)}
    ${row('Libro', `«${esc(o.book_title)}» × ${o.quantity}`)}
    ${row('Precio unitario', esc(formatClp(o.unit_price_clp)))}
    ${o.shipping_cost_clp > 0 ? row('Despacho', esc(formatClp(o.shipping_cost_clp))) : ''}
    ${row('Total pagado', `<strong style="color:#8A6420;font-size:16px;">${esc(formatClp(o.total_clp))}</strong>`)}
    ${row('Envío', esc(shippingLabel(o)))}
    ${row(addressLabel(o), esc(fullAddress(o)))}
    ${o.shipping_notes ? row('Indicaciones', esc(o.shipping_notes)) : ''}
    ${o.dedication_note ? row('Dedicatoria', `<em>${esc(o.dedication_note)}</em>`) : ''}
  </table>`;
}

export function buildBuyerEmail(o: OrderEmailData) {
  const html = layout({
    preheader: `Recibimos tu pago. Pedido ${o.order_number}.`,
    kicker: 'Pedido confirmado',
    title: `Gracias, ${esc(o.buyer_name)}`,
    intro: isPickup(o)
      ? 'Recibimos tu pago correctamente. Prepararemos tu ejemplar de «Giselle» con dedicación y te avisaremos cuando esté listo para retirar.'
      : 'Recibimos tu pago correctamente. Prepararemos tu ejemplar de «Giselle» con dedicación y te avisaremos cuando sea despachado.',
    body: `${orderTable(o)}
      <p style="margin:26px 0 0;padding:16px 18px;background:#F4ECDC;border-left:2px solid #C7A36B;font:400 13px/1.7 Helvetica,Arial,sans-serif;color:#4D453D;">
        ${
          isPickup(o)
            ? `Elegiste <strong>retiro sin costo</strong> en ${esc(PICKUP_LOCATION.label)}. Te escribiremos para coordinar el día y la hora; si quieres, responde este correo con tu disponibilidad.`
            : `El envío es <strong>por pagar</strong>: el costo del despacho lo cobra ${esc(courierLabel(o.shipping_courier))} al momento de recibir tu libro.`
        }
      </p>
      <p style="margin:28px 0 0;font:italic 400 17px/1.6 Georgia,'Times New Roman',serif;color:#5C4A2E;">«Escribo sobre vidas reales.»</p>
      <p style="margin:4px 0 0;font:400 13px/1.6 Helvetica,Arial,sans-serif;color:#8C7E6C;">— Carmen Ibáñez</p>`,
    footer: `¿Dudas sobre tu pedido? Responde este correo o escríbenos a <a href="mailto:angela@carmenibanez.cl" style="color:#8A6420;">angela@carmenibanez.cl</a>.<br><a href="${SITE_URL}" style="color:#8A6420;text-decoration:none;">carmenibanez.cl</a>`,
  });
  const text = [
    `Gracias, ${o.buyer_name}.`,
    isPickup(o)
      ? `Recibimos tu pago correctamente. Elegiste retiro sin costo en ${PICKUP_LOCATION.label}; te escribiremos para coordinar el día y la hora.`
      : 'Recibimos tu pago correctamente. Prepararemos tu ejemplar de «Giselle» y te avisaremos cuando sea despachado.',
    '',
    `N° de pedido: ${o.order_number}`,
    `Libro: «${o.book_title}» x ${o.quantity}`,
    `Total pagado: ${formatClp(o.total_clp)}`,
    `Envío: ${shippingLabel(o)}`,
    `${addressLabel(o)}: ${fullAddress(o)}`,
    '',
    'Dudas: angela@carmenibanez.cl',
  ].join('\n');
  return { subject: `Pedido confirmado · «${o.book_title}» · ${o.order_number}`, html, text };
}

export function buildAdminEmail(o: OrderEmailData) {
  const buyer = `${o.buyer_name} ${o.buyer_surname}`;
  const html = layout({
    preheader: `${buyer} pagó ${formatClp(o.total_clp)}. ${isPickup(o) ? 'Retira en oficina: coordinar entrega.' : 'Listo para despachar.'}`,
    kicker: 'Nuevo pedido pagado',
    title: `${esc(o.quantity)} × «${esc(o.book_title)}»`,
    intro: isPickup(o)
      ? `Getnet confirmó el pago del pedido realizado el ${esc(formatDate(o.created_at).replace(/\.$/, ''))}. <strong>El comprador eligió retiro en oficina</strong> (${esc(PICKUP_LOCATION.label)}): escríbele para coordinar el día y la hora. Cuando el libro esté listo, márcalo como «Listo para retirar» en el panel y le llegará el aviso de que puede retirarlo.`
      : `Getnet confirmó el pago del pedido realizado el ${esc(formatDate(o.created_at).replace(/\.$/, ''))}. Estos son los datos para el despacho:`,
    body: `<table role="presentation" width="100%" cellpadding="0" cellspacing="0">
        ${row('Comprador', `<strong>${esc(buyer)}</strong>`)}
        ${row('RUT', esc(o.buyer_rut))}
        ${row('Correo', `<a href="mailto:${esc(o.buyer_email)}" style="color:#8A6420;">${esc(o.buyer_email)}</a>`)}
        ${row('Teléfono', `<a href="tel:${esc(o.buyer_phone)}" style="color:#8A6420;">${esc(o.buyer_phone)}</a>`)}
      </table>
      <div style="height:18px;"></div>
      ${orderTable(o)}
      ${o.getnet_authorization ? `<p style="margin:18px 0 0;font:400 12px/1.6 Helvetica,Arial,sans-serif;color:#8C7E6C;">Autorización Getnet: ${esc(o.getnet_authorization)}</p>` : ''}
      <table role="presentation" cellpadding="0" cellspacing="0" style="margin-top:26px;"><tr><td style="background:#C7A36B;">
        <a href="${SITE_URL}/zona-editorial-privada-ci" style="display:inline-block;padding:13px 26px;font:700 12px/1 Helvetica,Arial,sans-serif;letter-spacing:1.5px;text-transform:uppercase;color:#0B0B0D;text-decoration:none;">Ver en el panel</a>
      </td></tr></table>`,
    footer: 'Aviso automático de carmenibanez.cl. Responder a este correo escribe directamente al comprador.',
  });
  const text = [
    'Nuevo pedido pagado',
    `Pedido: ${o.order_number}`,
    `Comprador: ${buyer} · RUT ${o.buyer_rut}`,
    `Correo: ${o.buyer_email} · Teléfono: ${o.buyer_phone}`,
    `Libro: «${o.book_title}» x ${o.quantity} · Total: ${formatClp(o.total_clp)}`,
    `Envío: ${shippingLabel(o)}`,
    `${addressLabel(o)}: ${fullAddress(o)}`,
    o.shipping_notes ? `Indicaciones: ${o.shipping_notes}` : '',
    o.dedication_note ? `Dedicatoria: ${o.dedication_note}` : '',
    `Panel: ${SITE_URL}/zona-editorial-privada-ci`,
  ]
    .filter(Boolean)
    .join('\n');
  return { subject: `Nuevo pedido pagado · ${o.order_number} · ${buyer}`, html, text };
}

export function buildShippedEmail(o: OrderEmailData & { tracking_code: string | null }) {
  if (isPickup(o)) return buildReadyForPickupEmail(o);
  const courier = courierLabel(o.shipping_courier);
  const courierSite = courier === 'Chilexpress' ? 'chilexpress.cl' : courier === 'Starken' ? 'starken.cl' : '';
  const trackingBlock = o.tracking_code
    ? `<table role="presentation" width="100%" cellpadding="0" cellspacing="0" style="margin:6px 0 8px;background:#0B0B0D;"><tr><td style="padding:22px 24px;text-align:center;">
        <div style="font:600 10px/1 Helvetica,Arial,sans-serif;letter-spacing:2.5px;text-transform:uppercase;color:#C7A36B;">N° de seguimiento ${esc(courier)}</div>
        <div style="margin-top:10px;font:400 24px/1.2 Georgia,'Times New Roman',serif;color:#F7F3EA;letter-spacing:1px;">${esc(o.tracking_code)}</div>
        ${courierSite ? `<div style="margin-top:10px;font:400 12px/1.5 Helvetica,Arial,sans-serif;color:#B9AE9C;">Revisa el estado de tu envío en <a href="https://www.${courierSite}" style="color:#C7A36B;">${courierSite}</a></div>` : ''}
      </td></tr></table>`
    : '';
  const html = layout({
    preheader: `Tu pedido ${o.order_number} fue despachado${o.tracking_code ? ` · seguimiento ${o.tracking_code}` : ''}.`,
    kicker: 'Pedido despachado',
    title: `Tu ejemplar ya va en camino, ${esc(o.buyer_name)}`,
    intro: `Despachamos tu ejemplar de «${esc(o.book_title)}» por ${esc(courier)}. Pronto estará en tus manos.`,
    body: `${trackingBlock}
      <table role="presentation" width="100%" cellpadding="0" cellspacing="0">
        ${row('N° de pedido', `<strong>${esc(o.order_number)}</strong>`)}
        ${row('Libro', `«${esc(o.book_title)}» × ${o.quantity}`)}
        ${row('Dirección', esc(fullAddress(o)))}
      </table>
      ${o.shipping_mode === 'por_pagar' ? `<p style="margin:26px 0 0;padding:16px 18px;background:#F4ECDC;border-left:2px solid #C7A36B;font:400 13px/1.7 Helvetica,Arial,sans-serif;color:#4D453D;">Recuerda que el envío es <strong>por pagar</strong>: el costo del despacho se cancela a ${esc(courier)} al recibir tu libro.</p>` : ''}
      <p style="margin:28px 0 0;font:400 15px/1.7 Helvetica,Arial,sans-serif;color:#4D453D;">Gracias por elegir «Giselle». Ojalá disfrutes la lectura tanto como yo disfruté escribirla.</p>
      <p style="margin:10px 0 0;font:italic 400 17px/1.6 Georgia,'Times New Roman',serif;color:#5C4A2E;">Carmen Ibáñez</p>`,
    footer: `¿Dudas sobre tu envío? Responde este correo o escríbenos a <a href="mailto:angela@carmenibanez.cl" style="color:#8A6420;">angela@carmenibanez.cl</a>.<br><a href="${SITE_URL}" style="color:#8A6420;text-decoration:none;">carmenibanez.cl</a>`,
  });
  const text = [
    `Hola ${o.buyer_name}:`,
    `Despachamos tu ejemplar de «${o.book_title}» por ${courier}.`,
    o.tracking_code ? `N° de seguimiento: ${o.tracking_code}${courierSite ? ` (revísalo en ${courierSite})` : ''}` : '',
    `N° de pedido: ${o.order_number}`,
    `Dirección: ${fullAddress(o)}`,
    o.shipping_mode === 'por_pagar' ? 'El envío es por pagar: el costo se cancela al recibir el libro.' : '',
    '',
    'Gracias por elegir «Giselle».',
    'Carmen Ibáñez',
  ]
    .filter((l, i, a) => l !== '' || a[i - 1] !== '')
    .join('\n');
  return { subject: `Tu ejemplar de «${o.book_title}» ya va en camino · ${o.order_number}`, html, text };
}

/** Pedidos con retiro: al marcarlos «despachado» en el panel, avisa que el libro está listo para retirar. */
export function buildReadyForPickupEmail(o: OrderEmailData) {
  const html = layout({
    preheader: `Tu ejemplar de «${o.book_title}» está listo para retirar en ${PICKUP_LOCATION.label}.`,
    kicker: 'Listo para retirar',
    title: `Tu ejemplar te espera, ${esc(o.buyer_name)}`,
    intro: `Tu ejemplar de «${esc(o.book_title)}» ya está listo para retirar, sin costo, en <strong>${esc(PICKUP_LOCATION.label)}</strong>.`,
    body: `<table role="presentation" width="100%" cellpadding="0" cellspacing="0">
        ${row('N° de pedido', `<strong>${esc(o.order_number)}</strong>`)}
        ${row('Libro', `«${esc(o.book_title)}» × ${o.quantity}`)}
        ${row('Lugar de retiro', esc(PICKUP_LOCATION.label))}
      </table>
      <p style="margin:26px 0 0;padding:16px 18px;background:#F4ECDC;border-left:2px solid #C7A36B;font:400 13px/1.7 Helvetica,Arial,sans-serif;color:#4D453D;">Si aún no coordinamos el día y la hora, responde este correo con tu disponibilidad. Al retirar, indica tu N° de pedido.</p>
      <p style="margin:28px 0 0;font:400 15px/1.7 Helvetica,Arial,sans-serif;color:#4D453D;">Gracias por elegir «Giselle». Ojalá disfrutes la lectura tanto como yo disfruté escribirla.</p>
      <p style="margin:10px 0 0;font:italic 400 17px/1.6 Georgia,'Times New Roman',serif;color:#5C4A2E;">Carmen Ibáñez</p>`,
    footer: `¿Dudas sobre tu retiro? Responde este correo o escríbenos a <a href="mailto:angela@carmenibanez.cl" style="color:#8A6420;">angela@carmenibanez.cl</a>.<br><a href="${SITE_URL}" style="color:#8A6420;text-decoration:none;">carmenibanez.cl</a>`,
  });
  const text = [
    `Hola ${o.buyer_name}:`,
    `Tu ejemplar de «${o.book_title}» ya está listo para retirar, sin costo, en ${PICKUP_LOCATION.label}.`,
    `N° de pedido: ${o.order_number}`,
    'Si aún no coordinamos el día y la hora, responde este correo con tu disponibilidad.',
    '',
    'Gracias por elegir «Giselle».',
    'Carmen Ibáñez',
  ].join('\n');
  return { subject: `Tu ejemplar de «${o.book_title}» está listo para retirar · ${o.order_number}`, html, text };
}

/* ---------- Envío ---------- */

export function getTransport() {
  const user = process.env.SMTP_USER?.trim();
  const pass = process.env.SMTP_PASS;
  if (!user || !pass) return null;
  const port = Number(process.env.SMTP_PORT || 465);
  return {
    user,
    transport: nodemailer.createTransport({
      host: process.env.SMTP_HOST?.trim() || 'mail.carmenibanez.cl',
      port,
      secure: port === 465,
      auth: { user, pass },
      connectionTimeout: 8000,
      greetingTimeout: 8000,
      socketTimeout: 10000,
    }),
  };
}

/**
 * Envía los dos correos de un pedido recién aprobado. Llamar solo cuando la
 * actualización a 'approved' afectó una fila (garantiza un único envío).
 */
export async function sendOrderApprovedEmails(orderId: string): Promise<void> {
  try {
    const smtp = getTransport();
    if (!smtp) {
      console.warn('[OrderEmails] SMTP_USER/SMTP_PASS no configurados; no se envían correos.');
      return;
    }
    const admin = getSupabaseAdminClient();
    const { data: order, error } = await admin
      .from('pedidos')
      .select(
        'order_number, book_title, quantity, unit_price_clp, shipping_cost_clp, total_clp, shipping_mode, shipping_courier, buyer_name, buyer_surname, buyer_rut, buyer_email, buyer_phone, shipping_region, shipping_commune, shipping_address, shipping_apartment, shipping_notes, dedication_note, getnet_authorization, created_at'
      )
      .eq('id', orderId)
      .single();
    if (error || !order) {
      console.error('[OrderEmails] No se pudo leer el pedido:', error?.message);
      return;
    }
    const o = order as OrderEmailData;
    const from = `"Carmen Ibáñez" <${smtp.user}>`;
    const notifyTo = process.env.ORDER_NOTIFY_TO?.trim() || 'angela@carmenibanez.cl';
    const buyerMail = buildBuyerEmail(o);
    const adminMail = buildAdminEmail(o);

    const results = await Promise.allSettled([
      smtp.transport.sendMail({ from, to: o.buyer_email, replyTo: notifyTo, ...buyerMail }),
      smtp.transport.sendMail({ from, to: notifyTo, replyTo: o.buyer_email, ...adminMail }),
    ]);
    results.forEach((r, i) => {
      if (r.status === 'rejected') {
        console.error(`[OrderEmails] Falló correo ${i === 0 ? 'comprador' : 'aviso autora'} (${o.order_number}):`, r.reason);
      }
    });
  } catch (err) {
    console.error('[OrderEmails] Error inesperado:', err);
  }
}

/** Correo «pedido despachado». Llamar solo al pasar el pedido a 'despachado'. */
export async function sendOrderShippedEmail(orderId: string): Promise<void> {
  try {
    const smtp = getTransport();
    if (!smtp) {
      console.warn('[OrderEmails] SMTP no configurado; no se envía aviso de despacho.');
      return;
    }
    const admin = getSupabaseAdminClient();
    const { data: order, error } = await admin
      .from('pedidos')
      .select(
        'order_number, book_title, quantity, unit_price_clp, shipping_cost_clp, total_clp, shipping_mode, shipping_courier, buyer_name, buyer_surname, buyer_rut, buyer_email, buyer_phone, shipping_region, shipping_commune, shipping_address, shipping_apartment, shipping_notes, dedication_note, getnet_authorization, created_at, tracking_code'
      )
      .eq('id', orderId)
      .single();
    if (error || !order) {
      console.error('[OrderEmails] No se pudo leer el pedido (despacho):', error?.message);
      return;
    }
    const o = order as OrderEmailData & { tracking_code: string | null };
    const notifyTo = process.env.ORDER_NOTIFY_TO?.trim() || 'angela@carmenibanez.cl';
    await smtp.transport.sendMail({
      from: `"Carmen Ibáñez" <${smtp.user}>`,
      to: o.buyer_email,
      replyTo: notifyTo,
      ...buildShippedEmail(o),
    });
  } catch (err) {
    console.error('[OrderEmails] Falló aviso de despacho:', err);
  }
}
