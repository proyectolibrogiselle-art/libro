'use client';

import React, { useState, useEffect, useRef } from 'react';
import { ArrowRightIcon, CheckIcon, SpinnerIcon } from '@/components/Icons';
import { LINEAS_EDITORIALES, type LineaEditorial } from '@/lib/editorial';

declare global {
  interface Window {
    turnstile?: {
      render: (
        container: HTMLElement | string,
        params: {
          sitekey: string;
          callback?: (token: string) => void;
          'error-callback'?: () => void;
          'expired-callback'?: () => void;
          theme?: 'light' | 'dark' | 'auto';
          size?: 'normal' | 'compact' | 'flexible';
        }
      ) => string;
      reset: (widgetId?: string) => void;
      remove: (widgetId?: string) => void;
    };
  }
}

const DEST_EMAIL = 'contacto@carmenibanez.cl';
const MAX_MESSAGE_LENGTH = 500;

interface ContactFormProps {
  /** 'editorial': formulario «Cuéntanos tu historia», con la línea editorial de interés. */
  variant?: 'contacto' | 'editorial';
  linea?: LineaEditorial | '';
  onLineaChange?: (linea: LineaEditorial | '') => void;
}

export default function ContactForm({ variant = 'contacto', linea = '', onLineaChange }: ContactFormProps) {
  const isEditorial = variant === 'editorial';
  // Los dos formularios conviven en la portada: cada uno necesita ids propios
  const fid = (campo: string) => (isEditorial ? `editorial-${campo}` : campo);
  const [formData, setFormData] = useState({
    nombre: '',
    correo: '',
    mensaje: '',
    website_hp: '', // Honeypot invisible
  });

  const [turnstileToken, setTurnstileToken] = useState<string>('');
  const [status, setStatus] = useState<'idle' | 'loading' | 'success' | 'error'>('idle');
  const [message, setMessage] = useState<string>('');
  const [fieldErrors, setFieldErrors] = useState<Record<string, string[]>>({});
  const [lastMailtoUrl, setLastMailtoUrl] = useState<string>('');
  const [sentDirect, setSentDirect] = useState<{ nombre: string; correo: string } | null>(null);

  const turnstileContainerRef = useRef<HTMLDivElement>(null);
  const widgetIdRef = useRef<string | null>(null);

  const rawSiteKey = process.env.NEXT_PUBLIC_TURNSTILE_SITE_KEY || '';
  const hasTurnstile = Boolean(rawSiteKey && !rawSiteKey.includes('xxxx'));

  // Carga y montaje del widget de Cloudflare Turnstile solo cuando existe clave configurada
  useEffect(() => {
    if (!hasTurnstile) return;
    let script = document.getElementById('cf-turnstile-script') as HTMLScriptElement | null;

    const renderWidget = () => {
      if (
        window.turnstile &&
        turnstileContainerRef.current &&
        !widgetIdRef.current
      ) {
        try {
          const id = window.turnstile.render(turnstileContainerRef.current, {
            sitekey: rawSiteKey,
            theme: 'light',
            callback: (token: string) => {
              setTurnstileToken(token);
              if (fieldErrors.turnstileToken) {
                setFieldErrors((prev) => {
                  const copy = { ...prev };
                  delete copy.turnstileToken;
                  return copy;
                });
              }
            },
            'expired-callback': () => {
              setTurnstileToken('');
            },
            'error-callback': () => {
              setTurnstileToken('');
            },
          });
          widgetIdRef.current = id;
        } catch (e) {
          console.warn('[Turnstile] Error al inicializar widget:', e);
        }
      }
    };

    if (!script) {
      script = document.createElement('script');
      script.id = 'cf-turnstile-script';
      script.src = 'https://challenges.cloudflare.com/turnstile/v0/api.js?render=explicit';
      script.async = true;
      script.defer = true;
      script.addEventListener('load', renderWidget);
      document.body.appendChild(script);
    } else if (window.turnstile) {
      renderWidget();
    } else {
      script.addEventListener('load', renderWidget);
    }

    return () => {
      script?.removeEventListener('load', renderWidget);
      if (widgetIdRef.current && window.turnstile) {
        try {
          window.turnstile.remove(widgetIdRef.current);
        } catch {
          // Limpieza silenciosa
        }
        widgetIdRef.current = null;
      }
    };
  }, [hasTurnstile, rawSiteKey]);

  const handleChange = (
    e: React.ChangeEvent<HTMLInputElement | HTMLTextAreaElement>
  ) => {
    const { name, value } = e.target;
    setFormData((prev) => ({ ...prev, [name]: value }));
    if (fieldErrors[name]) {
      setFieldErrors((prev) => {
        const copy = { ...prev };
        delete copy[name];
        return copy;
      });
    }
  };

  const handleSubmit = async (e: React.FormEvent<HTMLFormElement>) => {
    e.preventDefault();
    setMessage('');
    setFieldErrors({});

    // Validar Turnstile antes de enviar al servidor solo cuando está activo
    const effectiveToken = hasTurnstile ? turnstileToken : 'local-dev-preview';
    if (hasTurnstile && !turnstileToken) {
      setStatus('error');
      setMessage('Por favor, complete la verificación de seguridad de Cloudflare antes de continuar.');
      return;
    }

    setStatus('loading');

    try {
      const response = await fetch('/api/contact', {
        method: 'POST',
        headers: {
          'Content-Type': 'application/json',
        },
        body: JSON.stringify({
          ...formData,
          turnstileToken: effectiveToken,
          ...(isEditorial ? { tipo: 'editorial', linea } : {}),
        }),
      });

      const data = await response.json().catch(() => ({}));

      if (!response.ok || !data.success) {
        setStatus('error');
        setMessage(
          data.message ||
            'No fue posible autorizar la solicitud. Por favor verifique los datos o escriba directamente a contacto@carmenibanez.cl.'
        );
        if (data.errors) {
          setFieldErrors(data.errors);
        }
        // Reiniciar Turnstile para permitir reintentar con un nuevo token
        if (widgetIdRef.current && window.turnstile) {
          window.turnstile.reset(widgetIdRef.current);
          setTurnstileToken('');
        }
        return;
      }

      // Envío directo por el servidor (respuesta automática incluida)
      if (data.sent) {
        setSentDirect({ nombre: formData.nombre.trim().split(/\s+/)[0] || '', correo: formData.correo.trim() });
        setStatus('success');
        return;
      }

      // Respaldo: si el servidor no pudo enviar, se prepara el correo en la app del visitante (mailto)
      const cleanNombre = formData.nombre.trim();
      const cleanCorreo = formData.correo.trim();
      const cleanMensaje = formData.mensaje.trim();

      const mailSubject = `[carmenibanez.cl] ${isEditorial ? 'Historia para la editorial' : 'Contacto'} de ${cleanNombre}`;
      const mailBody = `Nombre: ${cleanNombre}\nCorreo: ${cleanCorreo}\n${isEditorial && linea ? `Línea editorial: ${linea}\n` : ''}\nMensaje:\n${cleanMensaje}\n\n---\nCorrespondencia enviada desde carmenibanez.cl`;

      const mailtoUrl = `mailto:${DEST_EMAIL}?subject=${encodeURIComponent(
        mailSubject
      )}&body=${encodeURIComponent(mailBody)}`;

      setLastMailtoUrl(mailtoUrl);
      setStatus('success');

      // Abrir el cliente de correo del visitante
      window.location.href = mailtoUrl;
    } catch {
      setStatus('error');
      setMessage(
        'Inconveniente temporal de conexión. Por favor intente de nuevo o escriba a contacto@carmenibanez.cl.'
      );
      if (widgetIdRef.current && window.turnstile) {
        window.turnstile.reset(widgetIdRef.current);
        setTurnstileToken('');
      }
    }
  };

  const handleReset = () => {
    setStatus('idle');
    setMessage('');
    setFieldErrors({});
    setSentDirect(null);
    setFormData({
      nombre: '',
      correo: '',
      mensaje: '',
      website_hp: '',
    });
    setTurnstileToken('');
    if (widgetIdRef.current && window.turnstile) {
      window.turnstile.reset(widgetIdRef.current);
    }
  };

  // Pantalla de confirmación: mensaje enviado directamente
  if (status === 'success' && sentDirect) {
    return (
      <div
        className="paper-card"
        style={{
          padding: '44px 34px',
          textAlign: 'center',
          display: 'flex',
          flexDirection: 'column',
          alignItems: 'center',
          gap: '18px',
        }}
        role="alert"
        aria-live="polite"
      >
        <div
          style={{
            width: '56px',
            height: '56px',
            borderRadius: '50%',
            backgroundColor: 'rgba(176, 131, 66, 0.14)',
            border: '1.5px solid #B48644',
            display: 'flex',
            alignItems: 'center',
            justifyContent: 'center',
            color: '#8C6329',
          }}
        >
          <CheckIcon size={28} />
        </div>
        <h3
          className="serif-delicate"
          style={{ fontSize: '1.7rem', fontWeight: 600, color: '#1E1B18', margin: 0 }}
        >
          {sentDirect.nombre ? `¡Gracias, ${sentDirect.nombre}!` : '¡Gracias por escribir!'}
        </h3>
        <p
          className="montserrat-body"
          style={{ fontSize: '1rem', color: '#51483E', maxWidth: '540px', lineHeight: 1.8, margin: 0 }}
        >
          Tu mensaje llegó a Carmen. Te enviamos una confirmación a <strong>{sentDirect.correo}</strong> y te responderá personalmente a la brevedad.
        </p>
        <p
          className="montserrat-body"
          style={{ fontSize: 'var(--fs-body-sm)', color: '#7B7064', maxWidth: '540px', lineHeight: 1.6, margin: 0 }}
        >
          Si no ves la confirmación en unos minutos, revisa tu carpeta de spam o promociones.
        </p>
        <button
          type="button"
          onClick={handleReset}
          className="btn-paper-outline"
          style={{ marginTop: '10px', fontSize: '0.9rem' }}
        >
          <span>Escribir otro mensaje</span>
        </button>
      </div>
    );
  }

  // Pantalla de confirmación tras generar el correo (respaldo mailto)
  if (status === 'success') {
    return (
      <div
        className="paper-card"
        style={{
          padding: '44px 34px',
          textAlign: 'center',
          display: 'flex',
          flexDirection: 'column',
          alignItems: 'center',
          gap: '18px',
        }}
        role="alert"
        aria-live="polite"
      >
        <div
          style={{
            width: '56px',
            height: '56px',
            borderRadius: '50%',
            backgroundColor: 'rgba(176, 131, 66, 0.14)',
            border: '1.5px solid #B48644',
            display: 'flex',
            alignItems: 'center',
            justifyContent: 'center',
            color: '#8C6329',
          }}
        >
          <CheckIcon size={28} />
        </div>

        <h3
          className="serif-delicate"
          style={{
            fontSize: '1.7rem',
            fontWeight: 600,
            color: '#1E1B18',
            margin: 0,
          }}
        >
          Borrador de correo preparado
        </h3>

        <p
          className="montserrat-body"
          style={{
            fontSize: '1rem',
            color: '#51483E',
            maxWidth: '540px',
            lineHeight: 1.8,
            margin: 0,
          }}
        >
          Se ha abierto tu programa de correo electrónico predeterminado con los datos de tu mensaje completados.
        </p>

        <div
          style={{
            padding: '16px 20px',
            borderRadius: '12px',
            backgroundColor: 'rgba(176, 131, 66, 0.1)',
            border: '1px solid rgba(176, 131, 66, 0.32)',
            maxWidth: '540px',
            margin: '4px 0',
          }}
        >
          <p
            className="montserrat-body"
            style={{
              fontSize: 'var(--fs-body-sm)',
              color: '#1E1B18',
              lineHeight: 1.6,
              margin: 0,
            }}
          >
            <strong>Paso final obligatorio:</strong> pulsa <strong>«Enviar»</strong> dentro de tu programa de correo para que el mensaje llegue a <em>contacto@carmenibanez.cl</em>.
          </p>
        </div>

        {lastMailtoUrl && (
          <a
            href={lastMailtoUrl}
            className="montserrat-body"
            style={{
              fontSize: 'var(--fs-body-sm)',
              fontWeight: 600,
              color: '#8C6329',
              textDecoration: 'underline',
              marginTop: '4px',
            }}
          >
            ¿No se abrió tu correo? Haz clic aquí para abrirlo nuevamente
          </a>
        )}

        <button
          type="button"
          onClick={handleReset}
          className="btn-paper-outline"
          style={{ marginTop: '10px', fontSize: '0.9rem' }}
        >
          <span>Preparar otro mensaje</span>
        </button>
      </div>
    );
  }

  const isLoading = status === 'loading';
  const remainingChars = MAX_MESSAGE_LENGTH - formData.mensaje.length;

  return (
    <form
      onSubmit={handleSubmit}
      className="paper-card editorial-form-card"
      noValidate
      aria-busy={isLoading}
      style={{
        display: 'flex',
        flexDirection: 'column',
        gap: '22px',
      }}
    >
      {/* Campo Honeypot Oculto (Antispam) */}
      <div
        style={{
          display: 'none',
          visibility: 'hidden',
          position: 'absolute',
          left: '-9999px',
        }}
        aria-hidden="true"
      >
        <label htmlFor={fid('website_hp')}>No complete este campo</label>
        <input
          type="text"
          id={fid('website_hp')}
          name="website_hp"
          value={formData.website_hp}
          onChange={handleChange}
          tabIndex={-1}
          autoComplete="off"
        />
      </div>

      {/* Alerta de Error Visible */}
      {status === 'error' && message && (
        <div
          role="alert"
          style={{
            padding: '14px 18px',
            borderRadius: '10px',
            backgroundColor: 'rgba(176, 131, 66, 0.14)',
            border: '1px solid rgba(176, 131, 66, 0.45)',
            color: '#4F3512',
            fontSize: 'var(--fs-body-sm)',
            lineHeight: 1.6,
          }}
        >
          <span style={{ fontWeight: 600, color: '#8C6329' }}>Aviso: </span>
          {message}
        </div>
      )}

      {/* Grid de Nombre y Correo */}
      <div className="editorial-form-grid">
        <div>
          <label
            htmlFor={fid('nombre')}
            className="montserrat-body"
            style={{
              fontSize: 'var(--fs-body-sm)',
              fontWeight: 600,
              color: '#1E1B18',
              display: 'block',
              marginBottom: '8px',
            }}
          >
            Nombre completo
          </label>
          <input
            type="text"
            id={fid('nombre')}
            name="nombre"
            required
            disabled={isLoading}
            value={formData.nombre}
            onChange={handleChange}
            placeholder="Tu nombre"
            className="paper-input"
            style={{
              borderColor: fieldErrors.nombre ? '#B48644' : undefined,
              opacity: isLoading ? 0.7 : 1,
            }}
          />
          {fieldErrors.nombre && (
            <span
              style={{
                fontSize: '0.8rem',
                color: '#8C6329',
                marginTop: '4px',
                display: 'block',
              }}
            >
              {fieldErrors.nombre[0]}
            </span>
          )}
        </div>

        <div>
          <label
            htmlFor={fid('correo')}
            className="montserrat-body"
            style={{
              fontSize: 'var(--fs-body-sm)',
              fontWeight: 600,
              color: '#1E1B18',
              display: 'block',
              marginBottom: '8px',
            }}
          >
            Correo electrónico
          </label>
          <input
            type="email"
            id={fid('correo')}
            name="correo"
            required
            disabled={isLoading}
            value={formData.correo}
            onChange={handleChange}
            placeholder="ejemplo@correo.com"
            className="paper-input"
            style={{
              borderColor: fieldErrors.correo ? '#B48644' : undefined,
              opacity: isLoading ? 0.7 : 1,
            }}
          />
          {fieldErrors.correo && (
            <span
              style={{
                fontSize: '0.8rem',
                color: '#8C6329',
                marginTop: '4px',
                display: 'block',
              }}
            >
              {fieldErrors.correo[0]}
            </span>
          )}
        </div>
      </div>

      {isEditorial && (
        <div>
          <label
            htmlFor={fid('linea')}
            className="montserrat-body"
            style={{ fontSize: 'var(--fs-body-sm)', fontWeight: 600, color: '#1E1B18', display: 'block', marginBottom: '8px' }}
          >
            ¿Qué te gustaría publicar?
          </label>
          <select
            id={fid('linea')}
            value={linea}
            onChange={(e) => onLineaChange?.(e.target.value as LineaEditorial | '')}
            disabled={isLoading}
            className="paper-input"
          >
            <option value="">Aún no lo sé</option>
            {LINEAS_EDITORIALES.map((l) => (
              <option key={l} value={l}>
                {l}
              </option>
            ))}
          </select>
        </div>
      )}

      {/* Mensaje con Contador de Caracteres (Hasta 500) */}
      <div>
        <div
          style={{
            display: 'flex',
            justifyContent: 'space-between',
            alignItems: 'center',
            marginBottom: '8px',
          }}
        >
          <label
            htmlFor={fid('mensaje')}
            className="montserrat-body"
            style={{
              fontSize: 'var(--fs-body-sm)',
              fontWeight: 600,
              color: '#1E1B18',
            }}
          >
            {isEditorial ? 'Tu historia' : 'Mensaje'}
          </label>
          <span
            className="montserrat-body"
            style={{
              fontSize: '0.78rem',
              color: remainingChars < 0 ? '#8C6329' : '#7B7064',
            }}
          >
            {formData.mensaje.length} / {MAX_MESSAGE_LENGTH} caracteres
          </span>
        </div>
        <textarea
          id={fid('mensaje')}
          name="mensaje"
          rows={5}
          required
          maxLength={MAX_MESSAGE_LENGTH}
          disabled={isLoading}
          value={formData.mensaje}
          onChange={handleChange}
          placeholder={isEditorial ? '¿De qué trata tu historia? ¿Para quién la quieres escribir?' : 'Escribe tu mensaje aquí (hasta 500 caracteres)...'}
          className="paper-input"
          style={{
            borderColor: fieldErrors.mensaje ? '#B48644' : undefined,
            resize: 'vertical',
            opacity: isLoading ? 0.7 : 1,
          }}
        />
        {fieldErrors.mensaje && (
          <span
            style={{
              fontSize: '0.8rem',
              color: '#8C6329',
              marginTop: '4px',
              display: 'block',
            }}
          >
            {fieldErrors.mensaje[0]}
          </span>
        )}
      </div>

      {/* Widget de Cloudflare Turnstile (solo se renderiza cuando está configurado) */}
      {hasTurnstile && (
        <div style={{ display: 'flex', flexDirection: 'column', alignItems: 'center', gap: '8px' }}>
          <div ref={turnstileContainerRef} />
          {fieldErrors.turnstileToken && (
            <span
              style={{
                fontSize: '0.8rem',
                color: '#8C6329',
                display: 'block',
              }}
            >
              {fieldErrors.turnstileToken[0]}
            </span>
          )}
        </div>
      )}

      {/* Botón de Preparación y Apertura */}
      <button
        type="submit"
        disabled={isLoading}
        className="btn-copper"
        style={{
          padding: '15px',
          fontSize: '0.96rem',
          width: '100%',
          marginTop: '4px',
          cursor: isLoading ? 'not-allowed' : 'pointer',
          opacity: isLoading ? 0.8 : 1,
        }}
      >
        {isLoading ? (
          <>
            <SpinnerIcon size={16} />
            <span>Enviando mensaje...</span>
          </>
        ) : (
          <>
            <span>{isEditorial ? 'Enviar mi historia' : 'Enviar mensaje'}</span>
            <ArrowRightIcon size={16} />
          </>
        )}
      </button>

      <p
        className="montserrat-body"
        style={{
          fontSize: '0.8rem',
          color: '#7B7064',
          textAlign: 'center',
          margin: 0,
          lineHeight: 1.55,
        }}
      >
        Recibirás una confirmación en tu correo. Por seguridad, se permiten hasta 2 mensajes cada 24 horas por visitante.
        {variant === 'editorial' && ' Tu historia es privada: se guarda solo para responderte.'}
      </p>
    </form>
  );
}
