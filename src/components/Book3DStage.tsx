'use client';

import React, { useEffect, useRef, useState } from 'react';
import gsap from 'gsap';

interface Book3DStageProps {
  coverUrl: string;
  title: string;
  author?: string;
}

/**
 * Volumen 3D interactivo para «Giselle»:
 * incluye lomo lateral, canto de hojas marfil y brillo metálico reactivo al puntero
 * con física sedosa impulsada por GSAP.
 */
export default function Book3DStage({
  coverUrl,
  title,
  author = 'Carmen Ibáñez',
}: Book3DStageProps) {
  const volumeRef = useRef<HTMLDivElement>(null);
  const sheenRef = useRef<HTMLDivElement>(null);
  const [isHovered, setIsHovered] = useState(false);

  useEffect(() => {
    const el = volumeRef.current;
    if (!el) return;
    if (window.matchMedia('(prefers-reduced-motion: reduce)').matches) return;

    const rotY = gsap.quickTo(el, 'rotateY', { duration: 0.65, ease: 'power3.out' });
    const rotX = gsap.quickTo(el, 'rotateX', { duration: 0.65, ease: 'power3.out' });

    // Postura escultórica inicial mostrando el lomo sutil
    gsap.set(el, { rotateY: -9, rotateX: 3 });

    const onMove = (e: MouseEvent) => {
      const rect = el.getBoundingClientRect();
      const nx = (e.clientX - rect.left) / rect.width - 0.5;
      const ny = (e.clientY - rect.top) / rect.height - 0.5;

      rotY(Math.max(-18, Math.min(18, nx * 28 - 4)));
      rotX(Math.max(-12, Math.min(12, -ny * 20 + 2)));

      if (sheenRef.current) {
        const px = ((nx + 0.5) * 100).toFixed(1);
        const py = ((ny + 0.5) * 100).toFixed(1);
        sheenRef.current.style.background = `radial-gradient(circle at ${px}% ${py}%, rgba(226, 198, 148, 0.24) 0%, rgba(226, 198, 148, 0.05) 38%, transparent 70%)`;
      }
    };

    const onEnter = () => setIsHovered(true);
    const onLeave = () => {
      setIsHovered(false);
      rotY(-9);
      rotX(3);
      if (sheenRef.current) {
        sheenRef.current.style.background =
          'radial-gradient(circle at 28% 24%, rgba(226, 198, 148, 0.14) 0%, transparent 65%)';
      }
    };

    el.addEventListener('mousemove', onMove);
    el.addEventListener('mouseenter', onEnter);
    el.addEventListener('mouseleave', onLeave);

    // Táctil: arrastre con el dedo (touch-action: pan-y deja pasar el scroll vertical)
    // y balanceo idle lento, en pausa fuera de pantalla o mientras se arrastra.
    const cleanups: Array<() => void> = [];
    const scene = el.parentElement;
    if (scene && window.matchMedia('(hover: none) and (pointer: coarse)').matches) {
      const idle = { y: 0, x: 0 };
      const applyIdle = () => gsap.set(el, { rotateY: -9 + idle.y, rotateX: 3 + idle.x });
      const sway = gsap.fromTo(
        idle,
        { y: -5, x: -1 },
        {
          y: 5,
          x: 1.5,
          duration: 3.4,
          ease: 'sine.inOut',
          yoyo: true,
          repeat: -1,
          onUpdate: applyIdle,
        }
      );
      sway.pause();

      let inView = false;
      let dragging = false;
      const syncIdle = () => (inView && !dragging ? sway.play() : sway.pause());
      const io = new IntersectionObserver(
        ([entry]) => {
          inView = entry.isIntersecting;
          syncIdle();
        },
        { threshold: 0.15 }
      );
      io.observe(scene);

      let startX = 0;
      let startY = 0;
      let pointerId = -1;
      const clamp = (v: number, m: number) => Math.max(-m, Math.min(m, v));

      const onDown = (e: PointerEvent) => {
        if (e.pointerType === 'mouse') return;
        dragging = true;
        pointerId = e.pointerId;
        startX = e.clientX;
        startY = e.clientY;
        gsap.killTweensOf(el);
        syncIdle();
      };
      const onDrag = (e: PointerEvent) => {
        if (!dragging || e.pointerId !== pointerId) return;
        const dx = e.clientX - startX;
        const dy = e.clientY - startY;
        gsap.to(el, {
          rotateY: clamp(-9 + idle.y + dx * 0.3, 18),
          rotateX: clamp(3 + idle.x - dy * 0.12, 12),
          duration: 0.25,
          ease: 'power2.out',
          overwrite: 'auto',
        });
        if (sheenRef.current) {
          const rect = el.getBoundingClientRect();
          const px = (((e.clientX - rect.left) / rect.width) * 100).toFixed(1);
          const py = (((e.clientY - rect.top) / rect.height) * 100).toFixed(1);
          sheenRef.current.style.background = `radial-gradient(circle at ${px}% ${py}%, rgba(226, 198, 148, 0.24) 0%, rgba(226, 198, 148, 0.05) 38%, transparent 70%)`;
        }
      };
      const onUp = (e: PointerEvent) => {
        if (!dragging || e.pointerId !== pointerId) return;
        dragging = false;
        gsap.to(el, {
          rotateY: -9 + idle.y,
          rotateX: 3 + idle.x,
          duration: 0.8,
          ease: 'power3.out',
          overwrite: 'auto',
          onComplete: syncIdle,
        });
        if (sheenRef.current) {
          sheenRef.current.style.background =
            'radial-gradient(circle at 28% 24%, rgba(226, 198, 148, 0.14) 0%, transparent 65%)';
        }
      };

      scene.addEventListener('pointerdown', onDown, { passive: true });
      scene.addEventListener('pointermove', onDrag, { passive: true });
      scene.addEventListener('pointerup', onUp);
      scene.addEventListener('pointercancel', onUp);
      cleanups.push(() => {
        io.disconnect();
        sway.kill();
        scene.removeEventListener('pointerdown', onDown);
        scene.removeEventListener('pointermove', onDrag);
        scene.removeEventListener('pointerup', onUp);
        scene.removeEventListener('pointercancel', onUp);
      });
    }

    return () => {
      el.removeEventListener('mousemove', onMove);
      el.removeEventListener('mouseenter', onEnter);
      el.removeEventListener('mouseleave', onLeave);
      cleanups.forEach((fn) => fn());
    };
  }, []);

  return (
    <div className="book3d-scene" data-cursor="3D">
      <div
        ref={volumeRef}
        className={`book3d-volume ${isHovered ? 'is-active' : ''}`}
        aria-label={`Libro interactivo en 3D: ${title} de ${author}`}
      >
        {/* Cara frontal (Portada oficial) */}
        <div className="book3d-front">
          <img
            src={coverUrl}
            alt={`Portada oficial de ${title} — ${author}`}
            style={{ width: '100%', height: 'auto', display: 'block' }}
          />
          <div ref={sheenRef} className="book3d-sheen" aria-hidden="true" />
        </div>

        {/* Lomo izquierdo 3D */}
        <div className="book3d-spine" aria-hidden="true">
          <span className="book3d-spine-label">{title.toUpperCase()}</span>
        </div>

        {/* Canto derecho de páginas impresas */}
        <div className="book3d-pages" aria-hidden="true" />
      </div>
    </div>
  );
}
