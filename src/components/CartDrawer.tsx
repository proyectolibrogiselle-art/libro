'use client';

import React, { useEffect } from 'react';
import Link from 'next/link';
import { useCart } from '@/components/CartProvider';
import { formatClp, SHOP_CATALOG } from '@/lib/shop-config';
import ChristmasPriceNote from '@/components/ChristmasPriceNote';
import { ArrowRightIcon, ShoppingBagIcon } from '@/components/Icons';

export default function CartDrawer() {
  const {
    quantity,
    dedicationNote,
    isOpen,
    unitPriceClp,
    subtotalClp,
    closeCart,
    addGiselle,
    setQuantity,
    setDedicationNote,
  } = useCart();

  const product = SHOP_CATALOG.giselle;

  useEffect(() => {
    if (!isOpen) return;
    const onKeyDown = (e: KeyboardEvent) => {
      if (e.key === 'Escape') closeCart();
    };
    window.addEventListener('keydown', onKeyDown);
    return () => window.removeEventListener('keydown', onKeyDown);
  }, [isOpen, closeCart]);

  if (!isOpen) return null;

  return (
    <div
      role="dialog"
      aria-modal="true"
      aria-label="Carrito de compras"
      onClick={closeCart}
      style={{
        position: 'fixed',
        inset: 0,
        zIndex: 9999,
        backgroundColor: 'rgba(8, 8, 10, 0.72)',
        backdropFilter: 'blur(4px)',
        display: 'flex',
        justifyContent: 'flex-end',
      }}
    >
      <aside
        onClick={(e) => e.stopPropagation()}
        style={{
          width: '100%',
          maxWidth: '430px',
          height: '100%',
          backgroundColor: '#101013',
          color: '#F7F3EA',
          borderLeft: '1px solid rgba(226, 198, 148, 0.22)',
          display: 'flex',
          flexDirection: 'column',
          boxShadow: '-24px 0 64px rgba(0, 0, 0, 0.55)',
        }}
      >
        {/* Cabecera */}
        <div
          style={{
            padding: '22px 24px',
            borderBottom: '1px solid rgba(226, 198, 148, 0.16)',
            display: 'flex',
            alignItems: 'center',
            justifyContent: 'space-between',
          }}
        >
          <div style={{ display: 'flex', alignItems: 'center', gap: '10px' }}>
            <ShoppingBagIcon size={18} style={{ color: '#E2C694' }} />
            <span className="serif-delicate" style={{ fontSize: '1.45rem', fontWeight: 500 }}>
              Tu bolsa editorial
            </span>
          </div>
          <button
            type="button"
            onClick={closeCart}
            aria-label="Cerrar carrito"
            style={{
              background: 'transparent',
              border: '1px solid rgba(226, 198, 148, 0.25)',
              color: '#E2C694',
              width: '34px',
              height: '34px',
              borderRadius: '50%',
              cursor: 'pointer',
              fontSize: '1rem',
              lineHeight: 1,
            }}
          >
            ✕
          </button>
        </div>

        {/* Contenido */}
        <div style={{ flex: 1, overflowY: 'auto', padding: '24px' }}>
          {quantity === 0 ? (
            <div style={{ textAlign: 'center', padding: '48px 12px' }}>
              <p className="serif-delicate" style={{ fontSize: '1.4rem', color: '#E2C694', marginBottom: '10px' }}>
                Tu bolsa está vacía
              </p>
              <p className="montserrat-body" style={{ fontSize: '0.9rem', color: '#B8B0A2', lineHeight: 1.7, marginBottom: '26px' }}>
                Agrega tu ejemplar impreso de <em>Giselle</em> con despacho a todo Chile.
              </p>
              <button
                type="button"
                onClick={() => addGiselle(1)}
                className="btn-ivory"
                style={{ cursor: 'pointer' }}
              >
                <ShoppingBagIcon size={16} />
                <span>Agregar Giselle · {formatClp(unitPriceClp)}</span>
              </button>
            </div>
          ) : (
            <div style={{ display: 'flex', flexDirection: 'column', gap: '22px' }}>
              {/* Producto */}
              <div
                style={{
                  display: 'grid',
                  gridTemplateColumns: '76px 1fr',
                  gap: '16px',
                  paddingBottom: '20px',
                  borderBottom: '1px solid rgba(226, 198, 148, 0.14)',
                }}
              >
                <img
                  src={product.coverUrl}
                  alt={`Portada oficial de ${product.title}`}
                  style={{
                    width: '76px',
                    height: '112px',
                    objectFit: 'cover',
                    borderRadius: '2px',
                    border: '1px solid rgba(226, 198, 148, 0.25)',
                  }}
                />
                <div>
                  <span className="folio-kicker" style={{ color: '#C7A36B', fontSize: '0.62rem' }}>
                    Carmen Ibáñez
                  </span>
                  <h3 className="serif-delicate" style={{ fontSize: '1.5rem', fontStyle: 'italic', margin: '2px 0 4px', color: '#F7F3EA' }}>
                    {product.title}
                  </h3>
                  <p className="montserrat-body" style={{ fontSize: '0.78rem', color: '#A89F91', margin: '0 0 12px' }}>
                    {product.edition} · {formatClp(unitPriceClp)}
                  </p>

                  <div style={{ display: 'flex', alignItems: 'center', justifyContent: 'space-between', gap: '10px' }}>
                    <div
                      style={{
                        display: 'inline-flex',
                        alignItems: 'center',
                        border: '1px solid rgba(226, 198, 148, 0.3)',
                        borderRadius: '2px',
                      }}
                    >
                      <button
                        type="button"
                        aria-label="Disminuir cantidad"
                        onClick={() => setQuantity(quantity - 1)}
                        style={{
                          width: '30px',
                          height: '30px',
                          background: 'transparent',
                          border: 'none',
                          color: '#F7F3EA',
                          cursor: 'pointer',
                          fontSize: '1rem',
                        }}
                      >
                        −
                      </button>
                      <span
                        className="montserrat-body"
                        style={{ minWidth: '28px', textAlign: 'center', fontSize: '0.88rem', fontWeight: 600 }}
                      >
                        {quantity}
                      </span>
                      <button
                        type="button"
                        aria-label="Aumentar cantidad"
                        onClick={() => setQuantity(quantity + 1)}
                        disabled={quantity >= product.maxQuantity}
                        style={{
                          width: '30px',
                          height: '30px',
                          background: 'transparent',
                          border: 'none',
                          color: quantity >= product.maxQuantity ? '#6E675C' : '#F7F3EA',
                          cursor: quantity >= product.maxQuantity ? 'not-allowed' : 'pointer',
                          fontSize: '1rem',
                        }}
                      >
                        +
                      </button>
                    </div>

                    <button
                      type="button"
                      onClick={() => setQuantity(0)}
                      className="montserrat-body"
                      style={{
                        background: 'transparent',
                        border: 'none',
                        color: '#A89F91',
                        fontSize: '0.76rem',
                        textDecoration: 'underline',
                        cursor: 'pointer',
                      }}
                    >
                      Quitar
                    </button>
                  </div>
                </div>
              </div>

              {/* Dedicatoria opcional */}
              <div>
                <label
                  htmlFor="cart-dedication-note"
                  className="folio-kicker"
                  style={{ display: 'block', color: '#E2C694', marginBottom: '8px', fontSize: '0.68rem' }}
                >
                  Dedicatoria para el ejemplar (opcional)
                </label>
                <textarea
                  id="cart-dedication-note"
                  rows={3}
                  maxLength={240}
                  value={dedicationNote}
                  onChange={(e) => setDedicationNote(e.target.value)}
                  placeholder="Ej: Para Sofía, con cariño..."
                  className="montserrat-body"
                  style={{
                    width: '100%',
                    padding: '10px 12px',
                    backgroundColor: 'rgba(255, 255, 255, 0.04)',
                    border: '1px solid rgba(226, 198, 148, 0.22)',
                    borderRadius: '2px',
                    color: '#F7F3EA',
                    fontSize: '0.85rem',
                    resize: 'vertical',
                  }}
                />
                <p className="montserrat-body" style={{ fontSize: '0.74rem', color: '#8F877B', margin: '6px 0 0' }}>
                  {dedicationNote.length}/240 caracteres
                </p>
              </div>

              {/* Aviso despacho */}
              <div
                style={{
                  padding: '14px 16px',
                  backgroundColor: 'rgba(199, 163, 107, 0.08)',
                  border: '1px solid rgba(199, 163, 107, 0.28)',
                  borderRadius: '2px',
                }}
              >
                <p className="folio-kicker" style={{ color: '#E2C694', margin: '0 0 4px', fontSize: '0.65rem' }}>
                  Entrega
                </p>
                <p className="montserrat-body" style={{ fontSize: '0.82rem', color: '#D5CEC0', margin: 0, lineHeight: 1.55 }}>
                  <strong>Envío a todo Chile</strong> por Starken o Chilexpress (pagas el envío al recibir), o <strong>retiro sin costo</strong> en Las Condes.
                </p>
              </div>
            </div>
          )}
        </div>

        {/* Pie con subtotal y botón checkout */}
        {quantity > 0 && (
          <div
            style={{
              padding: '20px 24px 24px',
              borderTop: '1px solid rgba(226, 198, 148, 0.16)',
              backgroundColor: '#0B0B0D',
            }}
          >
            <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'baseline', marginBottom: '6px' }}>
              <span className="montserrat-body" style={{ fontSize: '0.86rem', color: '#B8B0A2' }}>
                Subtotal ({quantity} {quantity === 1 ? 'ejemplar' : 'ejemplares'})
              </span>
              <strong className="serif-delicate" style={{ fontSize: '1.5rem', color: '#E2C694', fontWeight: 500 }}>
                {formatClp(subtotalClp)}
              </strong>
            </div>
            <ChristmasPriceNote tone="dark" size="compact" className="christmas-note-cart" />
            <p className="montserrat-body" style={{ fontSize: '0.76rem', color: '#8F877B', margin: '0 0 16px' }}>
              Envío por pagar o retiro sin costo · Pago seguro vía Getnet
            </p>

            <Link
              href="/checkout"
              onClick={closeCart}
              className="btn-ivory"
              style={{
                width: '100%',
                justifyContent: 'center',
              }}
            >
              <span>Ir a despacho y pago</span>
              <ArrowRightIcon size={15} />
            </Link>
          </div>
        )}
      </aside>
    </div>
  );
}
