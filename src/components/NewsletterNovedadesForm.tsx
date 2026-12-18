'use client';

import React, { useEffect, useRef, useState } from 'react';
import { ArrowRightIcon, CheckIcon, SpinnerIcon } from '@/components/Icons';

interface NewsletterNovedadesFormProps {
  bookTitle: string;
  theme?: 'light' | 'dark';
}

/**
 * Inscripción al Club de Lectura (página de cada libro).
 * Usa /api/contact (tipo 'club'): Turnstile + honeypot + límite 2/24h, aviso a la autora
 * y correo de bienvenida automático. Si el envío falla, respaldo mailto.
 * (El tipo global window.turnstile se declara en ContactForm.tsx.)
 */
export default function NewsletterNovedadesForm({
  bookTitle,
  theme = 'dark',
}: NewsletterNovedadesFormProps) {
  const [nombre, setNombre] = useState('');
  const [correo, setCorreo] = useState('');
  const [hp, setHp] = useState('');
  const [status, setStatus] = useState<'idle' | 'loading' | 'done' | 'mailto' | 'error'>('idle');
  const [errorMsg, setErrorMsg] = useState('');
  const [turnstileToken, setTurnstileToken] = useState('');
  const isDark = theme === 'dark';

  const containerRef = useRef<HTMLDivElement>(null);
  const widgetIdRef = useRef<string | null>(null);
  const rawSiteKey = process.env.NEXT_PUBLIC_TURNSTILE_SITE_KEY || '';
  const hasTurnstile = Boolean(rawSiteKey && !rawSiteKey.includes('xxxx'));

  useEffect(() => {
    if (!hasTurnstile) return;
    const render = () => {
      if (window.turnstile && containerRef.current && !widgetIdRef.current) {
        try {
          widgetIdRef.current = window.turnstile.render(containerRef.current, {
            sitekey: rawSiteKey,
            theme: isDark ? 'dark' : 'light',
            callback: (t: string) => setTurnstileToken(t),
            'expired-callback': () => setTurnstileToken(''),
            'error-callback': () => setTurnstileToken(''),
          });
        } catch (e) {
          console.warn('[Turnstile] Error al inicializar widget del club:', e);
        }
      }
    };
    let script = document.getElementById('cf-turnstile-script') as HTMLScriptElement | null;
    if (!script) {
      script = document.createElement('script');
      script.id = 'cf-turnstile-script';
      script.src = 'https://challenges.cloudflare.com/turnstile/v0/api.js?render=explicit';
      script.async = true;
      script.defer = true;
      script.addEventListener('load', render);
      document.body.appendChild(script);
    } else if (window.turnstile) {
      render();
    } else {
      script.addEventListener('load', render);
    }
    return () => {
      script?.removeEventListener('load', render);
      if (widgetIdRef.current && window.turnstile) {
        try {
          window.turnstile.remove(widgetIdRef.current);
        } catch {
          /* limpieza silenciosa */
        }
        widgetIdRef.current = null;
      }
    };
  }, [hasTurnstile, rawSiteKey, isDark]);

  const resetWidget = () => {
    if (widgetIdRef.current && window.turnstile) {
      window.turnstile.reset(widgetIdRef.current);
      setTurnstileToken('');
    }
  };

  const openMailtoFallback = () => {
    const subject = encodeURIComponent(`Club de Lectura de ${bookTitle} — ${nombre.trim()}`);
    const body = encodeURIComponent(
      `Hola Carmen,\n\nQuiero unirme al Club de Lectura de "${bookTitle}" y recibir novedades, próximas presentaciones y actividades.\n\nNombre: ${nombre.trim()}\nCorreo: ${correo.trim()}\n`
    );
    window.location.href = `mailto:contacto@carmenibanez.cl?subject=${subject}&body=${body}`;
  };

  const handleSubmit = async (e: React.FormEvent<HTMLFormElement>) => {
    e.preventDefault();
    if (!nombre.trim() || !correo.trim()) return;
    setErrorMsg('');
    if (hasTurnstile && !turnstileToken) {
      setStatus('error');
      setErrorMsg('Completa la verificación de seguridad antes de continuar.');
      return;
    }
    setStatus('loading');
    try {
      const res = await fetch('/api/contact', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({
          tipo: 'club',
          libro: bookTitle,
          nombre,
          correo,
          website_hp: hp,
          turnstileToken: hasTurnstile ? turnstileToken : 'local-dev-preview',
        }),
      });
      const data = await res.json().catch(() => ({}));
      if (!res.ok || !data.success) {
        setStatus('error');
        const fieldMsg = data.errors ? (Object.values(data.errors)[0] as string[] | undefined)?.[0] : '';
        setErrorMsg(fieldMsg || data.message || 'No fue posible completar tu inscripción. Inténtalo nuevamente.');
        resetWidget();
        return;
      }
      if (data.sent) {
        setStatus('done');
      } else {
        setStatus('mailto');
        openMailtoFallback();
      }
    } catch {
      setStatus('error');
      setErrorMsg('Problema de conexión. Inténtalo nuevamente en unos minutos.');
      resetWidget();
    }
  };

  const noticeStyle: React.CSSProperties = {
    display: 'flex',
    alignItems: 'flex-start',
    gap: '8px',
    padding: '12px 14px',
    borderRadius: '3px',
    backgroundColor: isDark ? 'rgba(199, 163, 107, 0.14)' : 'rgba(140, 101, 46, 0.09)',
    border: `1px solid ${isDark ? 'rgba(226, 198, 148, 0.35)' : 'rgba(140, 101, 46, 0.3)'}`,
    color: isDark ? '#E2C694' : '#5C411C',
    fontSize: '0.84rem',
    lineHeight: 1.5,
  };

  if (status === 'done') {
    const first = nombre.trim().split(/\s+/)[0];
    return (
      <div
        className={isDark ? 'noir-atelier-card' : 'paper-card'}
        style={{ padding: '38px 30px', textAlign: 'center', display: 'flex', flexDirection: 'column', alignItems: 'center', gap: '14px' }}
        role="status"
        aria-live="polite"
      >
        <span style={{ color: isDark ? '#E2C694' : '#8C6329' }}>
          <CheckIcon size={28} />
        </span>
        <h3 className="serif-delicate" style={{ margin: 0, fontSize: '1.5rem', color: isDark ? '#F3EDE2' : '#1E1B18' }}>
          {first ? `¡Ya eres parte del club, ${first}!` : '¡Ya eres parte del club!'}
        </h3>
        <p className="montserrat-body" style={{ margin: 0, fontSize: '0.92rem', lineHeight: 1.7, color: isDark ? '#C8C0B2' : '#51483E' }}>
          Te enviamos un correo de bienvenida a <strong>{correo.trim()}</strong>. Desde ahora recibirás novedades, presentaciones y encuentros literarios.
        </p>
        <p className="montserrat-body" style={{ margin: 0, fontSize: '0.78rem', color: isDark ? '#8E8679' : 'var(--ink-muted)' }}>
          Si no lo ves en unos minutos, revisa spam o promociones.
        </p>
      </div>
    );
  }

  const isLoading = status === 'loading';

  return (
    <form
      onSubmit={handleSubmit}
      className={isDark ? 'noir-atelier-card' : 'paper-card'}
      noValidate
      aria-busy={isLoading}
      style={{ padding: '34px 30px', display: 'flex', flexDirection: 'column', gap: '18px' }}
    >
      {/* Honeypot antispam */}
      <div style={{ display: 'none' }} aria-hidden="true">
        <label htmlFor="club-website">No complete este campo</label>
        <input id="club-website" name="website_hp" type="text" tabIndex={-1} autoComplete="off" value={hp} onChange={(e) => setHp(e.target.value)} />
      </div>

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
          maxLength={100}
          value={nombre}
          onChange={(e) => setNombre(e.target.value)}
          placeholder="Tu nombre"
          autoComplete="name"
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
          maxLength={150}
          value={correo}
          onChange={(e) => setCorreo(e.target.value)}
          placeholder="tucorreo@ejemplo.com"
          autoComplete="email"
          className={isDark ? 'noir-input' : 'paper-input'}
        />
      </div>

      {hasTurnstile && (
        <div style={{ display: 'flex', justifyContent: 'center' }}>
          <div ref={containerRef} />
        </div>
      )}

      {status === 'error' && errorMsg && (
        <div role="alert" style={noticeStyle}>
          <span>{errorMsg}</span>
        </div>
      )}

      <button
        type="submit"
        className="btn-copper"
        disabled={isLoading}
        style={{ marginTop: '4px', width: '100%', opacity: isLoading ? 0.8 : 1, cursor: isLoading ? 'not-allowed' : 'pointer' }}
      >
        {isLoading ? (
          <>
            <SpinnerIcon size={15} />
            <span>Inscribiendo...</span>
          </>
        ) : (
          <>
            <span>Unirme al club de lectura</span>
            <ArrowRightIcon size={15} />
          </>
        )}
      </button>

      {status === 'mailto' && (
        <div style={noticeStyle}>
          <CheckIcon size={16} />
          <span>Se abrió tu correo para confirmar tu inscripción al club de Carmen Ibáñez. Pulsa «Enviar» para completarla.</span>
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
