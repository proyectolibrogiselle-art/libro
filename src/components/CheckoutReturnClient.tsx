'use client';

import React, { useCallback, useEffect, useRef, useState } from 'react';
import Link from 'next/link';
import { useSearchParams } from 'next/navigation';
import { useCart } from '@/components/CartProvider';
import { formatClp, PICKUP_LOCATION, courierName } from '@/lib/shop-config';
import { ArrowLeftIcon } from '@/components/Icons';

interface OrderReceipt {
  orderNumber: string;
  bookTitle: string;
  quantity: number;
  totalClp: number;
  shippingCourier: string;
  buyerFullName: string;
  shippingRegion: string;
  shippingCommune: string;
  paymentStatus: 'pending' | 'approved' | 'rejected' | 'cancelled' | 'awaiting_gateway' | 'failed';
  fulfillmentStatus: string;
  trackingCode: string | null;
  statusMessage: string | null;
  authorization: string | null;
  paymentMethod: string | null;
  createdAt: string;
}

export default function CheckoutReturnClient() {
  const searchParams = useSearchParams();
  const { clearCart } = useCart();

  const ref = searchParams.get('ref') || '';
  const initialToken = searchParams.get('token') || '';
  const cancelled = searchParams.get('cancelled') === '1';

  const tokenRef = useRef<string>(initialToken);
  if (initialToken && !tokenRef.current) {
    tokenRef.current = initialToken;
  }

  const [loading, setLoading] = useState(true);
  const [error, setError] = useState<string | null>(null);
  const [order, setOrder] = useState<OrderReceipt | null>(null);

  const loadStatus = useCallback(async () => {
    const activeToken = tokenRef.current;
    if (!ref || !activeToken) {
      setError('Falta el código o token de verificación del pedido.');
      setLoading(false);
      return;
    }

    setLoading(true);
    setError(null);
    try {
      const url = `/api/checkout/status?ref=${encodeURIComponent(ref)}&token=${encodeURIComponent(activeToken)}${cancelled ? '&cancelled=1' : ''}`;
      const res = await fetch(url, { cache: 'no-store' });
      const data = await res.json().catch(() => ({}));
      if (!res.ok || !data?.success || !data?.order) {
        setError(data?.error || 'No se pudo obtener el estado del pedido.');
        return;
      }

      setOrder(data.order);

      // Limpiar el token de la barra de direcciones tras cargar el comprobante (M3)
      if (typeof window !== 'undefined' && window.location.search.includes('token=')) {
        window.history.replaceState({}, '', `/checkout/retorno?ref=${encodeURIComponent(ref)}`);
      }

      // Vaciar carrito únicamente cuando el pago está aprobado (B1)
      if (data.order.paymentStatus === 'approved') {
        clearCart();
      }
    } catch {
      setError('Error de conexión al consultar el estado del pago.');
    } finally {
      setLoading(false);
    }
  }, [ref, cancelled, clearCart]);

  useEffect(() => {
    loadStatus();
  }, [loadStatus]);

  const statusMeta = (() => {
    switch (order?.paymentStatus) {
      case 'approved':
        return {
          badge: 'Pago aprobado',
          color: '#196336',
          bg: '#E5F3EA',
          border: '#9BD2B0',
          title: '¡Tu pedido está confirmado!',
          subtitle: 'Recibimos tu pago correctamente. Te enviamos la confirmación a tu correo, con todos los detalles de tu pedido.',
        };
      case 'rejected':
      case 'failed':
        return {
          badge: 'Pago rechazado',
          color: '#9C2419',
          bg: '#FBE5E2',
          border: '#E9ACA4',
          title: 'El pago no pudo completarse',
          subtitle: order?.statusMessage || 'La transacción fue rechazada por el banco o medio de pago. Puedes intentar nuevamente.',
        };
      case 'cancelled':
        return {
          badge: 'Pago cancelado',
          color: '#5C5348',
          bg: '#EFE9DE',
          border: '#D7CFC2',
          title: 'Cancelaste el proceso de pago',
          subtitle: 'No se realizó ningún cobro. Tus datos de carrito siguen guardados por si deseas intentarlo otra vez.',
        };
      case 'awaiting_gateway':
        return {
          badge: 'Pedido registrado',
          color: '#6E4E21',
          bg: '#FBF3E4',
          border: '#E2C694',
          title: 'Pedido registrado · Pasarela Getnet en activación',
          subtitle: 'Tu orden quedó guardada. Actualmente estamos completando la validación bancaria de Getnet para habilitar los cobros en línea.',
        };
      default:
        return {
          badge: 'Pago en verificación',
          color: '#9A5400',
          bg: '#FEF0D9',
          border: '#F0C98D',
          title: 'Tu pago se encuentra pendiente de confirmación',
          subtitle: order?.statusMessage || 'Estamos esperando la respuesta definitiva del banco. Puedes actualizar en unos segundos.',
        };
    }
  })();

  return (
    <div style={{ minHeight: '100vh', backgroundColor: '#F6F1E8', color: '#171513', padding: '48px 24px' }}>
      <div style={{ maxWidth: '680px', margin: '0 auto' }}>
        <Link
          href="/"
          className="montserrat-body"
          style={{ display: 'inline-flex', alignItems: 'center', gap: '8px', color: 'var(--accent-copper-deep)', fontSize: '0.88rem', marginBottom: '24px' }}
        >
          <ArrowLeftIcon size={15} />
          <span>Volver a carmenibanez.cl</span>
        </Link>

        <div
          style={{
            backgroundColor: '#FFFFFF',
            border: '1px solid #E2D9CA',
            borderRadius: '4px',
            padding: '32px',
            boxShadow: '0 16px 40px rgba(23, 21, 19, 0.06)',
          }}
        >
          {loading ? (
            <p className="montserrat-body" style={{ fontSize: '0.96rem', color: '#5C5348', margin: 0 }}>
              Consultando estado oficial del pedido...
            </p>
          ) : error || !order ? (
            <div>
              <h1 className="serif-delicate" style={{ fontSize: '1.9rem', margin: '0 0 10px', color: '#9C2419' }}>
                No encontramos este comprobante
              </h1>
              <p className="montserrat-body" style={{ fontSize: '0.92rem', color: '#5C5348', marginBottom: '20px' }}>
                {error || 'Verifica el enlace recibido o escríbenos a contacto@carmenibanez.cl.'}
              </p>
              <Link href="/checkout" className="btn-noir">
                Ir al checkout
              </Link>
            </div>
          ) : (
            <div>
              <span
                className="montserrat-body"
                style={{
                  display: 'inline-block',
                  padding: '5px 12px',
                  borderRadius: '999px',
                  fontSize: '0.75rem',
                  fontWeight: 700,
                  letterSpacing: '0.06em',
                  textTransform: 'uppercase',
                  color: statusMeta.color,
                  backgroundColor: statusMeta.bg,
                  border: `1px solid ${statusMeta.border}`,
                  marginBottom: '14px',
                }}
              >
                {statusMeta.badge}
              </span>

              <h1 className="serif-delicate" style={{ fontSize: '2.1rem', margin: '0 0 8px', color: '#171513' }}>
                {statusMeta.title}
              </h1>
              <p className="montserrat-body" style={{ fontSize: '0.94rem', color: '#5C5348', lineHeight: 1.65, margin: '0 0 24px' }}>
                {statusMeta.subtitle}
              </p>

              <div
                style={{
                  backgroundColor: '#FBF8F3',
                  border: '1px solid #E2D9CA',
                  borderRadius: '4px',
                  padding: '20px',
                  display: 'grid',
                  gridTemplateColumns: 'repeat(auto-fit, minmax(200px, 1fr))',
                  gap: '14px',
                  marginBottom: '24px',
                }}
              >
                <div>
                  <span className="folio-kicker" style={{ display: 'block', color: 'var(--ink-muted)', fontSize: '0.64rem' }}>Orden</span>
                  <strong className="montserrat-body" style={{ fontSize: '0.95rem' }}>{order.orderNumber}</strong>
                </div>
                <div>
                  <span className="folio-kicker" style={{ display: 'block', color: 'var(--ink-muted)', fontSize: '0.64rem' }}>Producto</span>
                  <strong className="montserrat-body" style={{ fontSize: '0.95rem' }}>{order.bookTitle} × {order.quantity}</strong>
                </div>
                <div>
                  <span className="folio-kicker" style={{ display: 'block', color: 'var(--ink-muted)', fontSize: '0.64rem' }}>Monto pagado</span>
                  <strong className="montserrat-body" style={{ fontSize: '0.95rem', color: 'var(--accent-copper-deep)' }}>{formatClp(order.totalClp)}</strong>
                </div>
                {order.shippingCourier === 'retiro' ? (
                  <>
                    <div>
                      <span className="folio-kicker" style={{ display: 'block', color: 'var(--ink-muted)', fontSize: '0.64rem' }}>Forma de entrega</span>
                      <strong className="montserrat-body" style={{ fontSize: '0.92rem' }}>Retiro en oficina · sin costo</strong>
                    </div>
                    <div>
                      <span className="folio-kicker" style={{ display: 'block', color: 'var(--ink-muted)', fontSize: '0.64rem' }}>Dónde retirar</span>
                      <span className="montserrat-body" style={{ fontSize: '0.88rem' }}>{PICKUP_LOCATION.label}</span>
                    </div>
                  </>
                ) : (
                  <>
                    <div>
                      <span className="folio-kicker" style={{ display: 'block', color: 'var(--ink-muted)', fontSize: '0.64rem' }}>Forma de entrega</span>
                      <strong className="montserrat-body" style={{ fontSize: '0.92rem' }}>Envío por {courierName(order.shippingCourier)}</strong>
                      <span className="montserrat-body" style={{ display: 'block', fontSize: '0.8rem', color: 'var(--ink-muted)' }}>El envío lo pagas al recibir</span>
                    </div>
                    <div>
                      <span className="folio-kicker" style={{ display: 'block', color: 'var(--ink-muted)', fontSize: '0.64rem' }}>Se envía a</span>
                      <span className="montserrat-body" style={{ fontSize: '0.88rem' }}>La dirección que ingresaste, en {order.shippingCommune}</span>
                    </div>
                  </>
                )}
                {order.authorization && (
                  <div>
                    <span className="folio-kicker" style={{ display: 'block', color: 'var(--ink-muted)', fontSize: '0.64rem' }}>Autorización Getnet</span>
                    <strong className="montserrat-body" style={{ fontSize: '0.92rem' }}>{order.authorization}</strong>
                  </div>
                )}
                {order.paymentMethod && (
                  <div>
                    <span className="folio-kicker" style={{ display: 'block', color: 'var(--ink-muted)', fontSize: '0.64rem' }}>Medio de pago</span>
                    <span className="montserrat-body" style={{ fontSize: '0.88rem' }}>{order.paymentMethod}</span>
                  </div>
                )}
              </div>

              <div style={{ display: 'flex', flexWrap: 'wrap', gap: '12px' }}>
                {order.paymentStatus === 'pending' && (
                  <button type="button" onClick={loadStatus} className="btn-noir">
                    Actualizar estado
                  </button>
                )}
                {(order.paymentStatus === 'rejected' || order.paymentStatus === 'cancelled' || order.paymentStatus === 'failed') && (
                  <Link href="/checkout" className="btn-noir">
                    Intentar nuevamente
                  </Link>
                )}
                <button
                  type="button"
                  onClick={() => window.print()}
                  className="btn-noir-outline"
                >
                  Imprimir comprobante
                </button>
                <Link href="/" className="btn-noir-outline">
                  Volver al inicio
                </Link>
              </div>
            </div>
          )}
        </div>
      </div>
    </div>
  );
}
