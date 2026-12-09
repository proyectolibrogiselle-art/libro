'use client';

import React, { createContext, useCallback, useContext, useEffect, useState } from 'react';
import { SHOP_CATALOG } from '@/lib/shop-config';
import { usePricing } from '@/lib/use-pricing';

const STORAGE_KEY = 'carmenibanez_cart_v1';

interface CartContextValue {
  quantity: number;
  dedicationNote: string;
  isOpen: boolean;
  unitPriceClp: number;
  subtotalClp: number;
  openCart: () => void;
  closeCart: () => void;
  addGiselle: (qty?: number) => void;
  setQuantity: (qty: number) => void;
  setDedicationNote: (note: string) => void;
  clearCart: () => void;
}

const CartContext = createContext<CartContextValue | null>(null);

export function CartProvider({ children }: { children: React.ReactNode }) {
  const product = SHOP_CATALOG.giselle;
  const { unitPriceClp } = usePricing();
  const [quantity, setQuantityState] = useState<number>(0);
  const [dedicationNote, setDedicationState] = useState<string>('');
  const [isOpen, setIsOpen] = useState(false);
  const [hydrated, setHydrated] = useState(false);

  // Cargar estado inicial desde localStorage sin desajustar hidratación SSR
  useEffect(() => {
    try {
      const raw = window.localStorage.getItem(STORAGE_KEY);
      if (raw) {
        const parsed = JSON.parse(raw);
        const qty = Number(parsed?.quantity);
        if (Number.isInteger(qty) && qty >= 0 && qty <= product.maxQuantity) {
          setQuantityState(qty);
        }
        if (typeof parsed?.dedicationNote === 'string') {
          setDedicationState(parsed.dedicationNote.slice(0, 240));
        }
      }
    } catch {
      // Ignorar si localStorage no está disponible
    } finally {
      setHydrated(true);
    }
  }, [product.maxQuantity]);

  useEffect(() => {
    if (!hydrated) return;
    try {
      window.localStorage.setItem(
        STORAGE_KEY,
        JSON.stringify({ quantity, dedicationNote })
      );
    } catch {
      // Ignorar errores de cuota/privacidad
    }
  }, [quantity, dedicationNote, hydrated]);

  const setQuantity = useCallback(
    (qty: number) => {
      const clamped = Math.max(0, Math.min(product.maxQuantity, Math.trunc(qty)));
      setQuantityState(clamped);
    },
    [product.maxQuantity]
  );

  const setDedicationNote = useCallback((note: string) => {
    setDedicationState(note.slice(0, 240));
  }, []);

  const addGiselle = useCallback(
    (qty = 1) => {
      setQuantityState((prev) => {
        const base = prev > 0 ? prev : 0;
        return Math.max(1, Math.min(product.maxQuantity, base + Math.trunc(qty)));
      });
      setIsOpen(true);
    },
    [product.maxQuantity]
  );

  const clearCart = useCallback(() => {
    setQuantityState(0);
    setDedicationState('');
    setIsOpen(false);
  }, []);

  const openCart = useCallback(() => setIsOpen(true), []);
  const closeCart = useCallback(() => setIsOpen(false), []);

  return (
    <CartContext.Provider
      value={{
        quantity,
        dedicationNote,
        isOpen,
        unitPriceClp,
        subtotalClp: quantity * unitPriceClp,
        openCart,
        closeCart,
        addGiselle,
        setQuantity,
        setDedicationNote,
        clearCart,
      }}
    >
      {children}
    </CartContext.Provider>
  );
}

export function useCart(): CartContextValue {
  const ctx = useContext(CartContext);
  if (!ctx) {
    throw new Error('useCart debe usarse dentro de CartProvider');
  }
  return ctx;
}
