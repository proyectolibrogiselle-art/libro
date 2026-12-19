import type { Metadata } from 'next';
import CheckoutClient from '@/components/CheckoutClient';
import { isGetnetConfigured } from '@/lib/getnet';

export const dynamic = 'force-dynamic';

export const metadata: Metadata = {
  title: 'Finalizar compra — Giselle',
  description: 'Adquiere la novela Giselle de Carmen Ibáñez con despacho a todo Chile vía Starken o Chilexpress y pago seguro Getnet.',
  robots: { index: false, follow: false },
  openGraph: {
    title: 'Compra «Giselle» de Carmen Ibáñez',
    description: 'Tu ejemplar impreso con envío a todo Chile o retiro sin costo en Las Condes. Pago seguro con Getnet.',
    url: 'https://carmenibanez.cl/checkout',
    type: 'website',
    images: [{ url: 'https://carmenibanez.cl/images/og-checkout.jpg', width: 1200, height: 630, alt: 'Portada de «Giselle», novela de Carmen Ibáñez' }],
  },
  twitter: {
    card: 'summary_large_image',
    title: 'Compra «Giselle» de Carmen Ibáñez',
    description: 'Tu ejemplar impreso con envío a todo Chile o retiro sin costo en Las Condes.',
    images: ['https://carmenibanez.cl/images/og-checkout.jpg'],
  },
};

export default function CheckoutPage() {
  return <CheckoutClient gatewayPending={!isGetnetConfigured()} />;
}
