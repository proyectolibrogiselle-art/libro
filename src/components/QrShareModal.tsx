'use client';

import React, { useState, useEffect } from 'react';
import { createPortal } from 'react-dom';
import { CloseIcon } from '@/components/Icons';

interface QrShareModalProps {
  variant?: 'paper' | 'dark';
}

/**
 * Botón + modal editorial con portal al body para ver y descargar
 * el código QR oficial de https://carmenibanez.cl.
 */
export default function QrShareModal({ variant = 'paper' }: QrShareModalProps) {
  const [open, setOpen] = useState(false);
  const [mounted, setMounted] = useState(false);

  useEffect(() => {
    setMounted(true);
  }, []);

  useEffect(() => {
    if (!open) return;
    const onKeyDown = (e: KeyboardEvent) => {
      if (e.key === 'Escape') setOpen(false);
    };
    window.addEventListener('keydown', onKeyDown);
    return () => window.removeEventListener('keydown', onKeyDown);
  }, [open]);

  const isDark = variant === 'dark';

  const modalContent =
    open && mounted
      ? createPortal(
          <div
            role="dialog"
            aria-modal="true"
            aria-label="Código QR oficial de carmenibanez.cl"
            data-lenis-prevent="true"
            onClick={() => setOpen(false)}
            style={{
              position: 'fixed',
              inset: 0,
              zIndex: 9999,
              backgroundColor: 'rgba(10, 9, 8, 0.82)',
              backdropFilter: 'blur(8px)',
              display: 'flex',
              alignItems: 'center',
              justifyContent: 'center',
              padding: '20px',
            }}
          >
            <div
              data-lenis-prevent="true"
              onClick={(e) => e.stopPropagation()}
              style={{
                width: '100%',
                maxWidth: '420px',
                maxHeight: '88vh',
                overflowY: 'auto',
                overscrollBehavior: 'contain',
                backgroundColor: '#FAF6EE',
                color: '#171513',
                borderRadius: '14px',
                border: '1px solid rgba(199, 163, 107, 0.5)',
                padding: '28px 24px',
                position: 'relative',
                textAlign: 'center',
                boxShadow: '0 24px 64px rgba(0, 0, 0, 0.5)',
              }}
            >
              <button
                type="button"
                aria-label="Cerrar ventana QR"
                onClick={() => setOpen(false)}
                style={{
                  position: 'absolute',
                  top: '14px',
                  right: '14px',
                  background: 'rgba(23, 21, 19, 0.08)',
                  border: 'none',
                  borderRadius: '50%',
                  width: '34px',
                  height: '34px',
                  display: 'flex',
                  alignItems: 'center',
                  justifyContent: 'center',
                  cursor: 'pointer',
                  color: '#171513',
                }}
              >
                <CloseIcon size={17} />
              </button>

              <p
                className="folio-kicker"
                style={{ color: 'var(--accent-copper-deep)', marginBottom: '6px' }}
              >
                Acceso directo · carmenibanez.cl
              </p>
              <h3
                className="serif-delicate"
                style={{
                  fontSize: '1.75rem',
                  fontWeight: 500,
                  margin: '0 0 14px 0',
                  color: '#171513',
                }}
              >
                Código QR oficial
              </h3>

              <div
                style={{
                  backgroundColor: '#FFFFFF',
                  padding: '14px',
                  borderRadius: '10px',
                  border: '1px solid rgba(23, 21, 19, 0.12)',
                  display: 'inline-block',
                  marginBottom: '14px',
                }}
              >
                <img
                  src="/qr/carmenibanez-qr-imprenta.png"
                  alt="Código QR oficial hacia https://carmenibanez.cl"
                  width={220}
                  height={220}
                  style={{ display: 'block', width: '220px', height: '220px' }}
                />
              </div>

              <p
                className="montserrat-body"
                style={{
                  fontSize: '0.86rem',
                  color: '#4D453D',
                  lineHeight: 1.6,
                  marginBottom: '18px',
                }}
              >
                Escanea con la cámara de tu celular para abrir directamente el sitio oficial de Carmen Ibáñez, o descarga los archivos para compartir o imprimir.
              </p>

              <div
                style={{
                  display: 'flex',
                  gap: '10px',
                  justifyContent: 'center',
                  flexWrap: 'wrap',
                }}
              >
                <a
                  href="/qr/carmenibanez-qr-imprenta.png"
                  download="carmenibanez-qr-imprenta.png"
                  className="btn-paper-outline"
                  style={{ fontSize: '0.82rem', padding: '9px 14px' }}
                >
                  Descargar PNG
                </a>
                <a
                  href="/qr/carmenibanez-qr-imprenta.svg"
                  download="carmenibanez-qr-imprenta.svg"
                  className="btn-paper-outline"
                  style={{ fontSize: '0.82rem', padding: '9px 14px' }}
                >
                  Descargar SVG
                </a>
              </div>
            </div>
          </div>,
          document.body
        )
      : null;

  return (
    <>
      <button
        type="button"
        onClick={() => setOpen(true)}
        className={isDark ? 'montserrat-body petrol-footer-link' : 'btn-paper-outline'}
        style={
          isDark
            ? {
                background: 'transparent',
                border: 'none',
                padding: 0,
                cursor: 'pointer',
                fontSize: 'inherit',
              }
            : {
                fontSize: '0.82rem',
                padding: '9px 16px',
                marginTop: '14px',
              }
        }
      >
        <span>Ver QR oficial de la web</span>
      </button>
      {modalContent}
    </>
  );
}
