'use client';

import React, { useEffect, useRef, useState } from 'react';
import gsap from 'gsap';
import { ScrollTrigger } from 'gsap/ScrollTrigger';
import EditorialReveal from '@/components/EditorialReveal';

gsap.registerPlugin(ScrollTrigger);

/**
 * Efectos del afiche navideño: revelado en cortina (EditorialReveal), paralaje suave del
 * afiche completo respecto del texto y un destello dorado que cruza el marco una sola vez.
 * Todo se desactiva con prefers-reduced-motion.
 */
export default function ChristmasPosterFx({ children }: { children: React.ReactNode }) {
  const wrapRef = useRef<HTMLDivElement>(null);
  const [shine, setShine] = useState(false);

  useEffect(() => {
    const wrap = wrapRef.current;
    if (!wrap) return;
    if (window.matchMedia('(prefers-reduced-motion: reduce)').matches) return;

    const ctx = gsap.context(() => {
      gsap.fromTo(
        wrap,
        { y: 26 },
        {
          y: -26,
          ease: 'none',
          scrollTrigger: { trigger: wrap, start: 'top bottom', end: 'bottom top', scrub: 0.7 },
        }
      );
    }, wrapRef);

    // El destello parte cuando la cortina ya abrió (~0,9 s tras entrar en pantalla).
    let timer: number | undefined;
    const observer = new IntersectionObserver(
      (entries) => {
        if (entries[0]?.isIntersecting) {
          timer = window.setTimeout(() => setShine(true), 900);
          observer.disconnect();
        }
      },
      { threshold: 0.35 }
    );
    observer.observe(wrap);

    return () => {
      ctx.revert();
      observer.disconnect();
      if (timer) window.clearTimeout(timer);
    };
  }, []);

  return (
    <div ref={wrapRef} className="christmas-poster-fx">
      <EditorialReveal variant="curtain" className="christmas-curtain">
        <div className={`christmas-shine${shine ? ' is-shining' : ''}`}>{children}</div>
      </EditorialReveal>
    </div>
  );
}
