'use client';

import React, { useEffect, useRef, useState } from 'react';

interface EditorialRevealProps {
  children: React.ReactNode;
  delayMs?: number;
  variant?: 'rise' | 'curtain' | 'rule';
  className?: string;
}

/**
 * Coreografía de entrada cinematográfica al entrar en pantalla:
 * - 'rise': aparición suave vertical tipo libro de arte.
 * - 'curtain': desvelado tipo cortina de cine con zoom lento para fotografías.
 * - 'rule': trazado horizontal de líneas divisorias de 1px.
 */
export default function EditorialReveal({
  children,
  delayMs = 0,
  variant = 'rise',
  className = '',
}: EditorialRevealProps) {
  const ref = useRef<HTMLDivElement>(null);
  const [visible, setVisible] = useState(false);

  useEffect(() => {
    const el = ref.current;
    if (!el) return;

    if (window.matchMedia('(prefers-reduced-motion: reduce)').matches) {
      setVisible(true);
      return;
    }

    const observer = new IntersectionObserver(
      (entries) => {
        if (entries[0]?.isIntersecting) {
          setVisible(true);
          observer.disconnect();
        }
      },
      { threshold: 0.08, rootMargin: '0px 0px -28px 0px' }
    );

    observer.observe(el);
    return () => observer.disconnect();
  }, []);

  if (variant === 'curtain') {
    return (
      <div
        ref={ref}
        className={className}
        style={{
          clipPath: visible ? 'inset(0% 0% 0% 0%)' : 'inset(10% 0% 0% 0%)',
          opacity: visible ? 1 : 0,
          transform: visible ? 'scale(1)' : 'scale(1.035)',
          transition: `clip-path 0.95s cubic-bezier(0.16, 1, 0.3, 1) ${delayMs}ms, opacity 0.85s ease ${delayMs}ms, transform 1.05s cubic-bezier(0.16, 1, 0.3, 1) ${delayMs}ms`,
        }}
      >
        {children}
      </div>
    );
  }

  if (variant === 'rule') {
    return (
      <div
        ref={ref}
        className={className}
        style={{
          transformOrigin: 'left center',
          transform: visible ? 'scaleX(1)' : 'scaleX(0.15)',
          opacity: visible ? 1 : 0,
          transition: `transform 0.9s cubic-bezier(0.16, 1, 0.3, 1) ${delayMs}ms, opacity 0.6s ease ${delayMs}ms`,
        }}
      >
        {children}
      </div>
    );
  }

  return (
    <div
      ref={ref}
      className={className}
      style={{
        opacity: visible ? 1 : 0,
        transform: visible ? 'translateY(0)' : 'translateY(22px)',
        transition: `opacity 0.82s cubic-bezier(0.16, 1, 0.3, 1) ${delayMs}ms, transform 0.82s cubic-bezier(0.16, 1, 0.3, 1) ${delayMs}ms`,
      }}
    >
      {children}
    </div>
  );
}
