/**
 * Configuración centralizada de compra rápida (Etapa 3A).
 * Cuando la clienta defina su Link de Pago (Mercado Pago, Flow o Webpay.cl),
 * basta configurar NEXT_PUBLIC_PAYMENT_LINK_URL en Vercel / .env.local.
 */
export const BOOK_PRICE_CLP = '$19.990 CLP';

const ALLOWED_PAYMENT_DOMAINS = [
  'mercadopago.cl',
  'mercadopago.com',
  'mpago.la',
  'flow.cl',
  'webpay.cl',
  'transbank.cl',
  'getnet.cl',
  'khipu.com',
  'sumup.com',
  'carmenibanez.cl',
];

function isApprovedPaymentUrl(rawUrl?: string): boolean {
  if (!rawUrl) return false;
  try {
    const parsed = new URL(rawUrl.trim());
    if (parsed.protocol !== 'https:') return false;
    const host = parsed.hostname.toLowerCase();
    return ALLOWED_PAYMENT_DOMAINS.some(
      (domain) => host === domain || host.endsWith(`.${domain}`)
    );
  } catch {
    return false;
  }
}

export function getBookPurchaseInfo(bookTitle = 'Giselle') {
  const paymentUrl = process.env.NEXT_PUBLIC_PAYMENT_LINK_URL?.trim();
  const hasExternalLink = isApprovedPaymentUrl(paymentUrl);

  const fallbackMailto = `mailto:contacto@carmenibanez.cl?subject=${encodeURIComponent(
    `Compra de ejemplar "${bookTitle}" (${BOOK_PRICE_CLP})`
  )}&body=${encodeURIComponent(
    `Hola Carmen,\n\nQuiero adquirir un ejemplar de "${bookTitle}" (${BOOK_PRICE_CLP}). Por favor indícame el link de pago y las opciones de entrega o retiro.\n\nNombre:\nCiudad / Comuna:\nTeléfono:\n`
  )}`;

  return {
    price: BOOK_PRICE_CLP,
    href: hasExternalLink ? paymentUrl! : fallbackMailto,
    isExternalLink: hasExternalLink,
    buttonLabel: hasExternalLink
      ? `Comprar libro · ${BOOK_PRICE_CLP}`
      : `Comprar / Reservar · ${BOOK_PRICE_CLP}`,
    helperText: hasExternalLink
      ? 'Pago en línea seguro · Coordinación de envío o retiro en Santiago y regiones'
      : 'Reserva directa con confirmación de pago y coordinación de entrega',
  };
}
