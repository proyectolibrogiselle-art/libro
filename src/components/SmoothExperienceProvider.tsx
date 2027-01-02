'use client';

import React, { useEffect, useRef, useState } from 'react';
import { usePathname } from 'next/navigation';
import Lenis from 'lenis';
import gsap from 'gsap';
import { ScrollTrigger } from 'gsap/ScrollTrigger';

gsap.registerPlugin(ScrollTrigger);

/**
 * Orquesta la experiencia tecnológica fluida en rutas públicas:
 * - Scroll inercial Lenis sincronizado con GSAP ScrollTrigger.
 * - Botones magnéticos ([data-magnetic]).
 * - Cursor editorial inteligente con anillo de inercia y etiquetas ([data-cursor]).
 */
export default function SmoothExperienceProvider({ children }: { children: React.ReactNode }) {
  const pathname = usePathname();
  const isPrivateAdmin = pathname?.startsWith('/zona-editorial-privada-ci');

  const ringRef = useRef<HTMLDivElement>(null);
  const dotRef = useRef<HTMLDivElement>(null);
  const [cursorLabel, setCursorLabel] = useState<string>('');
  const [cursorMode, setCursorMode] = useState<'default' | 'pointer' | 'label'>('default');
  const [cursorVisible, setCursorVisible] = useState(false);

  useEffect(() => {
    if (isPrivateAdmin) return;
    if (typeof window === 'undefined') return;

    const prefersReduced = window.matchMedia('(prefers-reduced-motion: reduce)').matches;
    if (prefersReduced) return;

    // 1. Scroll inercial Lenis + sincronización GSAP ScrollTrigger
    const lenis = new Lenis({
      duration: 1.05,
      easing: (t) => Math.min(1, 1.001 - Math.pow(2, -10 * t)),
      smoothWheel: true,
      touchMultiplier: 1.4,
      syncTouch: false, // táctil: scroll nativo (se siente natural y sin peso extra)
    });

    lenis.on('scroll', ScrollTrigger.update);

    const tick = (time: number) => {
      lenis.raf(time * 1000);
    };
    gsap.ticker.add(tick);
    gsap.ticker.lagSmoothing(0);

    // 2. Cursor editorial e interacción magnética solo en escritorio (>= 900px) con puntero fino
    const hasFinePointer =
      window.matchMedia('(pointer: fine)').matches && window.innerWidth >= 900;
    const cleanups: Array<() => void> = [];

    if (hasFinePointer && ringRef.current && dotRef.current) {
      const setRingX = gsap.quickTo(ringRef.current, 'x', { duration: 0.38, ease: 'power3.out' });
      const setRingY = gsap.quickTo(ringRef.current, 'y', { duration: 0.38, ease: 'power3.out' });
      const setDotX = gsap.quickTo(dotRef.current, 'x', { duration: 0.12, ease: 'power2.out' });
      const setDotY = gsap.quickTo(dotRef.current, 'y', { duration: 0.12, ease: 'power2.out' });

      const onMouseMove = (e: MouseEvent) => {
        setCursorVisible(true);
        setRingX(e.clientX);
        setRingY(e.clientY);
        setDotX(e.clientX);
        setDotY(e.clientY);

        const target = e.target as HTMLElement | null;
        const labelEl = target?.closest<HTMLElement>('[data-cursor]');
        if (labelEl) {
          const text = labelEl.getAttribute('data-cursor') || '';
          if (text) {
            setCursorLabel(text);
            setCursorMode('label');
            return;
          }
        }

        const interactiveEl = target?.closest('a, button, [role="button"], input, textarea');
        if (interactiveEl) {
          setCursorLabel('');
          setCursorMode('pointer');
        } else {
          setCursorLabel('');
          setCursorMode('default');
        }
      };

      const onMouseLeave = () => {
        setCursorVisible(false);
      };

      window.addEventListener('mousemove', onMouseMove, { passive: true });
      document.addEventListener('mouseleave', onMouseLeave);
      cleanups.push(() => {
        window.removeEventListener('mousemove', onMouseMove);
        document.removeEventListener('mouseleave', onMouseLeave);
      });

      // Atracción magnética sutil en botones marcados con [data-magnetic]
      const magneticEls = document.querySelectorAll<HTMLElement>('[data-magnetic]');
      magneticEls.forEach((el) => {
        const moveX = gsap.quickTo(el, 'x', { duration: 0.45, ease: 'power3.out' });
        const moveY = gsap.quickTo(el, 'y', { duration: 0.45, ease: 'power3.out' });

        const onMove = (ev: MouseEvent) => {
          const rect = el.getBoundingClientRect();
          const relX = ev.clientX - rect.left - rect.width / 2;
          const relY = ev.clientY - rect.top - rect.height / 2;
          moveX(Math.max(-10, Math.min(10, relX * 0.22)));
          moveY(Math.max(-8, Math.min(8, relY * 0.22)));
        };

        const onLeave = () => {
          moveX(0);
          moveY(0);
        };

        el.addEventListener('mousemove', onMove);
        el.addEventListener('mouseleave', onLeave);
        cleanups.push(() => {
          el.removeEventListener('mousemove', onMove);
          el.removeEventListener('mouseleave', onLeave);
        });
      });
    }

    // 3. Transición híbrida recomendada (A en portada Hero en PC + B flujo editorial en lectura y móvil)
    const cinemaCtx = gsap.context(() => {
      const sections = gsap.utils.toArray<HTMLElement>('[data-cinema-section="true"]');
      const mm = gsap.matchMedia();

      // Escritorio (>= 900px): el Hero usa lámina apilada sobre la segunda sección; el resto fluye natural
      mm.add('(min-width: 900px)', () => {
        const undoDesktop: Array<() => void> = [];
        sections.forEach((section, index) => {
          const target = section.lastElementChild as HTMLElement | null;
          if (!target) return;
          target.classList.add('cinema-focus-target');

          const isHero = section.getAttribute('data-cinema-hero') === 'true';
          const isLast = index === sections.length - 1;

          if (isHero && sections[index + 1]) {
            section.style.zIndex = '2';
            const coverSheet = sections[index + 1];
            coverSheet.classList.add('cinema-sheet-cover');
            coverSheet.style.zIndex = '3';

            const isShort = () => section.offsetHeight <= window.innerHeight - 67;
            const tl = gsap.timeline({
              scrollTrigger: {
                trigger: section,
                start: () => (isShort() ? 'top top+=67' : 'bottom bottom'),
                end: () => `+=${Math.round(window.innerHeight * 1.4)}`,
                pin: true,
                pinSpacing: false,
                anticipatePin: 1,
                scrub: 0.95,
                invalidateOnRefresh: true,
              },
            });

            // La portada se abre: queda solo el nombre, el retrato pierde luz (sin agrandarse) y la
            // oscuridad de la editorial sube y lo absorbe todo. El margen le da tiempo a la escena.
            coverSheet.style.marginTop = '35vh';
            const part = (name: string) => section.querySelectorAll(`[data-portada="${name}"]`);
            const nameEl = section.querySelector<HTMLElement>('[data-portada="nombre"]');
            const grow = 1.42;
            const shift = () => Math.round((nameEl?.offsetWidth ?? 0) * (grow - 1 + 0.2));
            tl.to(part('extra'), { opacity: 0, y: -14, duration: 0.2, stagger: 0.02, ease: 'sine.in' }, 0)
              .to(part('nombre'), { scale: grow, transformOrigin: 'left bottom', duration: 0.5, ease: 'sine.inOut' }, 0)
              .to(part('apellido'), { x: shift, scale: grow, transformOrigin: 'left bottom', duration: 0.5, ease: 'sine.inOut' }, 0)
              .to([...part('nombre'), ...part('apellido')], { y: 52, duration: 0.34, ease: 'sine.inOut' }, 0.17)
              .to(part('cita'), { y: 84, scale: 1.12, transformOrigin: 'left top', duration: 0.34, ease: 'sine.inOut' }, 0.17)
              .to(part('retrato'), { opacity: 0.16, scale: 0.94, duration: 0.42, ease: 'sine.inOut' }, 0.04)
              .to(coverSheet.querySelectorAll('[data-velo]'), { opacity: 1, duration: 0.2, ease: 'none' }, 0.06)
              .to(target, { opacity: 0, duration: 0.2, ease: 'sine.in' }, 0.54)
              .to({}, { duration: 0.28 }, 0.72);
            undoDesktop.push(() => { coverSheet.style.marginTop = ''; });
            return;
          }

          // Secciones posteriores al Hero: flujo continuo natural (Enfoque B) sin pin
          if (index >= 1) {
            section.style.zIndex = String(index + 3);
            if (index > 1) {
              gsap.fromTo(
                target,
                { opacity: 0.72, y: 12 },
                {
                  opacity: 1,
                  y: 0,
                  ease: 'power2.out',
                  scrollTrigger: {
                    trigger: section,
                    start: 'top 92%',
                    end: 'top 62%',
                    scrub: 0.6,
                    invalidateOnRefresh: true,
                  },
                }
              );
            }

            // Salida: la sección se queda atrás (baja más lento) y se atenúa mientras la siguiente la cubre.
            // Nunca se desenfoca: lo que se está leyendo queda nítido. Con formulario o libro, no se mueve.
            if (!isLast && section.getAttribute('data-cinema-exit') !== 'none') {
              gsap.fromTo(
                target,
                { opacity: 1, y: 0 },
                {
                  opacity: 0.38,
                  y: () => Math.round(window.innerHeight * 0.14),
                  ease: 'sine.in',
                  immediateRender: false,
                  scrollTrigger: {
                    trigger: section,
                    start: () =>
                      section.offsetHeight < window.innerHeight * 0.45
                        ? 'bottom 42%'
                        : 'bottom 52%',
                    end: 'bottom 4%',
                    scrub: 0.7,
                    invalidateOnRefresh: true,
                  },
                }
              );
            }
          }
        });
        return () => undoDesktop.forEach((fn) => fn());
      });

      // Móvil / Táctil (< 900px): portada fija con CSS sticky (sin pin de GSAP, sin blur) y
      // profundidad entre secciones con scrub liviano (solo opacity/scale/y).
      mm.add('(max-width: 899px)', () => {
        const undo: Array<() => void> = [];
        const setWillChange = (el: HTMLElement) => (self: ScrollTrigger) => {
          el.style.willChange = self.isActive ? 'opacity, transform' : '';
        };

        sections.forEach((section, index) => {
          const target = section.lastElementChild as HTMLElement | null;
          if (!target) return;
          target.classList.remove('cinema-focus-target');

          const isHero = section.getAttribute('data-cinema-hero') === 'true';
          const isLast = index === sections.length - 1;
          const cover = sections[index + 1];

          if (isHero && cover) {
            section.classList.add('cinema-sticky-hero');
            section.style.zIndex = '2';
            cover.classList.add('cinema-sheet-cover');
            cover.style.zIndex = '3';

            // Alto real del hero: el CSS ancla su borde inferior si supera la pantalla.
            const syncHeight = () =>
              section.style.setProperty('--cinema-hero-h', `${section.offsetHeight}px`);
            syncHeight();
            const ro = new ResizeObserver(syncHeight);
            ro.observe(section);

            gsap.fromTo(
              target,
              { opacity: 1, scale: 1 },
              {
                opacity: 0.6,
                scale: 0.97,
                ease: 'none',
                immediateRender: false,
                scrollTrigger: {
                  trigger: cover,
                  start: 'top bottom',
                  end: 'top top+=65',
                  scrub: true,
                  invalidateOnRefresh: true,
                  onToggle: setWillChange(target),
                },
              }
            );
            gsap.to(cover.querySelectorAll('[data-velo]'), {
              opacity: 1,
              ease: 'none',
              scrollTrigger: { trigger: cover, start: 'top 99%', end: 'top 72%', scrub: true },
            });

            // Una vez cubierta por completo, la portada se oculta (ahorra pintado y evita transparencias).
            const hideTrigger = ScrollTrigger.create({
              trigger: cover,
              start: 'top top+=65',
              end: 'max',
              onToggle: (self) => {
                section.style.visibility = self.isActive ? 'hidden' : '';
              },
            });

            undo.push(() => {
              ro.disconnect();
              hideTrigger.kill();
              section.classList.remove('cinema-sticky-hero');
              section.style.removeProperty('--cinema-hero-h');
              section.style.visibility = '';
              section.style.zIndex = '';
              cover.classList.remove('cinema-sheet-cover');
              cover.style.zIndex = '';
            });
            return;
          }

          if (index < 1) return;
          section.style.zIndex = String(index + 3);
          undo.push(() => {
            section.style.zIndex = '';
            target.style.willChange = '';
          });

          if (index > 1) {
            gsap.fromTo(
              target,
              { opacity: 0.72, y: 12 },
              {
                opacity: 1,
                y: 0,
                ease: 'power2.out',
                scrollTrigger: {
                  trigger: section,
                  start: 'top 92%',
                  end: 'top 62%',
                  scrub: 0.4,
                  invalidateOnRefresh: true,
                  onToggle: setWillChange(target),
                },
              }
            );
          }

          if (!isLast && section.getAttribute('data-cinema-exit') !== 'none') {
            gsap.fromTo(
              target,
              { opacity: 1, y: 0 },
              {
                opacity: 0.45,
                y: () => Math.round(window.innerHeight * 0.09),
                ease: 'sine.in',
                immediateRender: false,
                scrollTrigger: {
                  trigger: section,
                  start: () =>
                    section.offsetHeight < window.innerHeight * 0.45
                      ? 'bottom 42%'
                      : 'bottom 52%',
                  end: 'bottom 4%',
                  scrub: 0.4,
                  invalidateOnRefresh: true,
                  onToggle: setWillChange(target),
                },
              }
            );
          }
        });

        return () => undo.forEach((fn) => fn());
      });

      // 3B. Títulos que emergen desde una ranura ([data-type-reveal="true"]): suben desde
      // detrás de su línea base con una máscara (clip-path). Al terminar se limpian clip y
      // transform para no recortar cursivas ni descendentes.
      gsap.utils.toArray<HTMLElement>('[data-type-reveal="true"]').forEach((el) => {
        gsap.fromTo(
          el,
          { yPercent: 62, opacity: 0.001, clipPath: 'inset(0% -6% 100% -6%)' },
          {
            yPercent: 0,
            opacity: 1,
            clipPath: 'inset(-12% -6% -22% -6%)',
            duration: 1.15,
            ease: 'expo.out',
            clearProps: 'clipPath,transform',
            scrollTrigger: {
              trigger: el,
              start: 'top 92%',
              once: true,
            },
          }
        );
      });

      // 3C. Líneas doradas de los encabezados de sección: se trazan de izquierda a derecha.
      gsap.utils.toArray<HTMLElement>('.folio-header').forEach((el) => {
        el.classList.add('rule-draw');
        ScrollTrigger.create({
          trigger: el,
          start: 'top 90%',
          once: true,
          onEnter: () => el.classList.add('is-drawn'),
        });
      });

      // 3D. Un gesto propio por escena, siempre atado al scroll y reversible.
      // Tinta: la cita se escribe palabra por palabra al ritmo de la lectura.
      gsap.utils.toArray<HTMLElement>('[data-tinta="true"]').forEach((el) => {
        const text = el.textContent ?? '';
        const words = text.split(/\s+/).filter(Boolean).map((word) => {
          const span = document.createElement('span');
          span.textContent = word;
          return span;
        });
        el.replaceChildren(...words.flatMap((span, i) => (i ? [' ', span] : [span])));
        cleanups.push(() => { el.textContent = text; });
        gsap.fromTo(
          words,
          { opacity: 0.16 },
          {
            opacity: 1,
            ease: 'none',
            duration: 1,
            stagger: 0.45,
            scrollTrigger: { trigger: el, start: 'top 82%', end: 'bottom 62%', scrub: 0.5 },
          }
        );
      });

      // Pantalla: los videos llegan desde atrás hasta su tamaño final.
      gsap.utils.toArray<HTMLElement>('[data-pantalla="true"]').forEach((el) => {
        gsap.fromTo(
          el,
          { scale: 0.9, opacity: 0.5 },
          {
            scale: 1,
            opacity: 1,
            ease: 'power1.out',
            scrollTrigger: { trigger: el, start: 'top 98%', end: 'top 48%', scrub: 0.5 },
          }
        );
      });

      // Deriva: la foto se mueve despacio dentro de su marco (el valor es el recorrido en %).
      gsap.utils.toArray<HTMLElement>('[data-deriva]').forEach((el) => {
        const travel = Number(el.dataset.deriva) || 4;
        gsap.fromTo(
          el,
          { yPercent: -travel, scale: 1 + (travel * 2.2) / 100 },
          {
            yPercent: travel,
            scale: 1 + (travel * 2.2) / 100,
            ease: 'none',
            scrollTrigger: { trigger: el.parentElement, start: 'top bottom', end: 'bottom top', scrub: 0.6 },
          }
        );
      });

      // Penumbra: la sombra se retira y descubre la escena (de izquierda a derecha; en teléfono, hacia abajo).
      gsap.utils.toArray<HTMLElement>('[data-penumbra]').forEach((el) => {
        const scene = el.dataset.penumbra === 'escena';
        const down = scene && window.matchMedia('(max-width: 760px)').matches;
        const axis = down ? 'yPercent' : 'xPercent';
        gsap.fromTo(
          el,
          { [axis]: -50, autoAlpha: 1 },
          {
            [axis]: 25,
            autoAlpha: 1,
            ease: 'none',
            scrollTrigger: { trigger: el.parentElement, start: scene ? 'top 82%' : 'top 88%', end: down ? 'top 20%' : scene ? 'top 14%' : 'top 30%', scrub: 0.6 },
          }
        );
      });

      // Luz: la escena del bar se enciende al entrar.
      gsap.utils.toArray<HTMLElement>('[data-luz="true"]').forEach((el) => {
        gsap.fromTo(
          el,
          { opacity: 0.04 },
          {
            opacity: 0.95,
            ease: 'power1.inOut',
            scrollTrigger: { trigger: el.parentElement, start: 'top 85%', end: 'center 50%', scrub: 0.6 },
          }
        );
      });
    });

    const refreshId = window.setTimeout(() => ScrollTrigger.refresh(), 260);
    // Al abrir o cerrar un contenido plegable cambian las alturas: se recalculan las transiciones
    const onLayoutChange = () => ScrollTrigger.refresh();
    window.addEventListener('contenido-plegado', onLayoutChange);
    cleanups.push(() => window.removeEventListener('contenido-plegado', onLayoutChange));

    // 4. Navegación suave y exacta hacia anclas (#seccion) aunque estén ancladas en .pin-spacer
    const onAnchorClick = (e: MouseEvent) => {
      const anchor = (e.target as HTMLElement | null)?.closest<HTMLAnchorElement>('a[href^="#"]');
      if (!anchor) return;
      const hash = anchor.getAttribute('href');
      if (!hash || hash === '#') return;
      const targetEl = document.getElementById(hash.slice(1));
      if (!targetEl) return;

      e.preventDefault();
      const flowEl = targetEl.parentElement?.classList.contains('pin-spacer')
        ? targetEl.parentElement
        : targetEl;
      const navOffset = window.innerWidth <= 900 ? 74 : 82;
      // En móvil la portada es sticky: su rect no refleja su posición en el documento, y es el inicio.
      const targetY = targetEl.classList.contains('cinema-sticky-hero')
        ? 0
        : Math.max(0, flowEl.getBoundingClientRect().top + window.scrollY - navOffset);
      lenis.scrollTo(targetY, { duration: 1.0 });
      if (window.location.hash !== hash) {
        window.history.pushState(null, '', hash);
      }
    };
    document.addEventListener('click', onAnchorClick);

    return () => {
      document.removeEventListener('click', onAnchorClick);
      window.clearTimeout(refreshId);
      cinemaCtx.revert();
      document.querySelectorAll('.folio-header.rule-draw').forEach((el) => el.classList.remove('rule-draw', 'is-drawn'));
      cleanups.forEach((fn) => fn());
      gsap.ticker.remove(tick);
      lenis.destroy();
    };
  }, [isPrivateAdmin, pathname]);

  return (
    <>
      {children}

      {!isPrivateAdmin && (
        <>
          <div
            ref={ringRef}
            aria-hidden="true"
            className={`editorial-cursor-ring ${cursorVisible ? 'is-visible' : ''} ${
              cursorMode === 'label' ? 'is-label' : cursorMode === 'pointer' ? 'is-pointer' : ''
            }`}
          >
            {cursorMode === 'label' && cursorLabel && (
              <span className="editorial-cursor-text">{cursorLabel}</span>
            )}
          </div>
          <div
            ref={dotRef}
            aria-hidden="true"
            className={`editorial-cursor-dot ${cursorVisible && cursorMode !== 'label' ? 'is-visible' : ''}`}
          />
        </>
      )}
    </>
  );
}
