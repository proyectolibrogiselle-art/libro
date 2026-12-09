'use client';

import { useEffect, useState } from 'react';
import { getPricing, type Pricing } from '@/lib/shop-config';

/**
 * Precio vigente (hora de Chile). Se recalcula al montar y cada minuto, así
 * el cambio de 19.990 → 22.990 ocurre solo, sin recargar ni depender de caché.
 */
export function usePricing(): Pricing {
  const [pricing, setPricing] = useState<Pricing>(() => getPricing());
  useEffect(() => {
    const tick = () =>
      setPricing((prev) => {
        const next = getPricing();
        return next.phase === prev.phase ? prev : next;
      });
    tick();
    const id = window.setInterval(tick, 60_000);
    return () => window.clearInterval(id);
  }, []);
  return pricing;
}
