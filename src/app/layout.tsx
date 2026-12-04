import type { Metadata } from 'next';
import './globals.css';
import ReadingProgress from '@/components/ReadingProgress';
import SmoothExperienceProvider from '@/components/SmoothExperienceProvider';
import { CartProvider } from '@/components/CartProvider';
import CartDrawer from '@/components/CartDrawer';

const SITE_URL = 'https://carmenibanez.cl';

export const metadata: Metadata = {
  title: {
    template: '%s | Carmen Ibáñez',
    default: 'Carmen Ibáñez — Escritora chilena · Autora de Giselle',
  },
  description:
    'Sitio oficial de Carmen Ibáñez, escritora chilena de narrativa psicológica y autora de la novela «Giselle». Lanzamiento oficial 7 de diciembre de 2026.',
  keywords: [
    'Carmen Ibáñez',
    'Carmen Ibañez',
    'Carmen Ibáñez escritora',
    'Giselle novela',
    'Carmen Ibáñez Giselle',
    'escritora chilena',
    'narrativa psicológica',
    'Antonia novela',
  ],
  authors: [{ name: 'Carmen Ibáñez', url: SITE_URL }],
  metadataBase: new URL(SITE_URL),
  alternates: {
    canonical: '/',
  },
  openGraph: {
    title: 'Carmen Ibáñez — Escritora chilena · Autora de Giselle',
    description:
      'Conoce la obra de Carmen Ibáñez, escritora chilena de narrativa psicológica. Novela «Giselle» disponible desde el 7 de diciembre.',
    url: SITE_URL,
    siteName: 'Carmen Ibáñez — Escritora',
    locale: 'es_CL',
    type: 'website',
    images: [
      {
        url: '/images/giselle-portada.png',
        width: 1200,
        height: 1500,
        alt: 'Carmen Ibáñez — Escritora chilena, autora de Giselle',
      },
    ],
  },
  twitter: {
    card: 'summary_large_image',
    title: 'Carmen Ibáñez — Escritora chilena · Autora de Giselle',
    description:
      'Sitio oficial de Carmen Ibáñez, escritora chilena de narrativa psicológica y autora de la novela «Giselle».',
    images: ['/images/giselle-portada.png'],
  },
};

export default function RootLayout({
  children,
}: {
  children: React.ReactNode;
}) {
  const structuredData = {
    '@context': 'https://schema.org',
    '@graph': [
      {
        '@type': 'WebSite',
        '@id': `${SITE_URL}/#website`,
        url: SITE_URL,
        name: 'Carmen Ibáñez',
        alternateName: ['Carmen Ibañez', 'Carmen Ibáñez Escritora'],
        inLanguage: 'es-CL',
        publisher: {
          '@id': `${SITE_URL}/#person`,
        },
      },
      {
        '@type': 'Person',
        '@id': `${SITE_URL}/#person`,
        name: 'Carmen Ibáñez',
        alternateName: ['Carmen Ibañez', 'Ángela del Carmen Soto Ibáñez', 'Carmen Ibáñez Escritora'],
        url: SITE_URL,
        image: `${SITE_URL}/images/giselle-portada.png`,
        jobTitle: 'Escritora',
        nationality: {
          '@type': 'Country',
          name: 'Chile',
        },
        description:
          'Escritora chilena de narrativa psicológica y autora de la novela «Giselle».',
        sameAs: [
          'https://www.instagram.com/carmenibaez22',
          'https://www.threads.com/@carmenibaez22',
          'https://www.linkedin.com/in/angela-soto-ib%C3%B1aez-27a86698',
        ],
      },
      {
        '@type': 'Book',
        '@id': `${SITE_URL}/giselle#book`,
        name: 'Giselle',
        author: {
          '@id': `${SITE_URL}/#person`,
        },
        genre: 'Narrativa psicológica',
        inLanguage: 'es',
        url: `${SITE_URL}/giselle`,
        image: `${SITE_URL}/images/giselle-oficial.jpg`,
        datePublished: '2026-12-07',
        offers: {
          '@type': 'Offer',
          price: '19990',
          priceCurrency: 'CLP',
          availability: 'https://schema.org/PreOrder',
          url: `${SITE_URL}/giselle`,
        },
      },
      {
        '@type': 'Event',
        name: 'Lanzamiento oficial de la novela «Giselle» — Carmen Ibáñez',
        startDate: '2026-12-07',
        eventStatus: 'https://schema.org/EventScheduled',
        eventAttendanceMode: 'https://schema.org/OfflineEventAttendanceMode',
        location: {
          '@type': 'Place',
          name: 'Santiago, Chile',
          address: {
            '@type': 'PostalAddress',
            addressLocality: 'Santiago',
            addressCountry: 'CL',
          },
        },
        organizer: {
          '@id': `${SITE_URL}/#person`,
        },
        about: {
          '@id': `${SITE_URL}/giselle#book`,
        },
      },
    ],
  };

  return (
    <html lang="es">
      <body>
        <ReadingProgress />
        <script
          type="application/ld+json"
          dangerouslySetInnerHTML={{
            __html: JSON.stringify(structuredData).replace(/</g, '\\u003c'),
          }}
        />
        <div style={{ display: 'flex', flexDirection: 'column', minHeight: '100vh' }}>
          <CartProvider>
            <SmoothExperienceProvider>{children}</SmoothExperienceProvider>
            <CartDrawer />
          </CartProvider>
        </div>
      </body>
    </html>
  );
}
