import React from 'react';

interface BrandMonogramProps {
  size?: number;
  className?: string;
  variant?: 'raw' | 'medallion';
}

/**
 * Logo oficial real de Carmen Ibáñez (/images/logo-ci-clean.png) con fondo transparente puro.
 */
export default function BrandMonogram({
  size = 46,
  className = '',
  variant = 'raw',
}: BrandMonogramProps) {
  if (variant === 'medallion') {
    return (
      <span
        className={className}
        style={{
          display: 'inline-flex',
          alignItems: 'center',
          justifyContent: 'center',
          width: `${size}px`,
          height: `${size}px`,
          borderRadius: '50%',
          backgroundColor: '#FAF5EC',
          border: '1px solid rgba(201, 160, 99, 0.55)',
          padding: `${Math.max(4, Math.round(size * 0.09))}px`,
          flexShrink: 0,
          overflow: 'hidden',
        }}
      >
        <img
          src="/images/logo-ci-clean.png"
          alt="Monograma oficial Carmen Ibáñez"
          style={{ width: '100%', height: '100%', objectFit: 'contain', display: 'block' }}
        />
      </span>
    );
  }

  return (
    <img
      src="/images/logo-ci-clean.png"
      alt="Monograma oficial Carmen Ibáñez"
      width={size}
      height={size}
      className={className}
      style={{
        width: `${size}px`,
        height: `${size}px`,
        objectFit: 'contain',
        display: 'block',
        flexShrink: 0,
      }}
    />
  );
}
