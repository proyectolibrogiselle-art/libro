import React, { Suspense } from 'react';
import type { Metadata } from 'next';
import CheckoutReturnClient from '@/components/CheckoutReturnClient';

export const metadata: Metadata = {
  title: 'Comprobante de compra — Giselle',
  description: 'Estado y comprobante oficial de compra en Carmen Ibáñez.',
  robots: { index: false, follow: false },
};

export default function CheckoutReturnPage() {
  return (
    <Suspense
      fallback={
        <div style={{ minHeight: '100vh', backgroundColor: '#F6F1E8', padding: '48px 24px', textAlign: 'center' }}>
          <p className="montserrat-body" style={{ color: '#5C5348' }}>Cargando comprobante...</p>
        </div>
      }
    >
      <CheckoutReturnClient />
    </Suspense>
  );
}
