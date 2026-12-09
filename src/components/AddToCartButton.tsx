'use client';

import React from 'react';
import { useCart } from '@/components/CartProvider';
import { ShoppingBagIcon } from '@/components/Icons';
import { formatClp } from '@/lib/shop-config';
import { usePricing } from '@/lib/use-pricing';

interface AddToCartButtonProps {
  variant?: 'copper' | 'ivory' | 'nav';
  /** Texto antes del precio; el precio vigente se agrega solo. */
  prefix?: string;
  className?: string;
  style?: React.CSSProperties;
}

export default function AddToCartButton({
  variant = 'copper',
  prefix = 'Comprar ejemplar',
  className = '',
  style,
}: AddToCartButtonProps) {
  const { addGiselle } = useCart();
  const { unitPriceClp } = usePricing();

  const variantClass =
    variant === 'ivory'
      ? 'btn-ivory'
      : variant === 'nav'
        ? 'btn-ivory giselle-nav-buy'
        : 'btn-copper';

  return (
    <button
      type="button"
      onClick={() => addGiselle(1)}
      className={`${variantClass} ${className}`.trim()}
      style={{
        cursor: 'pointer',
        ...(variant === 'nav' ? { padding: '9px 18px', fontSize: '0.78rem' } : {}),
        ...style,
      }}
      data-magnetic={variant === 'nav' ? undefined : 'true'}
      data-cursor={variant === 'nav' ? undefined : 'COMPRAR'}
    >
      {variant !== 'nav' && <ShoppingBagIcon size={16} />}
      <span suppressHydrationWarning>{`${prefix} · ${formatClp(unitPriceClp)}`}</span>
    </button>
  );
}
