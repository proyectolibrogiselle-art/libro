import AddToCartButton from '@/components/AddToCartButton';
import ChristmasPriceNote from '@/components/ChristmasPriceNote';
import ChristmasPosterFx from '@/components/ChristmasPosterFx';
import { getPricing } from '@/lib/shop-config';

/**
 * Bloque navideño «Regala Giselle» (afiche de Navidad de la autora).
 * Solo se muestra mientras rige el precio de Navidad (hasta el 31-12-2026, hora de Chile);
 * la portada revalida cada 60 s, así que desaparece sola el 01-01-2027.
 */
export default function ChristmasGift() {
  if (!getPricing().isChristmas) return null;

  return (
    <section
      id="navidad"
      aria-labelledby="navidad-title"
      data-cinema-section="true"
      className="editorial-band-cream christmas-gift-band"
      style={{ padding: '72px 28px', scrollMarginTop: '80px' }}
    >
      <div style={{ maxWidth: '1220px', margin: '0 auto' }}>
        <div className="folio-header">
          <span className="folio-header-index">Navidad · 2026</span>
          <span className="folio-header-meta">Edición impresa · Despacho a todo Chile</span>
        </div>

        <div className="christmas-gift-grid">
          <ChristmasPosterFx>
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
          </ChristmasPosterFx>

          <div>
            <span className="folio-kicker" style={{ color: 'var(--accent-copper-deep)', display: 'block', marginBottom: '14px' }}>
              Un regalo especial para estas fiestas
            </span>
            <h2
              id="navidad-title"
              data-type-reveal="true"
              className="serif-delicate"
              style={{ fontSize: 'clamp(2.2rem, 3.8vw, 3.2rem)', fontWeight: 500, lineHeight: 1.08, color: '#171513', marginBottom: '18px' }}
            >
              Esta Navidad, regala{' '}
              <em style={{ fontStyle: 'italic', color: 'var(--accent-copper-deep)' }}>«Giselle»</em>
            </h2>
            <p
              className="montserrat-body"
              style={{ fontSize: 'var(--fs-body)', lineHeight: 1.8, color: '#4D453D', maxWidth: '46ch', marginBottom: '26px' }}
            >
              Una historia que deja huella, inspirada en hechos reales. Regala «Giselle» a quien quieras sorprender estas fiestas y recíbela en casa, en cualquier punto de Chile.
            </p>
            <ChristmasPriceNote tone="light" size="full" className="christmas-note-spaced" />
            <AddToCartButton variant="copper" prefix="Regalar «Giselle»" />
          </div>
        </div>
      </div>
    </section>
  );
}
