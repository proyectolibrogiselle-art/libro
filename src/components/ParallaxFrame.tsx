'use client';

import React, { useEffect, useRef } from 'react';
import gsap from 'gsap';
import { ScrollTrigger } from 'gsap/ScrollTrigger';

gsap.registerPlugin(ScrollTrigger);

interface ParallaxFrameProps {
  children: React.ReactNode;
  speed?: number;
  className?: string;
}

/**
 * Envuelve fotografías editoriales para aplicar parallax real con GSAP ScrollTrigger.
 */
export default function ParallaxFrame({
  children,
  speed = 6,
  className = '',
}: ParallaxFrameProps) {
  const wrapRef = useRef<HTMLDivElement>(null);
  const innerRef = useRef<HTMLDivElement>(null);

  useEffect(() => {
    const wrap = wrapRef.current;
    const inner = innerRef.current;
    if (!wrap || !inner) return;
    if (window.matchMedia('(prefers-reduced-motion: reduce)').matches) return;

    const ctx = gsap.context(() => {
      gsap.fromTo(
        inner,
        { yPercent: -speed },
        {
          yPercent: speed,
          ease: 'none',
          scrollTrigger: {
            trigger: wrap,
            start: 'top bottom',
            end: 'bottom top',
            scrub: 0.7,
          },
        }
      );
    }, wrapRef);

    return () => ctx.revert();
  }, [speed]);

  return (
    <div ref={wrapRef} className={className} style={{ overflow: 'hidden' }}>
      <div ref={innerRef} style={{ height: '108%', width: '100%', marginTop: '-4%' }}>
        {children}
      </div>
    </div>
  );
}
