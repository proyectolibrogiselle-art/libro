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
                <figure className="christmas-gift-frame">
                  <img
                    src="/images/navidad-giselle.webp"
                    srcSet="/images/navidad-giselle-sm.webp 561w, /images/navidad-giselle.webp 1122w"
                    sizes="(max-width: 900px) 88vw, 440px"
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
            <ChristmasPriceNote tone="light" size="full" className="christmas-note-spaced" />
            <AddToCartButton variant="copper" prefix="Regalar «Giselle»" />
            <p className="christmas-countdown">{countdown}</p>
          </div>
        </div>
      </div>
    </section>
  );
}
