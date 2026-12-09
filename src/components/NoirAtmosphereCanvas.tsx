'use client';

import React, { useEffect, useRef } from 'react';

interface NoirAtmosphereCanvasProps {
  intensity?: 'subtle' | 'cinema';
}

interface Particle {
  x: number;
  y: number;
  vx: number;
  vy: number;
  r: number;
  alpha: number;
  phase: number;
}

/**
 * Lienzo Canvas interactivo de partículas doradas en suspensión y luz nocturna líquida.
 * Se pausa fuera de viewport o cuando el usuario prefiere movimiento reducido.
 */
export default function NoirAtmosphereCanvas({ intensity = 'cinema' }: NoirAtmosphereCanvasProps) {
  const canvasRef = useRef<HTMLCanvasElement>(null);

  useEffect(() => {
    const canvas = canvasRef.current;
    if (!canvas) return;
    if (window.matchMedia('(prefers-reduced-motion: reduce)').matches) return;

    const ctx = canvas.getContext('2d');
    if (!ctx) return;

    let width = 0;
    let height = 0;
    let rafId = 0;
    let inView = true;
    const pointer = { x: 0.5, y: 0.45, tx: 0.5, ty: 0.45 };
    const baseCount = intensity === 'cinema' ? 46 : 28;
    // Densidad constante: en secciones más altas que ~820px se agregan puntos proporcionalmente (tope 3x).
    const countFor = (h: number) => Math.round(baseCount * Math.min(3, Math.max(1, h / 820)));
    const particles: Particle[] = [];

    const resize = () => {
      const parent = canvas.parentElement;
      if (!parent) return;
      const rect = parent.getBoundingClientRect();
      const dpr = Math.min(window.devicePixelRatio || 1, 1.75);
      width = rect.width;
      height = rect.height;
      canvas.width = Math.max(1, Math.floor(width * dpr));
      canvas.height = Math.max(1, Math.floor(height * dpr));
      ctx.setTransform(dpr, 0, 0, dpr, 0, 0);
    };

    const seed = () => {
      particles.length = 0;
      const count = countFor(height);
      for (let i = 0; i < count; i++) {
        particles.push({
          x: Math.random() * (width || 1200),
          y: Math.random() * (height || 700),
          vx: (Math.random() - 0.5) * 0.22,
          vy: -0.08 - Math.random() * 0.2,
          r: 0.7 + Math.random() * 1.8,
          alpha: (intensity === 'cinema' ? 0.18 : 0.11) + Math.random() * 0.28,
          phase: Math.random() * Math.PI * 2,
        });
      }
    };

    resize();
    seed();

    const onMouseMove = (e: MouseEvent) => {
      const rect = canvas.getBoundingClientRect();
      if (rect.width > 0 && rect.height > 0) {
        pointer.tx = (e.clientX - rect.left) / rect.width;
        pointer.ty = (e.clientY - rect.top) / rect.height;
      }
    };

    const observer = new IntersectionObserver(
      (entries) => {
        inView = Boolean(entries[0]?.isIntersecting);
      },
      { threshold: 0.02 }
    );
    observer.observe(canvas);

    window.addEventListener('resize', resize);
    window.addEventListener('mousemove', onMouseMove, { passive: true });

    let t = 0;
    const render = () => {
      rafId = requestAnimationFrame(render);
      if (!inView || width === 0 || height === 0) return;

      t += 0.012;
      pointer.x += (pointer.tx - pointer.x) * 0.04;
      pointer.y += (pointer.ty - pointer.y) * 0.04;

      ctx.clearRect(0, 0, width, height);

      // Luz atmosférica cálida que acompaña con inercia al cursor
      const gx = pointer.x * width;
      const gy = pointer.y * height;
      const radius = Math.max(width, height) * 0.42;
      const grad = ctx.createRadialGradient(gx, gy, 0, gx, gy, radius);
      const glowStrength = intensity === 'cinema' ? 0.085 : 0.045;
      grad.addColorStop(0, `rgba(226, 198, 148, ${glowStrength})`);
      grad.addColorStop(0.5, `rgba(199, 163, 107, ${glowStrength * 0.35})`);
      grad.addColorStop(1, 'rgba(14, 14, 16, 0)');
      ctx.fillStyle = grad;
      ctx.fillRect(0, 0, width, height);

      // Motas doradas en suspensión como polvo bajo un foco de cine
      for (const p of particles) {
        const dx = p.x - gx;
        const dy = p.y - gy;
        const dist = Math.hypot(dx, dy);
        if (dist > 0 && dist < 140) {
          const push = (1 - dist / 140) * 0.28;
          p.x += (dx / dist) * push;
          p.y += (dy / dist) * push;
        }

        p.x += p.vx + Math.sin(t + p.phase) * 0.14;
        p.y += p.vy;

        if (p.y < -10) p.y = height + 10;
        if (p.x < -10) p.x = width + 10;
        if (p.x > width + 10) p.x = -10;

        const twinkle = 0.65 + 0.35 * Math.sin(t * 1.4 + p.phase);
        ctx.beginPath();
        ctx.arc(p.x, p.y, p.r, 0, Math.PI * 2);
        ctx.fillStyle = `rgba(226, 198, 148, ${(p.alpha * twinkle).toFixed(3)})`;
        ctx.fill();
      }
    };

    rafId = requestAnimationFrame(render);

    return () => {
      cancelAnimationFrame(rafId);
      observer.disconnect();
      window.removeEventListener('resize', resize);
      window.removeEventListener('mousemove', onMouseMove);
    };
  }, [intensity]);

  return (
    <canvas
      ref={canvasRef}
      aria-hidden="true"
      style={{
        position: 'absolute',
        inset: 0,
        width: '100%',
        height: '100%',
        pointerEvents: 'none',
        zIndex: 1,
      }}
    />
  );
}
