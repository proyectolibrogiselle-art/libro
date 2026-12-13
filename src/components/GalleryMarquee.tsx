'use client';

import React, { useState, useEffect } from 'react';
import { createPortal } from 'react-dom';
import { GalleryItem } from '@/types/entities';
import { ArrowRightIcon, CloseIcon } from '@/components/Icons';
import MediaVideoCard from '@/components/MediaVideoCard';
import { parseVideoUrl } from '@/lib/video-embed';

interface GalleryMarqueeProps {
  items: GalleryItem[];
  theme?: 'light' | 'dark';
}

const INSTAGRAM_CURATED_PIECES: GalleryItem[] = [
  {
    id: 'ig-espejo-perfume',
    title: 'Atmósfera nocturna · «Giselle»',
    description: 'Serie visual de @carmenibaez22 armonizada en tono carbón y champagne: cristal, reflejo y penumbra.',
    image_url: '/images/atmosfera-espejo-hd.jpg',
    media_type: 'image',
    video_url: null,
    category: 'Inspiración',
    created_at: '2026-09-21T00:00:00Z',
    updated_at: '2026-09-21T00:00:00Z',
  },
  {
    id: 'autora-estudio-plata',
    title: 'Carmen Ibáñez — Estudio en plata',
    description: 'Retrato editorial monocromático en grano de plata cálida.',
    image_url: '/images/autora-estudio-plata.jpg',
    media_type: 'image',
    video_url: null,
    category: 'Inspiración',
    created_at: '2026-09-05T00:00:00Z',
    updated_at: '2026-09-05T00:00:00Z',
  },
  {
    id: 'giselle-cubierta-bar',
    title: 'Cubierta oficial · «Giselle»',
    description: 'Edición impresa en alta resolución de la primera novela de Carmen Ibáñez.',
    image_url: '/images/giselle-oficial.jpg',
    media_type: 'image',
    video_url: null,
    category: 'Inspiración',
    created_at: '2026-11-20T00:00:00Z',
    updated_at: '2026-11-20T00:00:00Z',
  },
];

