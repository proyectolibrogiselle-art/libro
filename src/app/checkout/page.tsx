import type { Metadata } from 'next';
import CheckoutClient from '@/components/CheckoutClient';
import { isGetnetConfigured } from '@/lib/getnet';

export const dynamic = 'force-dynamic';

export const metadata: Metadata = {
  title: 'Finalizar compra — Giselle',
  description: 'Adquiere la novela Giselle de Carmen Ibáñez con despacho a todo Chile vía Starken o Chilexpress y pago seguro Getnet.',
  robots: { index: false, follow: false },
};

export default function CheckoutPage() {
  return <CheckoutClient gatewayPending={!isGetnetConfigured()} />;
}
