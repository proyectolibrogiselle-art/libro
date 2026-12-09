'use client';

import React, { useState, useEffect, useCallback } from 'react';
import Link from 'next/link';
import { Book } from '@/types/book';
import { ArrowLeftIcon, ArrowRightIcon } from '@/components/Icons';
import Book3DStage from '@/components/Book3DStage';
import { getBookPurchaseInfo } from '@/lib/purchase';
import AddToCartButton from '@/components/AddToCartButton';
import PriceText from '@/components/PriceText';
import ChristmasPriceNote from '@/components/ChristmasPriceNote';

interface PublicationsCarouselProps {
  books: Book[];
}

export default function PublicationsCarousel({ books }: PublicationsCarouselProps) {
  const defaultBook: Book = {
    id: 'giselle-official',
    title: 'Giselle',
    slug: 'giselle',
    subtitle:
      'Tres mujeres, tres maneras de enfrentar la vida y una sociedad que las juzga desde sus propios códigos morales.',
    hero_quote:
      '¿Puede una mujer ser libre cuando su libertad depende del poder que ejerce sobre otros?',
    synopsis:
      'Giselle es una mujer de carácter fuerte que ha aprendido a utilizar su belleza para alcanzar la solvencia económica y el reconocimiento social. Goza del poder que ejerce sobre los hombres y se vale de artimañas para conseguir sus objetivos.\n\nDesea y abraza la libertad de vivir su sexualidad y tomar sus propias decisiones, pero, paradójicamente, las mentiras que sostienen su vida terminan condicionando esa misma libertad.',
    status: 'published',
    cover_url: '/images/giselle-oficial.jpg',
    created_at: new Date().toISOString(),
    updated_at: new Date().toISOString(),
  };

  const carouselBooks = books && books.length > 0 ? books : [defaultBook];
  const hasMultiple = carouselBooks.length > 1;
  const [activeIndex, setActiveIndex] = useState(0);

  useEffect(() => {
    const giselleIdx = carouselBooks.findIndex((b) => b.slug === 'giselle');
    if (giselleIdx !== -1) {
      setActiveIndex(giselleIdx);
    }
  }, [carouselBooks.length]);

  const handlePrev = useCallback(() => {
    setActiveIndex((prev) => (prev > 0 ? prev - 1 : carouselBooks.length - 1));
  }, [carouselBooks.length]);

  const handleNext = useCallback(() => {
    setActiveIndex((prev) => (prev < carouselBooks.length - 1 ? prev + 1 : 0));
  }, [carouselBooks.length]);

  const currentBook = carouselBooks[activeIndex] || carouselBooks[0];
  const purchase = getBookPurchaseInfo(currentBook.title);
  const bookCover = currentBook.cover_url || '/images/giselle-oficial.jpg';
  const summaryText =
    currentBook.subtitle ||
    (currentBook.synopsis.length > 210
      ? `${currentBook.synopsis.slice(0, 210).replace(/\s+\S*$/, '').trim()}...`
      : currentBook.synopsis);

  return (
    <div style={{ width: '100%' }}>
      {hasMultiple && (
        <div
          style={{
            display: 'flex',
            alignItems: 'center',
            justifyContent: 'flex-end',
            gap: '14px',
            marginBottom: '28px',
          }}
        >
          <button
            type="button"
            onClick={handlePrev}
            aria-label="Obra anterior"
            style={{
              width: '36px',
              height: '36px',
              borderRadius: '50%',
              backgroundColor: 'transparent',
              color: 'var(--text-primary)',
              border: '1px solid var(--rule-dark)',
              display: 'flex',
              alignItems: 'center',
              justifyContent: 'center',
              cursor: 'pointer',
            }}
          >
            <ArrowLeftIcon size={15} />
          </button>

          <span className="folio-kicker" style={{ color: 'var(--accent-platinum)' }}>
            {activeIndex + 1} / {carouselBooks.length}
          </span>

          <button
            type="button"
            onClick={handleNext}
            aria-label="Siguiente obra"
            style={{
              width: '36px',
              height: '36px',
              borderRadius: '50%',
              backgroundColor: 'transparent',
              color: 'var(--text-primary)',
              border: '1px solid var(--rule-dark)',
              display: 'flex',
              alignItems: 'center',
              justifyContent: 'center',
              cursor: 'pointer',
            }}
          >
            <ArrowRightIcon size={15} />
          </button>
        </div>
      )}

      {/* Puesta en escena directa con libro físico 3D interactivo */}
      <div className="editorial-book-spread">
        {/* Columna Izquierda: Volumen 3D interactivo reactivo al puntero */}
        <div style={{ display: 'flex', flexDirection: 'column', alignItems: 'center' }}>
          <Book3DStage
            coverUrl={bookCover}
            title={currentBook.title}
            author="Carmen Ibáñez"
          />
          <span
            className="folio-kicker desktop-only-hint"
            style={{ color: 'var(--text-muted)', marginTop: '18px', fontSize: '0.68rem' }}
          >
            Desliza el cursor sobre el libro
          </span>
          <span
            className="folio-kicker mobile-only-hint"
            style={{ color: 'var(--text-muted)', marginTop: '18px', fontSize: '0.68rem' }}
          >
            Arrastra el libro
          </span>
        </div>

        {/* Columna Derecha: Ficha editorial arquitectónica */}
        <div>
          <p className="folio-kicker" style={{ color: 'var(--accent-platinum)', marginBottom: '12px' }}>
            Novela · Narrativa psicológica
          </p>

          <h3
            data-type-reveal="true"
            className="serif-delicate"
            style={{
              fontSize: 'clamp(2.8rem, 4.8vw, 4rem)',
              fontWeight: 500,
              fontStyle: 'italic',
              lineHeight: 1.02,
              marginBottom: '10px',
              color: '#F7F3EA',
            }}
          >
            {currentBook.title}
          </h3>

          <p
            className="montserrat-body"
            style={{
              fontSize: 'var(--fs-body-sm)',
              color: 'var(--text-muted)',
              letterSpacing: '0.04em',
              marginBottom: '26px',
            }}
          >
            Carmen Ibáñez · Novela · Ya disponible
          </p>

          {currentBook.hero_quote && (
            <blockquote
              style={{
                borderLeft: '1.5px solid var(--accent-platinum)',
                paddingLeft: '20px',
                marginBottom: '22px',
              }}
            >
              <p
                className="serif-delicate"
                style={{
                  fontSize: '1.42rem',
                  fontStyle: 'italic',
                  color: '#F7F3EA',
                  lineHeight: 1.42,
                  margin: 0,
                }}
              >
                &ldquo;{currentBook.hero_quote}&rdquo;
              </p>
            </blockquote>
          )}

          <p
            className="montserrat-body"
            style={{
              color: 'var(--text-secondary)',
              fontSize: 'var(--fs-body)',
              lineHeight: 1.82,
              maxWidth: '52ch',
              marginBottom: '28px',
            }}
          >
            {summaryText}
          </p>

          {/* Sello editorial de procedencia del ejemplar */}
          <div className="edition-provenance-grid" aria-label="Ficha de la edición">
            <div>
              <span className="folio-kicker" style={{ display: 'block', color: 'var(--text-muted)', fontSize: '0.62rem' }}>
                Edición
              </span>
              <span className="montserrat-body" style={{ fontSize: 'var(--fs-body-sm)', color: '#F7F3EA' }}>
                Primera · 2026
              </span>
            </div>
            <div>
              <span className="folio-kicker" style={{ display: 'block', color: 'var(--text-muted)', fontSize: '0.62rem' }}>
                Formato
              </span>
              <span className="montserrat-body" style={{ fontSize: 'var(--fs-body-sm)', color: '#F7F3EA' }}>
                Impreso · Solapas
              </span>
            </div>
            <div>
              <span className="folio-kicker" style={{ display: 'block', color: 'var(--text-muted)', fontSize: '0.62rem' }}>
                Género
              </span>
              <span className="montserrat-body" style={{ fontSize: 'var(--fs-body-sm)', color: '#F7F3EA' }}>
                Novela psicológica
              </span>
            </div>
            <div>
              <span className="folio-kicker" style={{ display: 'block', color: 'var(--text-muted)', fontSize: '0.62rem' }}>
                Origen
              </span>
              <span className="montserrat-body" style={{ fontSize: 'var(--fs-body-sm)', color: '#F7F3EA' }}>
                Santiago, Chile
              </span>
            </div>
          </div>

          {/* Ficha técnica en una línea arquitectónica limpia */}
          <div
            style={{
              display: 'flex',
              flexWrap: 'wrap',
              justifyContent: 'space-between',
              alignItems: 'baseline',
              gap: '12px 24px',
              padding: '16px 0',
              borderTop: '1px solid var(--rule-dark)',
              borderBottom: '1px solid var(--rule-dark)',
              marginBottom: '30px',
            }}
          >
            <div style={{ display: 'flex', alignItems: 'baseline', gap: '12px' }}>
              <span className="folio-kicker" style={{ color: 'var(--text-muted)' }}>
                Edición impresa
              </span>
              <strong className="serif-delicate" style={{ fontSize: '1.65rem', color: '#E2C694', fontWeight: 500 }}>
                <PriceText />
              </strong>
            </div>
            <span className="montserrat-body" style={{ fontSize: 'var(--fs-body-sm)', color: 'var(--text-secondary)' }}>
              {purchase.helperText}
            </span>
          </div>

          <ChristmasPriceNote tone="dark" size="full" className="christmas-note-spaced" />

          <div className="cta-row-inline">
            <AddToCartButton
              variant="copper"
              prefix="Comprar ejemplar"
            />

            <Link
              href={`/${currentBook.slug || 'giselle'}`}
              className="btn-platinum-outline"
              data-cursor="ENTRAR"
            >
              <span>Leer sinopsis completa</span>
              <ArrowRightIcon size={15} />
            </Link>
          </div>
        </div>
      </div>
    </div>
  );
}