export default function GalleryMarquee({ items, theme = 'dark' }: GalleryMarqueeProps) {
  const [selectedItem, setSelectedItem] = useState<GalleryItem | null>(null);
  const isDark = theme === 'dark';

  useEffect(() => {
    const handleKeyDown = (e: KeyboardEvent) => {
      if (e.key === 'Escape') {
        setSelectedItem(null);
      }
    };
    if (selectedItem) {
      window.addEventListener('keydown', handleKeyDown);
      document.body.style.overflow = 'hidden';
    } else {
      document.body.style.overflow = '';
    }
    return () => {
      window.removeEventListener('keydown', handleKeyDown);
      document.body.style.overflow = '';
    };
  }, [selectedItem]);

  // Compatibilidad pre-migración: sin media_type todo se trata como foto.
  const rawItems = items && items.length > 0 ? items : [];
  const videoItems = rawItems.filter(
    (it) => (it.media_type === 'instagram' || it.media_type === 'youtube') && parseVideoUrl(it.video_url)
  );
  const photoItems = rawItems.filter(
    (it) => (!it.media_type || it.media_type === 'image') && !!it.image_url
  );
  const displayItems: GalleryItem[] =
    photoItems.length >= 3 ? photoItems : INSTAGRAM_CURATED_PIECES;

  const useMarquee = displayItems.length >= 4;
  const renderedItems = useMarquee ? [...displayItems, ...displayItems] : displayItems;

  const renderExhibit = (item: GalleryItem, index: number) => (
    <figure
      key={`${item.id}-${index}`}
      onClick={() => setSelectedItem(item)}
      className={`gallery-exhibit-card ${isDark ? 'gallery-exhibit-dark' : ''} ${useMarquee ? 'gallery-exhibit-marquee' : 'editorial-gallery-staggered'}`}
      data-cursor="AMPLIAR"
      role="button"
      tabIndex={0}
      aria-label={`Ampliar fotografía: ${item.title}`}
      onKeyDown={(e) => {
        if (e.key === 'Enter' || e.key === ' ') {
          e.preventDefault();
          setSelectedItem(item);
        }
      }}
    >
      <div className="gallery-exhibit-media">
        <img
          src={item.image_url ?? ''}
          alt={item.title}
          loading="lazy"
          className="gallery-card-img"
          style={item.id === 'ig-espejo-perfume' ? { objectPosition: '72% center' } : undefined}
        />
      </div>

      <figcaption
        className="gallery-exhibit-caption"
        style={isDark ? { borderBottomColor: 'var(--rule-dark)' } : undefined}
      >
        <div>
          <span
            className="folio-kicker"
            style={{
              color: isDark ? '#C7A36B' : 'var(--accent-copper-deep)',
              display: 'block',
              marginBottom: '4px',
            }}
          >
            FOTOGRAFÍA {String((index % displayItems.length) + 1).padStart(2, '0')}
          </span>
          <span
            className="serif-delicate"
            style={{
              fontSize: '1.38rem',
              fontWeight: 500,
              color: isDark ? '#F7F3EA' : '#171513',
              display: 'block',
              lineHeight: 1.2,
            }}
          >
            {item.title}
          </span>
        </div>

        <span
          className="folio-kicker"
          style={{
            color: isDark ? '#C8C0B2' : '#4D453D',
            display: 'inline-flex',
            alignItems: 'center',
            gap: '5px',
            flexShrink: 0,
          }}
        >
          <span>Ampliar</span>
          <ArrowRightIcon size={12} />
        </span>
      </figcaption>
    </figure>
  );

  return (
    <div style={{ position: 'relative', width: '100%' }}>
      {videoItems.length > 0 && (
        <div className={`media-video-grid${videoItems.length === 1 ? ' media-video-grid--single' : ''}`}>
          {videoItems.map((item, i) => (
            <MediaVideoCard key={item.id} item={item} index={i} />
          ))}
        </div>
      )}
      {useMarquee ? (
        <div style={{ position: 'relative', overflow: 'hidden', padding: '8px 0' }}>
          <div
            style={{
              position: 'absolute',
              top: 0,
              bottom: 0,
              left: 0,
              width: '72px',
              background: `linear-gradient(to right, ${isDark ? '#0B0B0D' : 'var(--ivory-bg)'} 20%, transparent 100%)`,
              zIndex: 10,
              pointerEvents: 'none',
            }}
          />
          <div
            style={{
              position: 'absolute',
              top: 0,
              bottom: 0,
              right: 0,
              width: '72px',
              background: `linear-gradient(to left, ${isDark ? '#0B0B0D' : 'var(--ivory-bg)'} 20%, transparent 100%)`,
              zIndex: 10,
              pointerEvents: 'none',
            }}
          />
          <div className="gallery-marquee-container">
            <div className="gallery-marquee-track">
              {renderedItems.map((item, index) => renderExhibit(item, index))}
            </div>
          </div>
        </div>
      ) : (
        <div className="editorial-gallery-grid">
          {renderedItems.map((item, index) => renderExhibit(item, index))}
        </div>
      )}

      {selectedItem &&
        typeof document !== 'undefined' &&
        createPortal(
          <div
            className="gallery-lightbox-backdrop"
            data-lenis-prevent="true"
            onClick={() => setSelectedItem(null)}
            role="dialog"
            aria-modal="true"
            aria-label={selectedItem.title}
          >
            <div
              className="gallery-lightbox-content"
              data-lenis-prevent="true"
              style={
                isDark
                  ? {
                      backgroundColor: '#121215',
                      color: '#F7F3EA',
                      borderColor: 'rgba(199, 163, 107, 0.34)',
                      maxHeight: '88vh',
                      overflowY: 'auto',
                      overscrollBehavior: 'contain',
                    }
                  : { maxHeight: '88vh', overflowY: 'auto', overscrollBehavior: 'contain' }
              }
              onClick={(e) => e.stopPropagation()}
            >
            <button
              type="button"
              onClick={() => setSelectedItem(null)}
              aria-label="Cerrar imagen"
              className="gallery-lightbox-close-btn"
            >
              <CloseIcon size={18} />
            </button>

            <div style={{ backgroundColor: '#0A0A0C' }}>
              <img
                src={selectedItem.image_url ?? ''}
                alt={selectedItem.title}
                style={{
                  width: '100%',
                  maxHeight: '72vh',
                  objectFit: 'contain',
                  display: 'block',
                }}
              />
            </div>

            <div
              style={{
                padding: '26px 30px',
                backgroundColor: isDark ? '#121215' : '#F9F6F0',
                color: isDark ? '#F7F3EA' : '#171513',
                borderTop: `1px solid ${isDark ? 'rgba(247, 243, 234, 0.14)' : 'rgba(23, 21, 19, 0.12)'}`,
                display: 'flex',
                flexDirection: 'column',
                gap: '6px',
              }}
            >
              <div style={{ display: 'flex', alignItems: 'center', justifyContent: 'space-between', gap: '12px' }}>
                <span className="folio-kicker" style={{ color: isDark ? '#C7A36B' : 'var(--accent-copper-deep)' }}>
                  Fotografía
                </span>
                <span style={{ fontSize: '0.74rem', color: isDark ? '#8E8679' : 'var(--ink-muted)' }}>
                  ESC o clic fuera para cerrar
                </span>
              </div>
              <h4
                className="serif-delicate"
                style={{
                  fontSize: '1.65rem',
                  fontWeight: 500,
                  margin: 0,
                  color: isDark ? '#F7F3EA' : '#171513',
                }}
              >
                {selectedItem.title}
              </h4>
              {selectedItem.description && (
                <p
                  className="montserrat-body"
                  style={{
                    fontSize: '0.94rem',
                    color: isDark ? '#C8C0B2' : '#4D453D',
                    margin: 0,
                    lineHeight: 1.65,
                  }}
                >
                  {selectedItem.description}
                </p>
              )}
              </div>
            </div>
          </div>,
          document.body
        )}
    </div>
  );
}
