'use client';

import React, { useState, useEffect } from 'react';
import { createPortal } from 'react-dom';
import { News } from '@/types/entities';
import { ArrowRightIcon, CloseIcon } from '@/components/Icons';

interface NewsSectionProps {
  newsList: News[];
}

/** Recorta el extracto en el último límite de palabra completa (sin cortar palabras a la mitad). */
function truncateByWord(text: string, maxChars: number): string {
  const clean = text.replace(/\s+/g, ' ').trim();
  if (clean.length <= maxChars) return clean;
  const sliced = clean.slice(0, maxChars);
  const lastSpace = sliced.lastIndexOf(' ');
  return `${(lastSpace > 40 ? sliced.slice(0, lastSpace) : sliced).trim()}…`;
}

/**
 * Índice editorial de prensa con divisores arquitectónicos de 1px y modal de lectura.
 */
export default function NewsSection({ newsList }: NewsSectionProps) {
  const [selectedNews, setSelectedNews] = useState<News | null>(null);

  useEffect(() => {
    const onKeyDown = (e: KeyboardEvent) => {
      if (e.key === 'Escape') setSelectedNews(null);
    };
    if (selectedNews) {
      window.addEventListener('keydown', onKeyDown);
      document.body.style.overflow = 'hidden';
    } else {
      document.body.style.overflow = '';
    }
    return () => {
      window.removeEventListener('keydown', onKeyDown);
      document.body.style.overflow = '';
    };
  }, [selectedNews]);

  if (!newsList || newsList.length === 0) {
    return null;
  }

  return (
    <>
      <div className="editorial-press-grid">
        {newsList.map((item, idx) => {
          const preview = truncateByWord(item.content, 165);
          const formattedDate = new Date(item.published_at).toLocaleDateString('es-ES', {
            timeZone: 'America/Santiago',
            day: '2-digit',
            month: 'short',
            year: 'numeric',
          });

          return (
            <article key={item.id} className="editorial-press-item" data-cursor="LEER">
              <div>
                {/* Sin foto propia se usa la portada del lanzamiento, para que todas las tarjetas queden parejas */}
                <div className="editorial-press-media">
                  {/* eslint-disable-next-line @next/next/no-img-element */}
                  <img src={item.image_url || '/videos/lanzamiento-giselle-portada.jpg'} alt="" loading="lazy" decoding="async" />
                </div>
                <div
                  style={{
                    display: 'flex',
                    alignItems: 'center',
                    justifyContent: 'space-between',
                    gap: '12px',
                    marginBottom: '16px',
                  }}
                >
                  <span className="folio-kicker" style={{ color: 'var(--accent-copper-deep)' }}>
                    {formattedDate}
                  </span>
                  <span className="folio-kicker" style={{ color: '#9C9083' }}>
                    N° {String(idx + 1).padStart(2, '0')}
                  </span>
                </div>

                <h3
                  className="serif-delicate"
                  style={{
                    fontSize: 'clamp(1.55rem, 2.4vw, 1.95rem)',
                    fontWeight: 500,
                    marginBottom: '12px',
                    color: '#171513',
                    lineHeight: 1.2,
                  }}
                >
                  {item.title}
                </h3>

                <p
                  className="montserrat-body"
                  style={{
                    fontSize: 'var(--fs-body)',
                    color: '#4D453D',
                    lineHeight: 1.75,
                    maxWidth: '52ch',
                  }}
                >
                  {preview}
                </p>
              </div>

              <div style={{ marginTop: '26px' }}>
                <button
                  type="button"
                  onClick={() => setSelectedNews(item)}
                  className="montserrat-body"
                  style={{
                    background: 'none',
                    border: 'none',
                    borderBottom: '1px solid rgba(23, 21, 19, 0.3)',
                    padding: '0 0 4px',
                    cursor: 'pointer',
                    fontSize: '0.82rem',
                    letterSpacing: '0.08em',
                    textTransform: 'uppercase',
                    fontWeight: 600,
                    color: '#171513',
                    display: 'inline-flex',
                    alignItems: 'center',
                    gap: '8px',
                  }}
                >
                  <span>Leer artículo completo</span>
                  <ArrowRightIcon size={14} />
                </button>
              </div>
            </article>
          );
        })}
      </div>

      {selectedNews &&
        typeof document !== 'undefined' &&
        createPortal(
          <div
            className="gallery-lightbox-backdrop"
            data-lenis-prevent="true"
            onClick={() => setSelectedNews(null)}
            role="dialog"
            aria-modal="true"
            aria-label={selectedNews.title}
          >
            <div
              className="gallery-lightbox-content"
              data-lenis-prevent="true"
              style={{
                maxWidth: '720px',
                maxHeight: '88vh',
                overflowY: 'auto',
                overscrollBehavior: 'contain',
              }}
              onClick={(e) => e.stopPropagation()}
            >
              <button
                type="button"
                onClick={() => setSelectedNews(null)}
                aria-label="Cerrar artículo"
                className="gallery-lightbox-close-btn"
              >
                <CloseIcon size={18} />
              </button>

              {selectedNews.image_url && (
                <div style={{ backgroundColor: '#121215', borderBottom: '1px solid rgba(23, 21, 19, 0.1)' }}>
                  <img
                    src={selectedNews.image_url}
                    alt={selectedNews.title}
                    style={{
                      width: '100%',
                      maxHeight: '420px',
                      objectFit: 'contain',
                      display: 'block',
                      margin: '0 auto',
                    }}
                  />
                </div>
              )}

              <div style={{ padding: '36px 38px 40px' }}>
                <span className="folio-kicker" style={{ color: 'var(--accent-copper-deep)', display: 'block', marginBottom: '12px' }}>
                  {new Date(selectedNews.published_at).toLocaleDateString('es-ES', {
            timeZone: 'America/Santiago',
                    day: '2-digit',
                    month: 'long',
                    year: 'numeric',
                  })}
                </span>

                <h3
                  className="serif-delicate"
                  style={{
                    fontSize: 'clamp(1.8rem, 3vw, 2.35rem)',
                    fontWeight: 500,
                    color: '#171513',
                    lineHeight: 1.2,
                    marginBottom: '22px',
                  }}
                >
                  {selectedNews.title}
                </h3>

                <p
                  className="montserrat-body"
                  style={{
                    fontSize: 'var(--fs-body)',
                    color: '#3A332C',
                    lineHeight: 1.88,
                    whiteSpace: 'pre-line',
                    margin: 0,
                  }}
                >
                  {selectedNews.content}
                </p>
              </div>
            </div>
          </div>,
          document.body
        )}
    </>
  );
}
