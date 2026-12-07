'use client';

import React, { useState } from 'react';
import { GalleryItem } from '@/types/entities';
import { parseVideoUrl } from '@/lib/video-embed';

interface MediaVideoCardProps {
  item: GalleryItem;
  index: number;
}

/**
 * Tarjeta de video por enlace (Instagram / YouTube).
 * Muestra un póster con botón «Ver video»; el iframe (sin scripts de terceros)
 * se carga solo al hacer clic, para no penalizar el rendimiento ni la privacidad.
 */
export default function MediaVideoCard({ item, index }: MediaVideoCardProps) {
  const [playing, setPlaying] = useState(false);
  const video = parseVideoUrl(item.video_url);
  if (!video) return null;

  const providerLabel = video.provider === 'instagram' ? 'Instagram' : 'YouTube';
  const iframeTitle = `Video de ${providerLabel}: ${item.title}`;

  return (
    <figure className="media-video-card">
      <div className={`media-video-frame ${video.vertical ? 'media-video-vertical' : 'media-video-wide'}`}>
        {playing ? (
          <iframe
            src={video.embedUrl}
            title={iframeTitle}
            loading="lazy"
            allow="encrypted-media; picture-in-picture; fullscreen"
            referrerPolicy="strict-origin-when-cross-origin"
            sandbox="allow-scripts allow-same-origin allow-popups allow-popups-to-escape-sandbox allow-presentation"
            className="media-video-iframe"
          />
        ) : (
          <button
            type="button"
            className="media-video-poster"
            onClick={() => setPlaying(true)}
            aria-label={`Ver video: ${item.title} (${providerLabel})`}
            data-cursor="VER"
          >
            {item.image_url && (
              // eslint-disable-next-line @next/next/no-img-element
              <img src={item.image_url} alt="" loading="lazy" className="media-video-thumb" />
            )}
            <span className="media-video-play">
              <svg width="18" height="18" viewBox="0 0 24 24" aria-hidden="true" fill="currentColor">
                <path d="M8 5v14l11-7z" />
              </svg>
              <span className="folio-kicker">Ver video</span>
            </span>
          </button>
        )}
      </div>

      <figcaption className="media-video-caption">
        <span className="folio-kicker" style={{ color: '#C7A36B', display: 'block', marginBottom: '4px' }}>
          Video {String(index + 1).padStart(2, '0')} · {providerLabel}
        </span>
        <span
          className="serif-delicate"
          style={{ fontSize: '1.38rem', fontWeight: 500, color: '#F7F3EA', display: 'block', lineHeight: 1.2 }}
        >
          {item.title}
        </span>
        {item.description && (
          <span
            className="montserrat-body"
            style={{ fontSize: 'var(--fs-body-sm)', color: 'var(--text-secondary)', display: 'block', marginTop: '6px', lineHeight: 1.6 }}
          >
            {item.description}
          </span>
        )}
        <a
          href={video.canonicalUrl}
          target="_blank"
          rel="noopener noreferrer"
          className="folio-kicker media-video-link"
        >
          Ver en {providerLabel}
          <span className="sr-only"> (se abre en una pestaña nueva)</span>
        </a>
      </figcaption>
    </figure>
  );
}
