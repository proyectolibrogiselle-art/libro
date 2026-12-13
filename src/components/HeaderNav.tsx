'use client';

import React, { useState, useEffect } from 'react';
import Link from 'next/link';
import { ArrowRightIcon, InstagramIcon, LinkedInIcon, ShoppingBagIcon, ThreadsIcon } from '@/components/Icons';
import BrandMonogram from '@/components/BrandMonogram';
import { useCart } from '@/components/CartProvider';
import { usePricing } from '@/lib/use-pricing';

interface NavItem {
  label: string;
  href: string;
}

// En el mismo orden en que aparecen las secciones en la portada.
const NAV_ITEMS: NavItem[] = [
  { label: 'Lanzamiento', href: '#lanzamiento' },
  { label: 'La Autora', href: '#la-autora' },
  { label: 'Giselle', href: '#publicaciones' },
  { label: 'Antonia', href: '#en-proceso' },
  { label: 'Prensa', href: '#noticias' },
  { label: 'Multimedia', href: '#multimedia' },
  { label: 'Sello', href: '#sello-literario' },
  { label: 'Contacto', href: '#contacto' },
];
/** «Navidad» solo mientras rige el precio navideño (la sección desaparece el 01-01-2027). */
const CHRISTMAS_ITEM: NavItem = { label: 'Navidad', href: '#navidad' };

const SOCIAL_LINKS = [
  {
    name: 'Instagram',
    href: 'https://www.instagram.com/carmenibaez22',
    ariaLabel: 'Perfil oficial de Instagram de Carmen Ibáñez',
    title: 'Instagram oficial de Carmen Ibáñez (abre en pestaña nueva)',
    icon: InstagramIcon,
  },
  {
    name: 'Threads',
    href: 'https://www.threads.com/@carmenibaez22',
    ariaLabel: 'Perfil oficial de Threads de Carmen Ibáñez',
    title: 'Threads oficial de Carmen Ibáñez (abre en pestaña nueva)',
    icon: ThreadsIcon,
  },
  {
    name: 'LinkedIn',
    href: 'https://www.linkedin.com/in/angela-soto-ib%C3%B1aez-27a86698',
    ariaLabel: 'Perfil profesional de LinkedIn de Carmen Ibáñez',
    title: 'LinkedIn oficial de Carmen Ibáñez (abre en pestaña nueva)',
    icon: LinkedInIcon,
  },
];

