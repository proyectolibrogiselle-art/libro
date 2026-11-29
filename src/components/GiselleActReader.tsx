'use client';

import React, { useEffect, useState } from 'react';
import { createPortal } from 'react-dom';

interface GiselleActReaderProps {
  bookTitle: string;
  synopsis: string;
}

const FONT_SIZES = {
  md: '1.05rem',
  lg: '1.18rem',
  xl: '1.3rem',
} as const;

/**
 * Lector cinematográfico interactivo por Actos para /giselle:
 * alterna con suavidad entre la Sinopsis Oficial (Acto I) y el extracto
 * publicado del Capítulo VII (Acto II), con selector tipográfico (A-/A/A+)
 * y Modo Lectura inmersivo libre de distracciones.
 */
export default function GiselleActReader({ bookTitle, synopsis }: GiselleActReaderProps) {
  const [activeAct, setActiveAct] = useState<'act1' | 'act2'>('act1');
  const [fontSize, setFontSize] = useState<'md' | 'lg' | 'xl'>('md');
  const [focusMode, setFocusMode] = useState(false);

  // Permitir salir del Modo Lectura con tecla Escape y bloquear scroll trasero
  useEffect(() => {
    if (!focusMode) return;
    const prevOverflow = document.body.style.overflow;
    document.body.style.overflow = 'hidden';

    const onKeyDown = (e: KeyboardEvent) => {
      if (e.key === 'Escape') {
        setFocusMode(false);
      }
    };
    window.addEventListener('keydown', onKeyDown);

    return () => {
      document.body.style.overflow = prevOverflow;
      window.removeEventListener('keydown', onKeyDown);
    };
  }, [focusMode]);

  const currentFontSize = FONT_SIZES[fontSize];

  const actContent = (
    <>
      {/* Escena de Lectura Acto I */}
      {activeAct === 'act1' && (
        <div key="act1" className="cinema-act-panel" style={{ maxWidth: '64ch' }}>
          <h2
            className="serif-delicate"
            style={{
              fontSize: 'clamp(2.4rem, 4.2vw, 3.5rem)',
              fontWeight: 500,
              lineHeight: 1.08,
              color: '#F7F3EA',
              marginBottom: '30px',
            }}
          >
            Sobre <em style={{ fontStyle: 'italic', color: '#E2C694' }}>{bookTitle}</em>
          </h2>

          <p
            className="montserrat-body editorial-dropcap-dark"
            style={{
              fontSize: currentFontSize,
              lineHeight: 1.98,
              color: '#E7E0D3',
              textAlign: 'left',
              marginBottom: '34px',
              whiteSpace: 'pre-line',
              transition: 'font-size 0.2s ease',
            }}
          >
            {synopsis}
          </p>

          <div
            style={{
              display: 'flex',
              alignItems: 'center',
              gap: '16px',
              marginTop: '34px',
            }}
          >
            <div style={{ height: '1px', width: '48px', backgroundColor: '#C7A36B' }} />
            <p
              className="serif-delicate"
              style={{
                fontSize: '1.48rem',
                fontStyle: 'italic',
                color: '#E2C694',
                margin: 0,
              }}
            >
              &laquo;Giselle&raquo;, una novela psicológica inspirada en hechos reales.
            </p>
          </div>
        </div>
      )}

      {/* Escena de Lectura Acto II (Capítulo VII con fotograma atmosférico) */}
      {activeAct === 'act2' && (
        <div
          key="act2"
          className={`cinema-act-panel ${focusMode ? '' : 'broken-editorial-grid'}`}
          style={{ alignItems: 'start' }}
        >
          {!focusMode && (
            <div className="broken-grid-aside">
              <div style={{ overflow: 'hidden', borderRadius: '2px', border: '1px solid var(--rule-dark)' }}>
                <img
                  src="/images/atmosfera-espejo-hd.jpg"
                  alt="Escena nocturna del Capítulo VII de Giselle"
                  style={{ width: '100%', height: 'auto', display: 'block' }}
                />
              </div>
              <span className="folio-kicker" style={{ display: 'block', color: 'var(--text-muted)', marginTop: '12px' }}>
                Fotograma · Capítulo VII · @carmenibaez22
              </span>
            </div>
          )}

          <div className={focusMode ? '' : 'broken-grid-main'}>
            <h2
              className="serif-delicate"
              style={{
                fontSize: 'clamp(2.2rem, 3.8vw, 3.1rem)',
                fontWeight: 500,
                lineHeight: 1.1,
                color: '#F7F3EA',
                marginBottom: '26px',
              }}
            >
              Capítulo VII · <em style={{ fontStyle: 'italic', color: '#E2C694' }}>Aquella noche</em>
            </h2>

            <div
              className="montserrat-body"
              style={{
                fontSize: currentFontSize,
                lineHeight: 1.96,
                color: '#E7E0D3',
                display: 'flex',
                flexDirection: 'column',
                gap: '18px',
                maxWidth: focusMode ? '58ch' : '54ch',
                transition: 'font-size 0.2s ease',
              }}
            >
              <p className="editorial-dropcap-dark" style={{ margin: 0 }}>
                Lo que ninguno de los dos imaginó fue que esa misma noche volverían a encontrarse en aquel bar que ambos frecuentaban, el mismo donde él la había visto por primera vez.
              </p>
              <p style={{ margin: 0 }}>
                Mike llegó como de costumbre junto a sus amigos, protegido por sus guaruras, siempre atentos a cualquier movimiento extraño alrededor del cantante. Sin embargo, él parecía completamente desconectado de su grupo. Buscaba entre la gente con impaciencia, recorriendo el salón una y otra vez con la mirada.
              </p>
              <p
                className="serif-delicate"
                style={{ fontSize: '1.46rem', fontStyle: 'italic', color: '#E2C694', lineHeight: 1.45, margin: '6px 0 0' }}
              >
                &ldquo;Hasta que por fin la vio. Ahí, entre el humo de los cigarrillos y las luces tenues. Era una imagen sacada de un cuadro.&rdquo;
              </p>
            </div>
          </div>
        </div>
      )}
    </>
  );

  const controlsBar = (
    <div className="reader-toolbar-row">
      {/* Selector de Actos estilo libreto de cine */}
      <div
        role="tablist"
        aria-label={`Actos de lectura de ${bookTitle}`}
        style={{
          display: 'flex',
          flexWrap: 'wrap',
          gap: '12px 28px',
        }}
      >
        <button
          type="button"
          role="tab"
          aria-selected={activeAct === 'act1'}
          onClick={() => setActiveAct('act1')}
          className="cinema-act-tab"
          data-active={activeAct === 'act1'}
        >
          <span className="folio-kicker" style={{ display: 'block', fontSize: '0.66rem', opacity: 0.72 }}>
            Acto I
          </span>
          <span className="serif-delicate" style={{ fontSize: '1.35rem' }}>
            Sinopsis oficial
          </span>
        </button>

        <button
          type="button"
          role="tab"
          aria-selected={activeAct === 'act2'}
          onClick={() => setActiveAct('act2')}
          className="cinema-act-tab"
          data-active={activeAct === 'act2'}
        >
          <span className="folio-kicker" style={{ display: 'block', fontSize: '0.66rem', opacity: 0.72 }}>
            Acto II
          </span>
          <span className="serif-delicate" style={{ fontSize: '1.35rem' }}>
            Capítulo VII · En el bar
          </span>
        </button>
      </div>

      {/* Controles tipográficos y Modo Lectura inmersivo */}
      <div className="reader-tools-group" aria-label="Herramientas de lectura">
        <button
          type="button"
          className="reader-tool-btn"
          data-active={fontSize === 'md'}
          aria-pressed={fontSize === 'md'}
          aria-label="Letra tamaño normal"
          onClick={() => setFontSize('md')}
        >
          A
        </button>
        <button
          type="button"
          className="reader-tool-btn"
          data-active={fontSize === 'lg'}
          aria-pressed={fontSize === 'lg'}
          aria-label="Letra tamaño ampliado"
          onClick={() => setFontSize('lg')}
        >
          A+
        </button>
        <button
          type="button"
          className="reader-tool-btn"
          data-active={fontSize === 'xl'}
          aria-pressed={fontSize === 'xl'}
          aria-label="Letra tamaño editorial grande"
          onClick={() => setFontSize('xl')}
        >
          A++
        </button>
        <button
          type="button"
          className="reader-tool-btn"
          data-active={focusMode}
          aria-pressed={focusMode}
          onClick={() => setFocusMode((prev) => !prev)}
        >
          {focusMode ? 'Salir · Esc' : 'Modo lectura'}
        </button>
      </div>
    </div>
  );

  return (
    <div>
      {controlsBar}
      {actContent}

      {focusMode &&
        typeof document !== 'undefined' &&
        createPortal(
          <div
            className="reader-focus-backdrop"
            data-lenis-prevent="true"
            role="dialog"
            aria-modal="true"
            aria-label={`Modo lectura de ${bookTitle}`}
            onClick={(e) => {
              if (e.target === e.currentTarget) setFocusMode(false);
            }}
          >
            <div className="reader-focus-sheet">
              {controlsBar}
              {actContent}
            </div>
          </div>,
          document.body
        )}
    </div>
  );
}
