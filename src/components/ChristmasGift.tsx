import AddToCartButton from '@/components/AddToCartButton';
import ChristmasPriceNote from '@/components/ChristmasPriceNote';
import ChristmasPosterFx from '@/components/ChristmasPosterFx';
import { getPricing, PRICE_REGULAR_FROM, PRICE_TIMEZONE } from '@/lib/shop-config';

/** Días que quedan de precio navideño (fecha local de Chile). 1 = hoy es el último día. */
function christmasDaysLeft(now: Date = new Date()): number {
  const today = new Intl.DateTimeFormat('en-CA', {
    timeZone: PRICE_TIMEZONE,
  }).format(now);
  const ms = Date.parse(`${PRICE_REGULAR_FROM}T00:00:00Z`) - Date.parse(`${today}T00:00:00Z`);
  return Math.max(1, Math.round(ms / 86400000));
}

/** Ornamento dorado: línea fina con estrella central (retoma el moño del afiche). */
function GoldOrnament() {
  return (
    <svg className="christmas-ornament" width="148" height="14" viewBox="0 0 148 14" aria-hidden="true">
      <line x1="0" y1="7" x2="62" y2="7" stroke="currentColor" strokeWidth="1" />
      <path d="M74 1.5 L75.6 5.4 L79.5 7 L75.6 8.6 L74 12.5 L72.4 8.6 L68.5 7 L72.4 5.4 Z" fill="currentColor" />
      <line x1="86" y1="7" x2="148" y2="7" stroke="currentColor" strokeWidth="1" />
    </svg>
  );
}

/** Sello dorado tipo lacre con texto circular. */
function GoldSeal() {
  return (
    <svg className="christmas-seal" viewBox="0 0 100 100" aria-hidden="true">
      <defs>
        <radialGradient id="sealGold" cx="38%" cy="32%" r="75%">
          <stop offset="0%" stopColor="#F6E3B4" />
          <stop offset="45%" stopColor="#D2AE6A" />
          <stop offset="100%" stopColor="#8A6420" />
        </radialGradient>
        <path id="sealRing" d="M50 50 m-33 0 a33 33 0 1 1 66 0 a33 33 0 1 1 -66 0" />
      </defs>
      <path
        d="M50 3 C58 4 62 9 69 9 C76 10 80 16 85 21 C90 27 92 32 94 40 C96 47 97 52 95 60 C93 68 91 73 85 79 C80 85 75 89 68 92 C61 95 56 97 49 96 C41 95 36 94 29 90 C22 86 18 82 13 75 C8 68 5 63 4 55 C3 47 4 42 7 35 C10 28 14 22 20 17 C26 12 31 7 38 5 C42 4 46 3 50 3 Z"
        fill="url(#sealGold)"
      />
      <circle cx="50" cy="50" r="40" fill="none" stroke="rgba(92,64,18,0.45)" strokeWidth="0.8" />
      <circle cx="50" cy="50" r="25" fill="none" stroke="rgba(92,64,18,0.45)" strokeWidth="0.8" />
      <text fontFamily="Georgia, serif" fontSize="8.2" fill="#5C4012">
        <textPath href="#sealRing" textLength="203" lengthAdjust="spacing">EDICIÓN NAVIDAD · 2026 · CARMEN IBÁÑEZ ·</textPath>
      </text>
      <path d="M50 38 L52.6 46.4 L61 49 L52.6 51.6 L50 60 L47.4 51.6 L39 49 L47.4 46.4 Z" fill="#5C4012" />
    </svg>
  );
}

/** Garantías de compra con íconos de línea dorada. */
function GiftAssurances() {
  const items = [
    { label: 'Edición impresa', d: 'M4 5.5C6.5 4.5 9 4.5 12 6c3-1.5 5.5-1.5 8-.5v13c-2.5-1-5-1-8 .5-3-1.5-5.5-1.5-8-.5v-13ZM12 6v13.5' },
    { label: 'Despacho a todo Chile', d: 'M12 21s-6.5-6-6.5-11a6.5 6.5 0 0 1 13 0C18.5 15 12 21 12 21Zm0-8.5a2.5 2.5 0 1 0 0-5 2.5 2.5 0 0 0 0 5Z' },
    { label: 'Starken o Chilexpress', d: 'M3.5 7.5 12 3l8.5 4.5v9L12 21l-8.5-4.5v-9ZM3.5 7.5 12 12l8.5-4.5M12 12v9' },
  ];
  return (
    <ul className="christmas-assurances">
      {items.map((it) => (
        <li key={it.label}>
          <svg width="20" height="20" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="1.2" strokeLinejoin="round" aria-hidden="true">
            <path d={it.d} />
          </svg>
          <span>{it.label}</span>
        </li>
      ))}
    </ul>
  );
}

