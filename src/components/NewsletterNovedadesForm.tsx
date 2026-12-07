'use client';

import React, { useState } from 'react';
import { ArrowRightIcon, CheckIcon } from '@/components/Icons';

interface NewsletterNovedadesFormProps {
  bookTitle: string;
  theme?: 'light' | 'dark';
}

/**
 * Formulario de registro de novedades para la página de Giselle.
 * En modo 'dark' se integra con la atmósfera nocturna cinematográfica de /giselle.
 */
export default function NewsletterNovedadesForm({
  bookTitle,
  theme = 'dark',
}: NewsletterNovedadesFormProps) {
  const [nombre, setNombre] = useState('');
  const [correo, setCorreo] = useState('');
  const [submitted, setSubmitted] = useState(false);
  const isDark = theme === 'dark';

  const handleSubmit = (e: React.FormEvent<HTMLFormElement>) => {
    e.preventDefault();
    if (!nombre.trim() || !correo.trim()) return;

    const subject = encodeURIComponent(`Novedades de ${bookTitle} — ${nombre.trim()}`);
    const body = encodeURIComponent(
      `Hola Carmen,\n\nQuiero recibir novedades de "${bookTitle}", próximas presentaciones y actividades.\n\nNombre: ${nombre.trim()}\nCorreo: ${correo.trim()}\n`
    );

    setSubmitted(true);
    window.location.href = `mailto:contacto@carmenibanez.cl?subject=${subject}&body=${body}`;
  };

  return (
    <form
      onSubmit={handleSubmit}
      className={isDark ? 'noir-atelier-card' : 'paper-card'}
      style={{
        padding: '34px 30px',
        display: 'flex',
        flexDirection: 'column',
        gap: '18px',
      }}
    >
      <div>
        <label
          htmlFor="club-nombre"
          className="folio-kicker"
          style={{ color: isDark ? '#C8C0B2' : '#4D453D', display: 'block', marginBottom: '8px' }}
        >
          Nombre completo
        </label>
        <input
          type="text"
          id="club-nombre"
          name="nombre"
          required
          maxLength={120}
          value={nombre}
          onChange={(e) => setNombre(e.target.value)}
          placeholder="Tu nombre"
          className={isDark ? 'noir-input' : 'paper-input'}
        />
      </div>

      <div>
        <label
          htmlFor="club-correo"
          className="folio-kicker"
          style={{ color: isDark ? '#C8C0B2' : '#4D453D', display: 'block', marginBottom: '8px' }}
        >
          Correo electrónico
        </label>
        <input
          type="email"
          id="club-correo"
          name="correo"
          required
          maxLength={254}
          value={correo}
          onChange={(e) => setCorreo(e.target.value)}
          placeholder="tucorreo@ejemplo.com"
          className={isDark ? 'noir-input' : 'paper-input'}
        />
      </div>

      <button
        type="submit"
        className="btn-copper"
        style={{
          marginTop: '4px',
          width: '100%',
        }}
      >
        <span>Unirme al club de lectura</span>
        <ArrowRightIcon size={15} />
      </button>

      {submitted && (
        <div
          style={{
            display: 'flex',
            alignItems: 'center',
            gap: '8px',
            padding: '12px 14px',
            borderRadius: '3px',
            backgroundColor: isDark ? 'rgba(199, 163, 107, 0.14)' : 'rgba(140, 101, 46, 0.09)',
            border: `1px solid ${isDark ? 'rgba(226, 198, 148, 0.35)' : 'rgba(140, 101, 46, 0.3)'}`,
            color: isDark ? '#E2C694' : '#5C411C',
            fontSize: '0.84rem',
            lineHeight: 1.45,
          }}
        >
          <CheckIcon size={16} />
          <span>Se abrió tu correo para confirmar tu inscripción al club de Carmen Ibáñez.</span>
        </div>
      )}

      <p
        className="montserrat-body"
        style={{
          fontSize: '0.78rem',
          color: isDark ? '#8E8679' : 'var(--ink-muted)',
          textAlign: 'center',
          margin: 0,
        }}
      >
        Espacio de conversación, lecturas y novedades enviadas directamente a tu correo.
      </p>
    </form>
  );
}
