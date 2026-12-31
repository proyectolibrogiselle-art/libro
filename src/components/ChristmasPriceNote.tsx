'use client';

import { formatClp } from '@/lib/shop-config';
import { usePricing } from '@/lib/use-pricing';

interface ChristmasPriceNoteProps {
  /** dark: fondos negros · light: fondos crema */
  tone?: 'dark' | 'light';
  /** compact: una línea; full: con idea de regalo */
  size?: 'compact' | 'full';
  className?: string;
}

function SprigIcon({ color }: { color: string }) {
  return (
    <svg width="22" height="22" viewBox="0 0 24 24" fill="none" aria-hidden="true" focusable="false" style={{ flexShrink: 0 }}>
      <path d="M12 2.2l1.55 3.6 3.9.35-2.95 2.55.9 3.8L12 10.5 8.6 12.5l.9-3.8L6.55 6.15l3.9-.35L12 2.2z" fill={color} />
      <path d="M12 13.5v8M12 16.5c-2-.2-3.4-1.2-4.2-2.6M12 16.5c2-.2 3.4-1.2 4.2-2.6M12 19.5c-1.6-.2-2.7-1-3.4-2M12 19.5c1.6-.2 2.7-1 3.4-2" stroke={color} strokeWidth="1" strokeLinecap="round" />
    </svg>
  );
}

/**
 * Mensaje de precio especial de diciembre. Desaparece solo desde el 1 de enero
 * de 2027 (hora de Chile) porque depende de getPricing().
 */
export default function ChristmasPriceNote({ tone = 'dark', size = 'full', className = '' }: ChristmasPriceNoteProps) {
  const { isChristmas, unitPriceClp, regularPriceClp } = usePricing();
  if (!isChristmas) return null;

  const gold = tone === 'dark' ? '#E2C694' : '#8A6420';
  const text = tone === 'dark' ? '#D5CEC0' : '#3E3830';
  const border = tone === 'dark' ? 'rgba(226, 198, 148, 0.35)' : 'rgba(138, 100, 32, 0.4)';
  const price = formatClp(unitPriceClp).replace(' CLP', '');
  const regular = formatClp(regularPriceClp).replace(' CLP', '');

  return (
    <div
      className={className}
      role="note"
      aria-label={`Precio especial de diciembre: ${price} durante diciembre; desde el 1 de enero ${regular}`}
      style={{
        display: 'flex',
        alignItems: 'flex-start',
        gap: '12px',
        padding: size === 'compact' ? '10px 14px' : '14px 18px',
        borderTop: `1px solid ${border}`,
        borderBottom: `1px solid ${border}`,
        maxWidth: '52ch',
      }}
    >
      <SprigIcon color={gold} />
      <div className="montserrat-body" style={{ fontSize: 'var(--fs-body-sm)', lineHeight: 1.55, color: text }}>
        <span className="folio-kicker" style={{ display: 'block', color: gold, marginBottom: '3px' }}>
          Precio especial de diciembre
        </span>
        <span suppressHydrationWarning>
          <strong style={{ color: gold, fontWeight: 600 }}>{price}</strong> durante diciembre · desde el 1 de enero {regular}.
        </span>
        {size === 'full' && (
          <em className="serif-delicate" style={{ display: 'block', marginTop: '4px', fontSize: '1.02rem', color: text }}>
            Empieza el año con «Giselle».
          </em>
        )}
      </div>
    </div>
  );
}