/**
 * Bloque navideño «Regala Giselle» (afiche de Navidad de la autora).
 * Solo se muestra mientras rige el precio de Navidad (hasta el 31-12-2026, hora de Chile);
 * la portada revalida cada 60 s, así que desaparece sola el 01-01-2027.
 */
export default function ChristmasGift() {
  if (!getPricing().isChristmas) return null;
  const daysLeft = christmasDaysLeft();
  const countdown = daysLeft === 1 ? 'Precio navideño · hoy es el último día' : `Precio navideño · quedan ${daysLeft} días`;

  return (
    <section
      id="navidad"
      aria-labelledby="navidad-title"
      data-cinema-section="true"
      className="editorial-band-cream christmas-gift-band"
      style={{ padding: '72px 28px', scrollMarginTop: '80px' }}
    >
      <span className="christmas-watermark" aria-hidden="true">
        Navidad
      </span>
      <div style={{ maxWidth: '1220px', margin: '0 auto' }}>
        <div className="folio-header">
          <span className="folio-header-index">Navidad · 2026</span>
          <span className="folio-header-meta">Edición impresa · Despacho a todo Chile</span>
        </div>

        <div className="christmas-gift-grid">
          <div>
            <ChristmasPosterFx>
              <div className="christmas-art">
                <GoldSeal />
                <figure className="christmas-gift-frame">
                  <img
                    src="/images/navidad-giselle-hd.webp"
                    width={1122}
                    height={1402}
                    loading="lazy"
                    decoding="async"
                    alt="Carmen Ibáñez sostiene su novela «Giselle» junto a un regalo navideño. Texto del afiche: «Esta Navidad, regala una historia que deja huella. Giselle, una novela inspirada en hechos reales. Un regalo especial para estas fiestas»."
                  />
                </figure>
              </div>
            </ChristmasPosterFx>
            <p className="christmas-art-caption">Afiche · Navidad 2026</p>
          </div>

          <div className="christmas-copy">
            <GoldOrnament />
            <span
              className="folio-kicker"
              style={{
                color: 'var(--accent-copper-deep)',
                display: 'block',
                marginBottom: '14px',
              }}
            >
              Un regalo especial para estas fiestas
            </span>
            <h2
              id="navidad-title"
              data-type-reveal="true"
              className="serif-delicate"
              style={{
                fontSize: 'clamp(2.2rem, 3.8vw, 3.2rem)',
                fontWeight: 500,
                lineHeight: 1.08,
                color: '#171513',
                marginBottom: '18px',
              }}
            >
              Esta Navidad, regala{' '}
              <em
                style={{
                  fontStyle: 'italic',
                  color: 'var(--accent-copper-deep)',
                }}
              >
                «Giselle»
              </em>
            </h2>
            <p
              className="montserrat-body"
              style={{
                fontSize: 'var(--fs-body)',
                lineHeight: 1.8,
                color: '#4D453D',
                maxWidth: '46ch',
                marginBottom: '26px',
              }}
            >
              Una historia que deja huella, inspirada en hechos reales. Regala «Giselle» a quien quieras sorprender estas fiestas y recíbela en casa, en
              cualquier punto de Chile.
            </p>
            <figure className="christmas-quote">
              <blockquote>«Escribo sobre vidas reales.»</blockquote>
              <figcaption className="christmas-signature">Carmen Ibáñez</figcaption>
            </figure>
            <ChristmasPriceNote tone="light" size="full" className="christmas-note-spaced christmas-note-foil" />
            <AddToCartButton variant="copper" prefix="Regalar «Giselle»" />
            <p className="christmas-countdown">{countdown}</p>
            <GiftAssurances />
          </div>
        </div>
      </div>
    </section>
  );
}
