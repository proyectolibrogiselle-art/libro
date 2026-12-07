'use client';

import React, { useId, useState } from 'react';
import { ArrowRightIcon } from '@/components/Icons';

interface AuthorBioProps {
  /** Biografía completa (párrafos separados por línea en blanco). */
  text: string;
  /** Frase destacada que se muestra siempre (si existe como párrafo propio en el texto). */
  highlight?: string;
}

/**
 * Biografía plegable: introducción breve (2 primeras frases) + frase destacada
 * siempre visibles; el resto se despliega con «Leer biografía completa».
 * Mismo patrón accesible que AuthorPoetics (button + aria-expanded).
 */
export default function AuthorBio({ text, highlight = 'Escribo sobre vidas reales.' }: AuthorBioProps) {
  const [open, setOpen] = useState(false);
  const panelId = useId();

  const paragraphs = text
    .split(/\n\s*\n/)
    .map((p) => p.trim())
    .filter(Boolean);

  const hasHighlight = paragraphs.some((p) => p === highlight);
  const rest = paragraphs.filter((p) => p !== highlight);
  const first = rest[0] ?? '';
  const sentences = first.split(/(?<=[.!?»])\s+/);
  const intro = sentences.slice(0, 2).join(' ');
  const firstRemainder = sentences.slice(2).join(' ');
  const hidden = [firstRemainder, ...rest.slice(1)].filter(Boolean);
  const canCollapse = hidden.length > 0;

  const bodyStyle: React.CSSProperties = {
    fontSize: 'var(--fs-body)',
    lineHeight: 1.85,
    color: '#1E1B18',
    maxWidth: '62ch',
    margin: 0,
  };

  return (
    <div>
      <p className="montserrat-body editorial-dropcap" style={{ ...bodyStyle, marginBottom: '22px' }}>
        {intro}
      </p>

      {hasHighlight && (
        <p
          className="serif-delicate"
          style={{
            fontSize: 'clamp(1.6rem, 2.6vw, 2rem)',
            fontStyle: 'italic',
            lineHeight: 1.3,
            color: '#6E4E21',
            margin: '0 0 24px',
            paddingLeft: '16px',
            borderLeft: '2px solid var(--accent-copper-deep)',
          }}
        >
          {highlight}
        </p>
      )}

      {canCollapse && (
        <>
          <div
            id={panelId}
            hidden={!open}
            style={{ display: open ? 'flex' : undefined, flexDirection: 'column', gap: '20px', marginBottom: '8px' }}
          >
            {hidden.map((p, i) => (
              <p key={i} className="montserrat-body" style={bodyStyle}>
                {p}
              </p>
            ))}
          </div>

          <button
            type="button"
            onClick={() => setOpen((v) => !v)}
            aria-expanded={open}
            aria-controls={panelId}
            className="folio-kicker"
            style={{
              background: 'none',
              border: 'none',
              padding: '12px 0',
              minHeight: '44px',
              color: 'var(--accent-copper-deep)',
              cursor: 'pointer',
              display: 'inline-flex',
              alignItems: 'center',
              gap: '8px',
              fontSize: '0.78rem',
            }}
          >
            <span>{open ? 'Contraer biografía' : 'Leer biografía completa'}</span>
            <ArrowRightIcon
              size={12}
              style={{ transform: open ? 'rotate(-90deg)' : 'rotate(90deg)' }}
            />
          </button>
        </>
      )}
    </div>
  );
}
