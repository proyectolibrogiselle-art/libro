'use client';

import React, { useEffect, useRef, useState } from 'react';
import Link from 'next/link';
import { useRouter } from 'next/navigation';
import { useCart } from '@/components/CartProvider';
import {
  CHILE_REGIONS,
  formatClp,
  GETNET_MERCHANT_CODE,
  MERCHANT_LEGAL_NAME,
  SHIPPING_COURIERS,
  PICKUP_LOCATION,
  courierName,
  type ShippingCourierId,
  SHOP_CATALOG,
} from '@/lib/shop-config';
import { isValidChileanRut } from '@/schemas/order.schema';
import ChristmasPriceNote from '@/components/ChristmasPriceNote';
import { ArrowLeftIcon, ArrowRightIcon, ShieldCheckIcon } from '@/components/Icons';

interface CheckoutClientProps {
  gatewayPending?: boolean;
}

export default function CheckoutClient({ gatewayPending = false }: CheckoutClientProps) {
  const router = useRouter();
  const {
    quantity,
    dedicationNote,
    unitPriceClp,
    setQuantity,
    setDedicationNote,
    clearCart,
  } = useCart();

  const product = SHOP_CATALOG.giselle;
  const effectiveQty = quantity > 0 ? quantity : 1;
  const subtotalClp = effectiveQty * unitPriceClp;

  // Si entran directo a /checkout con el carrito en 0, inicializar en 1 ejemplar
  useEffect(() => {
    if (quantity === 0) {
      setQuantity(1);
    }
  }, [quantity, setQuantity]);

  const [buyerName, setBuyerName] = useState('');
  const [buyerSurname, setBuyerSurname] = useState('');
  const [buyerRut, setBuyerRut] = useState('');
  const [buyerEmail, setBuyerEmail] = useState('');
  const [buyerPhone, setBuyerPhone] = useState('');
  const [shippingCourier, setShippingCourier] = useState<ShippingCourierId>('starken');
  const isPickup = shippingCourier === 'retiro';
  const [shippingRegion, setShippingRegion] = useState<string>('Región Metropolitana de Santiago');
  const [shippingCommune, setShippingCommune] = useState('');
  const [shippingAddress, setShippingAddress] = useState('');
  const [shippingApartment, setShippingApartment] = useState('');
  const [shippingNotes, setShippingNotes] = useState('');
  const [acceptedTerms, setAcceptedTerms] = useState(false);
  const [websiteHp, setWebsiteHp] = useState('');
  const [turnstileToken, setTurnstileToken] = useState('');

  const turnstileContainerRef = useRef<HTMLDivElement>(null);
  const widgetIdRef = useRef<string | null>(null);

  const rawSiteKey = process.env.NEXT_PUBLIC_TURNSTILE_SITE_KEY || '';
  const hasTurnstile = Boolean(rawSiteKey && !rawSiteKey.includes('xxxxxxxx'));

  useEffect(() => {
    if (!hasTurnstile) return;

    const renderWidget = () => {
      if (turnstileContainerRef.current && window.turnstile && !widgetIdRef.current) {
        try {
          const id = window.turnstile.render(turnstileContainerRef.current, {
            sitekey: rawSiteKey,
            theme: 'dark',
            callback: (token: string) => setTurnstileToken(token),
            'expired-callback': () => setTurnstileToken(''),
            'error-callback': () => setTurnstileToken(''),
          });
          widgetIdRef.current = id;
        } catch (err) {
          console.warn('[CheckoutTurnstile] Error inicializando widget:', err);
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
      script.onload = renderWidget;
      document.body.appendChild(script);
    } else if (window.turnstile) {
      renderWidget();
    }

    return () => {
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

  const [submitting, setSubmitting] = useState(false);
  const [errorMessage, setErrorMessage] = useState<string | null>(null);

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    setErrorMessage(null);

    if (!isValidChileanRut(buyerRut)) {
      setErrorMessage('Por favor ingresa un RUT chileno válido (ej: 12.345.678-9).');
      return;
    }

    if (!acceptedTerms) {
      setErrorMessage('Debes aceptar los Términos y Condiciones de despacho para continuar.');
      return;
    }

    const effectiveTurnstileToken = hasTurnstile ? turnstileToken : 'local-dev-preview';
    if (hasTurnstile && !turnstileToken) {
      setErrorMessage('Por favor completa la verificación de seguridad anti-bots antes de pagar.');
      return;
    }

    setSubmitting(true);
    try {
      const res = await fetch('/api/checkout/create', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({
          bookSlug: 'giselle',
          quantity: effectiveQty,
          buyerName: buyerName.trim(),
          buyerSurname: buyerSurname.trim(),
          buyerRut: buyerRut.trim(),
          buyerEmail: buyerEmail.trim(),
          buyerPhone: buyerPhone.trim(),
          shippingCourier,
          shippingRegion,
          shippingCommune: shippingCommune.trim(),
          shippingAddress: shippingAddress.trim(),
          shippingApartment: shippingApartment.trim() || null,
          shippingNotes: shippingNotes.trim() || null,
          dedicationNote: dedicationNote.trim() || null,
          acceptedTerms: true,
          turnstileToken: effectiveTurnstileToken,
          website_hp: websiteHp,
        }),
      });

      const data = await res.json().catch(() => ({}));
      if (!res.ok || !data?.success) {
        if (hasTurnstile && widgetIdRef.current && window.turnstile) {
          window.turnstile.reset(widgetIdRef.current);
          setTurnstileToken('');
        }
        setErrorMessage(data?.error || 'No se pudo procesar tu solicitud. Revisa los datos.');
        return;
      }

      if (data.mode === 'getnet' && data.processUrl) {
        let safeOrigin = false;
        try {
          const parsedUrl = new URL(data.processUrl);
          safeOrigin =
            parsedUrl.protocol === 'https:' &&
            (parsedUrl.origin === 'https://checkout.getnet.cl' ||
              parsedUrl.origin === 'https://checkout.test.getnet.cl');
        } catch {
          safeOrigin = false;
        }
        if (!safeOrigin) {
          setErrorMessage('La URL de redirección recibida no corresponde a Getnet oficial.');
          return;
        }
        // Conservar carrito hasta confirmar pago aprobado en /checkout/retorno
        window.location.href = data.processUrl;
        return;
      }
      if (data.returnUrl) {
        clearCart();
        router.push(data.returnUrl);
      }
    } catch {
      setErrorMessage('Error de conexión al iniciar el pago. Intenta nuevamente.');
    } finally {
      setSubmitting(false);
    }
  };

  const fieldStyle: React.CSSProperties = {
    width: '100%',
    padding: '11px 13px',
    borderRadius: '2px',
    border: '1px solid #D7CFC2',
    backgroundColor: '#FFFFFF',
    color: '#171513',
    fontSize: '0.92rem',
    outline: 'none',
  };

  const fieldLabelStyle: React.CSSProperties = {
    display: 'block',
    fontSize: '0.72rem',
    fontWeight: 600,
    letterSpacing: '0.09em',
    textTransform: 'uppercase',
    color: '#5C5348',
    marginBottom: '6px',
  };

  return (
    <div style={{ minHeight: '100vh', backgroundColor: '#F6F1E8', color: '#171513' }}>
      {/* Barra superior limpia */}
      <header
        style={{
          backgroundColor: '#101013',
          color: '#F7F3EA',
          borderBottom: '1px solid rgba(226, 198, 148, 0.2)',
          padding: '16px 24px',
        }}
      >
        <div
          style={{
            maxWidth: '1160px',
            margin: '0 auto',
            display: 'flex',
            alignItems: 'center',
            justifyContent: 'space-between',
            gap: '16px',
          }}
        >
          <Link
            href="/"
            className="montserrat-body"
            style={{
              display: 'inline-flex',
              alignItems: 'center',
              gap: '8px',
              color: '#E2C694',
              fontSize: '0.86rem',
              textDecoration: 'none',
            }}
          >
            <ArrowLeftIcon size={15} />
            <span>Volver a carmenibanez.cl</span>
          </Link>
          <span className="serif-delicate" style={{ fontSize: '1.25rem', fontStyle: 'italic', color: '#F7F3EA' }}>
            Carmen Ibáñez · Tienda Oficial
          </span>
        </div>
      </header>

      <main style={{ maxWidth: '1160px', margin: '0 auto', padding: '42px 24px 72px' }}>
        {gatewayPending && (
          <div
            role="status"
            style={{
              marginBottom: '26px',
              padding: '14px 18px',
              borderRadius: '4px',
              border: '1px solid #C99D5B',
              backgroundColor: '#FFF8EC',
              color: '#3A2B14',
            }}
          >
            <p
              className="montserrat-body"
              style={{
                fontSize: '0.82rem',
                fontWeight: 700,
                letterSpacing: '0.06em',
                textTransform: 'uppercase',
                margin: '0 0 4px',
                color: '#7A5218',
              }}
            >
              Pagos en línea en validación bancaria
            </p>
            <p className="montserrat-body" style={{ fontSize: '0.88rem', lineHeight: 1.55, margin: 0 }}>
              La pasarela Getnet Chile (Banco Santander) está en validación final tras el lanzamiento de «Giselle». Puedes revisar aquí el valor y la modalidad de despacho por pagar; mientras tanto, si quieres asegurar tu ejemplar escríbenos a{' '}
              <a
                href="mailto:contacto@carmenibanez.cl"
                style={{ color: '#7A5218', fontWeight: 600, textDecoration: 'underline' }}
              >
                contacto@carmenibanez.cl
              </a>
              .
            </p>
          </div>
        )}

        <div style={{ marginBottom: '28px' }}>
          <span className="folio-kicker" style={{ color: 'var(--accent-copper-deep)' }}>
            Despacho a todo Chile · Pago seguro
          </span>
          <h1
            className="serif-delicate"
            style={{ fontSize: 'clamp(2.1rem, 4vw, 3rem)', fontWeight: 500, margin: '6px 0 6px', color: '#171513' }}
          >
            Finalizar compra de <em style={{ fontStyle: 'italic', color: 'var(--accent-copper-deep)' }}>Giselle</em>
          </h1>
          <p className="montserrat-body" style={{ fontSize: '0.94rem', color: '#5C5348', margin: 0 }}>
            Completa tus datos de entrega. Puedes recibirlo por courier en modalidad <strong>por pagar</strong> (pagado al recibir) o <strong>retirarlo sin costo</strong> en Las Condes.
          </p>
        </div>

        <form onSubmit={handleSubmit} className="checkout-grid">
          {/* Columna izquierda: Datos comprador y despacho */}
          <div style={{ display: 'flex', flexDirection: 'column', gap: '24px' }}>
            {/* 1. Datos personales */}
            <section
              style={{
                backgroundColor: '#FBF8F3',
                border: '1px solid #E2D9CA',
                borderRadius: '4px',
                padding: '26px',
              }}
            >
              <h2 className="serif-delicate" style={{ fontSize: '1.5rem', margin: '0 0 18px', color: '#171513' }}>
                1. Datos del comprador
              </h2>

              <div className="checkout-two-col">
                <div>
                  <label htmlFor="buyerName" style={fieldLabelStyle}>Nombre *</label>
                  <input
                    id="buyerName"
                    type="text"
                    required
                    maxLength={80}
                    value={buyerName}
                    onChange={(e) => setBuyerName(e.target.value)}
                    placeholder="Ej: Camila"
                    style={fieldStyle}
                  />
                </div>
                <div>
                  <label htmlFor="buyerSurname" style={fieldLabelStyle}>Apellido *</label>
                  <input
                    id="buyerSurname"
                    type="text"
                    required
                    maxLength={80}
                    value={buyerSurname}
                    onChange={(e) => setBuyerSurname(e.target.value)}
                    placeholder="Ej: Rojas"
                    style={fieldStyle}
                  />
                </div>
              </div>

              <div className="checkout-two-col" style={{ marginTop: '14px' }}>
                <div>
                  <label htmlFor="buyerRut" style={fieldLabelStyle}>RUT *</label>
                  <input
                    id="buyerRut"
                    type="text"
                    required
                    maxLength={14}
                    value={buyerRut}
                    onChange={(e) => setBuyerRut(e.target.value)}
                    placeholder="12.345.678-9"
                    style={fieldStyle}
                  />
                </div>
                <div>
                  <label htmlFor="buyerPhone" style={fieldLabelStyle}>Teléfono celular *</label>
                  <input
                    id="buyerPhone"
                    type="tel"
                    required
                    maxLength={20}
                    value={buyerPhone}
                    onChange={(e) => setBuyerPhone(e.target.value)}
                    placeholder="+56 9 1234 5678"
                    style={fieldStyle}
                  />
                </div>
              </div>

              <div style={{ marginTop: '14px' }}>
                <label htmlFor="buyerEmail" style={fieldLabelStyle}>Correo electrónico (para comprobante y seguimiento) *</label>
                <input
                  id="buyerEmail"
                  type="email"
                  required
                  maxLength={160}
                  value={buyerEmail}
                  onChange={(e) => setBuyerEmail(e.target.value)}
                  placeholder="tu@correo.cl"
                  style={fieldStyle}
                />
              </div>
            </section>

            {/* 2. Despacho */}
            <section
              style={{
                backgroundColor: '#FBF8F3',
                border: '1px solid #E2D9CA',
                borderRadius: '4px',
                padding: '26px',
              }}
            >
              <h2 className="serif-delicate" style={{ fontSize: '1.5rem', margin: '0 0 8px', color: '#171513' }}>
                2. Forma de entrega
              </h2>
              <p className="montserrat-body" style={{ fontSize: '0.84rem', color: '#6A5F52', margin: '0 0 18px' }}>
                Con Starken o Chilexpress, el valor del traslado lo pagas directamente al courier cuando recibes tu libro. El retiro en oficina no tiene costo.
              </p>

              <div style={{ display: 'grid', gridTemplateColumns: 'repeat(auto-fit, minmax(220px, 1fr))', gap: '12px', marginBottom: '18px' }}>
                {SHIPPING_COURIERS.map((c) => {
                  const selected = shippingCourier === c.id;
                  return (
                    <label
                      key={c.id}
                      style={{
                        display: 'block',
                        padding: '14px',
                        borderRadius: '4px',
                        border: selected ? '2px solid #8C652E' : '1px solid #D7CFC2',
                        backgroundColor: selected ? '#FBF3E4' : '#FFFFFF',
                        cursor: 'pointer',
                      }}
                    >
                      <div style={{ display: 'flex', alignItems: 'center', gap: '8px', marginBottom: '4px' }}>
                        <input
                          type="radio"
                          name="shippingCourier"
                          value={c.id}
                          checked={selected}
                          onChange={() => setShippingCourier(c.id)}
                        />
                        <strong className="montserrat-body" style={{ fontSize: '0.94rem', color: '#171513' }}>
                          {c.name}
                        </strong>
                      </div>
                      <span className="montserrat-body" style={{ display: 'block', fontSize: '0.75rem', fontWeight: 600, color: 'var(--accent-copper-deep)', marginBottom: '4px' }}>
                        {c.badge}
                      </span>
                      <span className="montserrat-body" style={{ display: 'block', fontSize: '0.78rem', color: '#5C5348', lineHeight: 1.45 }}>
                        {c.detail}
                      </span>
                    </label>
                  );
                })}
              </div>

              {isPickup ? (
                <div
                  className="montserrat-body"
                  style={{ padding: '16px 18px', backgroundColor: '#FBF3E4', border: '1px solid #E2C694', borderRadius: '4px', fontSize: '0.88rem', color: '#3E3428', lineHeight: 1.6 }}
                >
                  <strong>Retiro sin costo en:</strong> {PICKUP_LOCATION.label}.
                  <br />
                  Después de tu compra te escribiremos para coordinar el día y la hora del retiro.
                </div>
              ) : (
              <>
              <div className="checkout-two-col">
                <div>
                  <label htmlFor="shippingRegion" style={fieldLabelStyle}>Región *</label>
                  <select
                    id="shippingRegion"
                    value={shippingRegion}
                    onChange={(e) => setShippingRegion(e.target.value)}
                    style={fieldStyle}
                  >
                    {CHILE_REGIONS.map((r) => (
                      <option key={r} value={r}>{r}</option>
                    ))}
                  </select>
                </div>
                <div>
                  <label htmlFor="shippingCommune" style={fieldLabelStyle}>Comuna *</label>
                  <input
                    id="shippingCommune"
                    type="text"
                    required
                    maxLength={80}
                    value={shippingCommune}
                    onChange={(e) => setShippingCommune(e.target.value)}
                    placeholder="Ej: Providencia / Viña del Mar"
                    style={fieldStyle}
                  />
                </div>
              </div>

              <div className="checkout-two-col" style={{ marginTop: '14px' }}>
                <div>
                  <label htmlFor="shippingAddress" style={fieldLabelStyle}>Calle y número (o sucursal para retiro) *</label>
                  <input
                    id="shippingAddress"
                    type="text"
                    required
                    maxLength={160}
                    value={shippingAddress}
                    onChange={(e) => setShippingAddress(e.target.value)}
                    placeholder="Ej: Av. Providencia 1234"
                    style={fieldStyle}
                  />
                </div>
                <div>
                  <label htmlFor="shippingApartment" style={fieldLabelStyle}>Depto / Casa / Oficina (opcional)</label>
                  <input
                    id="shippingApartment"
                    type="text"
                    maxLength={60}
                    value={shippingApartment}
                    onChange={(e) => setShippingApartment(e.target.value)}
                    placeholder="Ej: Depto 402"
                    style={fieldStyle}
                  />
                </div>
              </div>

              <div style={{ marginTop: '14px' }}>
                <label htmlFor="shippingNotes" style={fieldLabelStyle}>Indicaciones de entrega (opcional)</label>
                <input
                  id="shippingNotes"
                  type="text"
                  maxLength={240}
                  value={shippingNotes}
                  onChange={(e) => setShippingNotes(e.target.value)}
                  placeholder="Ej: Dejar en conserjería / retiro en sucursal Starken centro"
                  style={fieldStyle}
                />
              </div>
              </>
              )}

              <div style={{ marginTop: '14px' }}>
                <label htmlFor="dedicationNote" style={fieldLabelStyle}>Dedicatoria en el ejemplar (opcional)</label>
                <textarea
                  id="dedicationNote"
                  rows={2}
                  maxLength={240}
                  value={dedicationNote}
                  onChange={(e) => setDedicationNote(e.target.value)}
                  placeholder="Ej: Para Francisca, con afecto..."
                  style={{ ...fieldStyle, resize: 'vertical' }}
                />
              </div>
            </section>
          </div>

          {/* Columna derecha: Resumen de pedido y botón Getnet */}
          <aside
            style={{
              backgroundColor: '#101013',
              color: '#F7F3EA',
              borderRadius: '4px',
              padding: '26px',
              border: '1px solid rgba(226, 198, 148, 0.25)',
              position: 'sticky',
              top: '24px',
            }}
          >
            <h2 className="serif-delicate" style={{ fontSize: '1.55rem', margin: '0 0 18px', color: '#E2C694' }}>
              Resumen de compra
            </h2>

            <div
              style={{
                display: 'grid',
                gridTemplateColumns: '68px 1fr',
                gap: '14px',
                paddingBottom: '18px',
                borderBottom: '1px solid rgba(226, 198, 148, 0.16)',
              }}
            >
              <img
                src={product.coverUrl}
                alt="Portada Giselle"
                style={{ width: '68px', height: '100px', objectFit: 'cover', borderRadius: '2px' }}
              />
              <div>
                <h3 className="serif-delicate" style={{ fontSize: '1.4rem', fontStyle: 'italic', margin: '0 0 4px' }}>
                  {product.title}
                </h3>
                <p className="montserrat-body" style={{ fontSize: '0.78rem', color: '#B8B0A2', margin: '0 0 10px' }}>
                  {product.edition} · {formatClp(unitPriceClp)} c/u
                </p>

                <div style={{ display: 'inline-flex', alignItems: 'center', border: '1px solid rgba(226, 198, 148, 0.3)', borderRadius: '2px' }}>
                  <button
                    type="button"
                    aria-label="Disminuir cantidad"
                    onClick={() => setQuantity(Math.max(1, effectiveQty - 1))}
                    style={{ width: '28px', height: '28px', background: 'transparent', border: 'none', color: '#F7F3EA', cursor: 'pointer' }}
                  >
                    −
                  </button>
                  <span className="montserrat-body" style={{ minWidth: '28px', textAlign: 'center', fontSize: '0.86rem', fontWeight: 600 }}>
                    {effectiveQty}
                  </span>
                  <button
                    type="button"
                    aria-label="Aumentar cantidad"
                    onClick={() => setQuantity(Math.min(product.maxQuantity, effectiveQty + 1))}
                    style={{ width: '28px', height: '28px', background: 'transparent', border: 'none', color: '#F7F3EA', cursor: 'pointer' }}
                  >
                    +
                  </button>
                </div>
              </div>
            </div>

            <ChristmasPriceNote tone="dark" size="compact" className="christmas-note-cart" />

            <div style={{ padding: '18px 0', borderBottom: '1px solid rgba(226, 198, 148, 0.16)', display: 'flex', flexDirection: 'column', gap: '10px' }}>
              <div style={{ display: 'flex', justifyContent: 'space-between', fontSize: '0.88rem', color: '#D5CEC0' }}>
                <span>Subtotal ({effectiveQty} {effectiveQty === 1 ? 'ejemplar' : 'ejemplares'})</span>
                <span>{formatClp(subtotalClp)}</span>
              </div>
              <div style={{ display: 'flex', justifyContent: 'space-between', fontSize: '0.84rem', color: '#B8B0A2' }}>
                <span>{isPickup ? 'Retiro en oficina (Las Condes)' : `Despacho (${courierName(shippingCourier)})`}</span>
                <span style={{ color: '#E2C694' }}>{isPickup ? 'Sin costo' : 'Por pagar al recibir'}</span>
              </div>
            </div>

            <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'baseline', padding: '18px 0' }}>
              <span className="montserrat-body" style={{ fontSize: '0.95rem', fontWeight: 600 }}>
                Total a pagar hoy
              </span>
              <strong className="serif-delicate" style={{ fontSize: '1.8rem', color: '#E2C694', fontWeight: 500 }}>
                {formatClp(subtotalClp)}
              </strong>
            </div>

            <label
              style={{
                display: 'flex',
                alignItems: 'flex-start',
                gap: '10px',
                fontSize: '0.8rem',
                color: '#C8C0B2',
                lineHeight: 1.5,
                marginBottom: '18px',
                cursor: 'pointer',
              }}
            >
              <input
                type="checkbox"
                checked={acceptedTerms}
                onChange={(e) => setAcceptedTerms(e.target.checked)}
                style={{ marginTop: '3px' }}
              />
              <span>
                Acepto los{' '}
                <Link
                  href="/terminos"
                  target="_blank"
                  rel="noopener noreferrer"
                  style={{ color: '#E2C694', textDecoration: 'underline' }}
                >
                  Términos, Privacidad y Política de Despacho por pagar
                </Link>
                .
              </span>
            </label>

            {hasTurnstile && (
              <div style={{ marginBottom: '16px' }}>
                <div ref={turnstileContainerRef} />
              </div>
            )}

            {/* Honeypot invisible anti-bots */}
            <div style={{ position: 'absolute', left: '-9999px', width: '1px', height: '1px', overflow: 'hidden' }} aria-hidden="true">
              <label htmlFor="checkout-website-hp">Sitio web</label>
              <input
                id="checkout-website-hp"
                type="text"
                tabIndex={-1}
                autoComplete="off"
                value={websiteHp}
                onChange={(e) => setWebsiteHp(e.target.value)}
              />
            </div>

            {errorMessage && (
              <div
                role="alert"
                style={{
                  padding: '12px 14px',
                  marginBottom: '16px',
                  backgroundColor: 'rgba(239, 68, 68, 0.16)',
                  border: '1px solid rgba(239, 68, 68, 0.5)',
                  borderRadius: '2px',
                  color: '#FCA5A5',
                  fontSize: '0.84rem',
                }}
              >
                {errorMessage}
              </div>
            )}

            <button
              type="submit"
              disabled={submitting}
              className="btn-ivory"
              style={{
                width: '100%',
                justifyContent: 'center',
                cursor: submitting ? 'wait' : 'pointer',
                opacity: submitting ? 0.75 : 1,
              }}
            >
              <span>{submitting ? 'Conectando con Getnet...' : `Pagar ${formatClp(subtotalClp)}`}</span>
              <ArrowRightIcon size={15} />
            </button>

            <div
              style={{
                marginTop: '18px',
                paddingTop: '14px',
                borderTop: '1px solid rgba(226, 198, 148, 0.12)',
                display: 'flex',
                alignItems: 'flex-start',
                gap: '10px',
                fontSize: '0.75rem',
                color: '#9E9482',
                lineHeight: 1.5,
              }}
            >
              <ShieldCheckIcon size={18} style={{ color: '#E2C694', flexShrink: 0, marginTop: '2px' }} />
              <span>
                Pago procesado por <strong>Getnet · Banco Santander</strong> para <strong>{MERCHANT_LEGAL_NAME}</strong> (Comercio {GETNET_MERCHANT_CODE}). Nunca almacenamos los datos de tu tarjeta.
              </span>
            </div>
          </aside>
        </form>
      </main>
    </div>
  );
}
