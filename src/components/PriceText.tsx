'use client';

import { formatClp } from '@/lib/shop-config';
import { usePricing } from '@/lib/use-pricing';

/** Precio vigente del libro como texto (p. ej. «$19.990 CLP»). */
export default function PriceText() {
  const { unitPriceClp } = usePricing();
  return <span suppressHydrationWarning>{formatClp(unitPriceClp)}</span>;
}