export default function HeaderNav() {
  const { quantity, openCart } = useCart();
  const { isChristmas } = usePricing();
  const navItems = isChristmas ? [NAV_ITEMS[0], CHRISTMAS_ITEM, ...NAV_ITEMS.slice(1)] : NAV_ITEMS;
  const [isOpen, setIsOpen] = useState(false);
  const [isScrolled, setIsScrolled] = useState(false);
  const [activeHref, setActiveHref] = useState<string>('');

  // Detectar scroll para compactar la barra y marcar exactamente la sección visible
  useEffect(() => {
    const sectionIds = [...NAV_ITEMS, CHRISTMAS_ITEM].map((item) => item.href.replace('#', ''));

    const handleScroll = () => {
      const y = window.scrollY;
      setIsScrolled(y > 32);

      if (y < 140) {
        setActiveHref('');
        return;
      }

      const nearBottom =
        window.innerHeight + y >= document.documentElement.scrollHeight - 40;
      if (nearBottom) {
        setActiveHref('#contacto');
        return;
      }

      // La sección activa es la que tiene su borde superior más cerca (por arriba) de la barra,
      // sin depender del orden de la lista.
      let current = '';
      let bestTop = -Infinity;
      for (const id of sectionIds) {
        const el = document.getElementById(id);
        if (!el) continue;
        const flowEl = el.parentElement?.classList.contains('pin-spacer')
          ? el.parentElement
          : el;
        const top = flowEl.getBoundingClientRect().top;
        if (top <= 165 && top > bestTop) {
          bestTop = top;
          current = `#${id}`;
        }
      }
      setActiveHref(current);
    };

    handleScroll();
    window.addEventListener('scroll', handleScroll, { passive: true });
    window.addEventListener('resize', handleScroll, { passive: true });
    return () => {
      window.removeEventListener('scroll', handleScroll);
      window.removeEventListener('resize', handleScroll);
    };
  }, []);

  // Cerrar menú con tecla Escape para máxima accesibilidad
  useEffect(() => {
    const handleKeyDown = (e: KeyboardEvent) => {
      if (e.key === 'Escape' && isOpen) {
        setIsOpen(false);
      }
    };

    window.addEventListener('keydown', handleKeyDown);
    return () => window.removeEventListener('keydown', handleKeyDown);
  }, [isOpen]);

  // Cerrar menú automáticamente si la ventana se expande a escritorio (> 768px)
  useEffect(() => {
    const handleResize = () => {
      if (window.innerWidth > 768 && isOpen) {
        setIsOpen(false);
      }
    };

    window.addEventListener('resize', handleResize);
    return () => window.removeEventListener('resize', handleResize);
  }, [isOpen]);

  const handleLinkClick = () => {
    setIsOpen(false);
  };

  return (
    <>
      <div className="main-header-spacer" aria-hidden="true" />
      <header className={`main-header-nav ${isScrolled ? 'is-scrolled' : ''}`}>
        <div className="main-header-container">
          {/* Monograma oficial real transparente de Carmen Ibáñez */}
          <Link href="/" className="nav-brand-link" onClick={handleLinkClick}>
            <BrandMonogram size={46} className="nav-brand-logo" />
            <span className="serif-delicate nav-brand-title">
              Carmen Ibáñez
            </span>
          </Link>

          {/* Menú de Escritorio: Arquitectónico, limpio y ligero */}
          <nav
            aria-label="Navegación principal de escritorio"
            className="nav-desktop-links"
          >
            {navItems.map((item) => (
              <a
                key={item.href}
                href={item.href}
                className={`montserrat-body nav-desktop-link ${activeHref === item.href ? 'is-active' : ''}`}
              >
                {item.label}
              </a>
            ))}

          {/* Redes Sociales en Escritorio: Inmediatamente después de Contacto */}
          <div className="nav-desktop-socials" aria-label="Redes sociales oficiales">
            <span className="nav-desktop-socials-divider" aria-hidden="true" />
            {SOCIAL_LINKS.map((social) => {
              const Icon = social.icon;
              return (
                <a
                  key={social.name}
                  href={social.href}
                  target="_blank"
                  rel="noopener noreferrer"
                  className="nav-desktop-social-link"
                  aria-label={social.ariaLabel}
                  title={social.title}
                >
                  <Icon size={17} />
                </a>
              );
            })}
            <button
              type="button"
              onClick={openCart}
              aria-label="Abrir carrito de compras"
              title="Tu bolsa editorial"
              className="nav-cart-btn"
            >
              <ShoppingBagIcon size={17} />
              {quantity > 0 && <span className="nav-cart-badge">{quantity}</span>}
            </button>
          </div>
        </nav>

        <div className="nav-mobile-actions">
          <button
            type="button"
            onClick={openCart}
            aria-label="Abrir carrito de compras"
            className="nav-cart-btn nav-cart-btn-mobile"
          >
            <ShoppingBagIcon size={18} />
            {quantity > 0 && <span className="nav-cart-badge">{quantity}</span>}
          </button>

          {/* Botón Hamburguesa Minimalista Móvil */}
          <button
            type="button"
            className={`nav-hamburger-btn ${isOpen ? 'is-active' : ''}`}
            onClick={() => setIsOpen((prev) => !prev)}
            aria-expanded={isOpen}
            aria-label={isOpen ? 'Cerrar menú de navegación' : 'Abrir menú de navegación'}
            aria-controls="mobile-navigation-drawer"
          >
            <span className="nav-hamburger-line" />
            <span className="nav-hamburger-line" />
            <span className="nav-hamburger-line" />
          </button>
        </div>

        {/* Menú Desplegable Móvil */}
        <nav
          id="mobile-navigation-drawer"
          aria-label="Navegación móvil"
          aria-hidden={!isOpen}
          className={`nav-mobile-menu ${isOpen ? 'is-open' : ''}`}
        >
          {navItems.map((item) => (
            <a
              key={item.href}
              href={item.href}
              className={`montserrat-body nav-mobile-link ${activeHref === item.href ? 'is-active' : ''}`}
              onClick={handleLinkClick}
              tabIndex={isOpen ? 0 : -1}
            >
              <span>{item.label}</span>
              <ArrowRightIcon size={15} style={{ color: 'var(--accent-copper)', opacity: 0.9 }} />
            </a>
          ))}

          {/* Redes Sociales en Menú Móvil */}
          <div className="nav-mobile-socials-block">
            <span className="nav-mobile-socials-heading">Redes oficiales</span>
            <div className="nav-mobile-socials-grid">
              {SOCIAL_LINKS.map((social) => {
                const Icon = social.icon;
                return (
                  <a
                    key={social.name}
                    href={social.href}
                    target="_blank"
                    rel="noopener noreferrer"
                    className="nav-mobile-social-btn"
                    onClick={handleLinkClick}
                    aria-label={social.ariaLabel}
                    title={social.title}
                    tabIndex={isOpen ? 0 : -1}
                  >
                    <Icon size={18} />
                    <span>{social.name}</span>
                  </a>
                );
              })}
            </div>
          </div>
        </nav>
        </div>
      </header>
    </>
  );
}
