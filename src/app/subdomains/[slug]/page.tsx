import Link from 'next/link';
import { notFound } from 'next/navigation';
import type { Metadata } from 'next';
import { BooksService } from '@/lib/supabase/books.service';
import { BookClubService } from '@/lib/supabase/modules.service';
import { Book } from '@/types/book';
import NewsletterNovedadesForm from '@/components/NewsletterNovedadesForm';
import BrandMonogram from '@/components/BrandMonogram';
import QrShareModal from '@/components/QrShareModal';
import EditorialReveal from '@/components/EditorialReveal';
import GiselleActReader from '@/components/GiselleActReader';
import Book3DStage from '@/components/Book3DStage';
import NoirAtmosphereCanvas from '@/components/NoirAtmosphereCanvas';
import { ArrowRightIcon } from '@/components/Icons';
import { getBookPurchaseInfo } from '@/lib/purchase';
import AddToCartButton from '@/components/AddToCartButton';
import ChristmasPriceNote from '@/components/ChristmasPriceNote';

// Revalidación periódica: el precio y los textos dependen de la fecha
export const revalidate = 60;

interface SubdomainPageProps {
  params: Promise<{
    slug: string;
  }>;
}

export async function generateMetadata({ params }: SubdomainPageProps): Promise<Metadata> {
  const { slug } = await params;
  let book: Book | null = null;

  try {
    book = await BooksService.getPublishedBookBySlug(slug);
  } catch {
    // Silencioso para fallback
  }

  const title = book?.title || (slug.toLowerCase() === 'giselle' ? 'Giselle' : slug);
  const description =
    book?.subtitle ||
    book?.hero_quote ||
    book?.synopsis?.slice(0, 160) ||
    'Novela oficial de Carmen Ibáñez.';
  const coverImage = book?.cover_url || '/images/giselle-oficial.jpg';

  const canonicalPath = `/${slug.toLowerCase()}`;

  return {
    title: `${title} — Novela de Carmen Ibáñez`,
    description,
    alternates: {
      canonical: canonicalPath,
    },
    openGraph: {
      title: `${title} — Novela de Carmen Ibáñez`,
      description,
      url: `https://carmenibanez.cl${canonicalPath}`,
      siteName: 'Carmen Ibáñez — Escritora',
      locale: 'es_CL',
      type: 'book',
      images: [
        {
          url: coverImage,
          alt: `${title} — Novela de Carmen Ibáñez`,
        },
      ],
    },
    twitter: {
      card: 'summary_large_image',
      title: `${title} — Novela de Carmen Ibáñez`,
      description,
      images: [coverImage],
    },
  };
}

export default async function BookSubdomainPage({ params }: SubdomainPageProps) {
  const { slug } = await params;
  let book: Book | null = null;

  try {
    book = await BooksService.getPublishedBookBySlug(slug);
  } catch (err) {
    console.warn(`[Subdomain] Error cargando libro '${slug}':`, err);
  }

  if (!book && slug.toLowerCase() === 'giselle') {
    book = {
      id: 'd9b1c720-3b6a-4f51-8b22-e7df12908f91',
      title: 'Giselle',
      slug: 'giselle',
      synopsis:
        'Giselle es una mujer de carácter fuerte que ha aprendido a utilizar su belleza para alcanzar la solvencia económica y el reconocimiento social. Goza del poder que ejerce sobre los hombres y se vale de artimañas para conseguir sus objetivos.\n\nDesea y abraza la libertad de vivir su sexualidad y tomar sus propias decisiones, pero, paradójicamente, las mentiras que sostienen su vida terminan condicionando esa misma libertad.\n\nJulieta enfrenta el desprecio de una sociedad que condena sus decisiones sin necesariamente comprender sus circunstancias.\n\nNorma, desde el amor, la abnegación y la entrega incondicional, responde a lo que la sociedad espera de una mujer, dejando de lado sus propios sueños.\n\nTres mujeres, tres maneras de enfrentar la vida y una sociedad que las juzga desde sus propios códigos morales.\n\n¿Cuánto de lo que decidimos responde realmente a nuestra libertad?',
      subtitle:
        'Tres mujeres, tres maneras de enfrentar la vida y una sociedad que las juzga desde sus propios códigos morales. Una novela psicológica inspirada en hechos reales.',
      hero_quote:
        '¿Puede una mujer ser libre cuando su libertad depende del poder que ejerce sobre otros?',
      status: 'published',
      cover_url: '/images/giselle-oficial.jpg',
      created_at: new Date().toISOString(),
      updated_at: new Date().toISOString(),
    };
  }

  if (!book) {
    notFound();
  }

  const isGiselle = slug.toLowerCase() === 'giselle';
  const coverImage = book.cover_url || '/images/giselle-oficial.jpg';
  const heroQuote =
    book.hero_quote ||
    (isGiselle
      ? '¿Puede una mujer ser libre cuando su libertad depende del poder que ejerce sobre otros?'
      : null);
  const subtitle =
    book.subtitle ||
    (isGiselle
      ? 'Tres mujeres, tres maneras de enfrentar la vida y una sociedad que las juzga desde sus propios códigos morales.'
      : null);
  const synopsis = book.synopsis;
  const purchase = getBookPurchaseInfo(book.title);

  let clubs: Awaited<ReturnType<typeof BookClubService.getAllClubs>> = [];
  try {
    clubs = await BookClubService.getAllClubs();
  } catch {
    // Fallback silencioso
  }
  const activeClub = clubs.find((c) => c.status === 'active') || clubs[0] || null;
  const clubHeading =
    activeClub?.name && !activeClub.name.toLowerCase().includes('club lectura giselle')
      ? activeClub.name
      : 'Club de lectura';
  const clubDescription =
    activeClub?.description &&
    !activeClub.description.toLowerCase().includes('reemplazar el texto actual')
      ? activeClub.description
      : 'Me gustaría que este club de lectura fuera un espacio de encuentro, conversación y debate, donde mis lectoras puedan expresar libremente sus opiniones y compartir sus distintas interpretaciones de mis novelas.\n\nMe interesa conocer qué emociones despiertan mis personajes, qué conductas cuestionan y en qué aspectos de sus historias logran reconocerse.\n\nNo espero que todas compartamos una misma opinión. Creo que la riqueza de la literatura también está en la diversidad de interpretaciones que puede generar una misma historia.\n\nLas invito a compartir sus experiencias, a debatir y, sobre todo, a disfrutar de la literatura.';

  return (
    <div style={{ minHeight: '100vh', display: 'flex', flexDirection: 'column', overflowX: 'clip', backgroundColor: '#09090B', color: '#F7F3EA' }}>
      {/* 1. BARRA SUPERIOR NOCTURNA CON LOGO TRANSPARENTE REAL */}
      <nav className="giselle-nav">
        <div className="giselle-nav-inner">
          <Link
            href="/"
            style={{
              display: 'inline-flex',
              alignItems: 'center',
              gap: '10px',
              color: '#F7F3EA',
              fontSize: 'var(--fs-body-sm)',
              fontWeight: 500,
              justifySelf: 'start',
            }}
            className="montserrat-body"
          >
            <BrandMonogram size={44} variant="raw" />
            <span>← Inicio</span>
          </Link>

          <span
            className="serif-delicate giselle-nav-brand"
            style={{
              fontSize: '1.5rem',
              fontStyle: 'italic',
              fontWeight: 500,
              color: '#E2C694',
            }}
          >
            {book.title}
          </span>

          <div className="giselle-nav-links" style={{ justifySelf: 'end' }}>
            <a
              href="#sinopsis"
              className="folio-kicker giselle-nav-anchor"
              style={{ color: '#C8C0B2' }}
            >
              Libreto
            </a>
            <a
              href="#avances"
              className="folio-kicker giselle-nav-anchor"
              style={{ color: '#C8C0B2' }}
            >
              Novedades
            </a>
            <AddToCartButton
              variant="nav"
              prefix="Comprar"
            />
          </div>
        </div>
      </nav>
      <div className="giselle-nav-spacer" aria-hidden="true" />

      {/* 2. HERO ESCÉNICO NOCTURNO (TELÓN 16:9 + PARTÍCULAS CANVAS + LIBRO 3D INTERACTIVO) */}
      <section data-cinema-section="true" data-cinema-hero="true" className="cinema-hero-stage" style={{ padding: '48px 24px 68px', width: '100%' }}>
        <div
          className="cinema-hero-backdrop"
          style={{ backgroundImage: "url('/images/atmosfera-espejo-hd.jpg')" }}
          aria-hidden="true"
        />
        <div className="cinema-hero-vignette" aria-hidden="true" />
        <NoirAtmosphereCanvas intensity="cinema" />

        <div style={{ position: 'relative', zIndex: 2, maxWidth: '1220px', margin: '0 auto' }}>
          <div className="giselle-hero-grid">
            <div style={{ display: 'flex', flexDirection: 'column', alignItems: 'center', position: 'relative' }}>
              <Book3DStage
                coverUrl={coverImage}
                title={book.title}
                author="Carmen Ibáñez"
              />
              <span
                className="folio-kicker desktop-only-hint"
                style={{ color: 'var(--text-muted)', marginTop: '18px', fontSize: '0.68rem' }}
              >
                Objeto interactivo · Mueve el cursor
              </span>
              <span
                className="folio-kicker mobile-only-hint"
                style={{ color: 'var(--text-muted)', marginTop: '18px', fontSize: '0.68rem' }}
              >
                Objeto interactivo · Arrastra el libro
              </span>
            </div>

            <div>
              <div style={{ display: 'flex', alignItems: 'center', gap: '12px', marginBottom: '20px' }}>
                <span style={{ display: 'inline-block', width: '28px', height: '1px', backgroundColor: '#C7A36B' }} />
                <span className="folio-kicker" style={{ color: '#E2C694' }}>
                  Novela · Narrativa psicológica
                </span>
              </div>

              <h1
                className="serif-delicate"
                style={{
                  fontSize: 'clamp(3.6rem, 6.8vw, 5.8rem)',
                  fontWeight: 500,
                  fontStyle: 'italic',
                  lineHeight: 0.96,
                  marginBottom: '14px',
                  color: '#F7F3EA',
                }}
              >
                {book.title}
              </h1>

              <p
                className="montserrat-body"
                style={{
                  fontSize: 'var(--fs-body)',
                  color: '#C7A36B',
                  letterSpacing: '0.06em',
                  textTransform: 'uppercase',
                  marginBottom: '28px',
                }}
              >
                Carmen Ibáñez · Ya disponible desde el 7 de diciembre de 2026
              </p>

              {heroQuote && (
                <blockquote
                  style={{
                    borderLeft: '1.5px solid #C7A36B',
                    paddingLeft: '20px',
                    marginBottom: '24px',
                  }}
                >
                  <p
                    className="serif-delicate"
                    style={{
                      fontSize: '1.52rem',
                      fontStyle: 'italic',
                      color: '#F7F3EA',
                      lineHeight: 1.4,
                      margin: 0,
                    }}
                  >
                    &ldquo;{heroQuote}&rdquo;
                  </p>
                </blockquote>
              )}

              {subtitle && (
                <p
                  className="montserrat-body"
                  style={{
                    fontSize: 'var(--fs-body)',
                    lineHeight: 1.82,
                    color: '#D5CEC0',
                    marginBottom: '34px',
                    maxWidth: '50ch',
                  }}
                >
                  {subtitle}
                </p>
              )}

              <div className="cta-row-inline" style={{ marginBottom: '18px' }}>
                <AddToCartButton
                  variant="ivory"
                  prefix="Comprar ejemplar"
                />
                <a href="#sinopsis" className="btn-dark-outline" data-cursor="LEER">
                  <span>Entrar al libreto</span>
                  <ArrowRightIcon size={15} />
                </a>
              </div>

              <p className="montserrat-body" style={{ fontSize: 'var(--fs-body-sm)', color: 'var(--text-muted)', margin: '0 0 18px' }}>
                {purchase.helperText}
              </p>

              <ChristmasPriceNote tone="dark" size="full" className="christmas-note-spaced" />

              <p className="montserrat-body" style={{ fontSize: 'var(--fs-body-sm)', margin: '0 0 24px' }}>
                <a href="/#lanzamiento" style={{ color: '#E2C694', textDecoration: 'underline', textUnderlineOffset: '3px' }}>
                  Mira cómo fue el lanzamiento de «Giselle»
                </a>
              </p>

              {/* Sello editorial de procedencia */}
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
            </div>
          </div>
        </div>
      </section>

      {/* 3. LIBRETO NOCTURNO POR ACTOS (SINOPSIS + CAPÍTULO VII + 3 EJES) */}
      <section id="sinopsis" data-cinema-section="true" className="editorial-band-dark" style={{ padding: '68px 24px', borderTop: '1px solid var(--rule-dark)', scrollMarginTop: '78px' }}>
        <div style={{ maxWidth: '1080px', margin: '0 auto' }}>
          <div className="folio-header folio-header-dark">
            <span className="folio-header-index">01 / Libreto de la obra</span>
            <span className="folio-header-meta">Lectura nocturna</span>
          </div>

          <EditorialReveal>
            <GiselleActReader bookTitle={book.title} synopsis={synopsis} />
          </EditorialReveal>

          <EditorialReveal delayMs={100}>
            <div style={{ marginTop: '64px', borderTop: '1px solid var(--rule-dark)', paddingTop: '44px' }}>
              <span className="folio-kicker" style={{ color: '#C7A36B', display: 'block', marginBottom: '26px' }}>
                Temáticas centrales de {book.title}
              </span>

              <div className="giselle-themes-list">
                {[
                  {
                    num: '01',
                    title: 'La libertad femenina',
                    desc: 'Giselle ejerce su libertad sexual y su libertad de actuar, pero ambas están condicionadas por las mentiras que debe sostener para encajar en el mundo al que desea pertenecer. Paradójicamente, su libertad acaba cuando comienza su deseo de ascender socialmente.',
                  },
                  {
                    num: '02',
                    title: 'La belleza como instrumento de poder',
                    desc: 'Giselle utiliza la belleza a su favor, convirtiéndola en un instrumento de poder sobre los hombres. Sin embargo, ese mismo recurso termina condicionándola, pues con sus actos perpetúa tanto la dependencia económica respecto del hombre como los cánones de belleza impuestos por la sociedad.',
                  },
                  {
                    num: '03',
                    title: 'La dependencia afectiva y económica',
                    desc: 'Aún hoy encontramos mujeres que mantienen relaciones de pareja únicamente por la dependencia económica. Un condicionamiento que limita su autonomía y las lleva a tomar decisiones cuyas consecuencias no solo las afectan a ellas, sino también a sus hijos.',
                  },
                  {
                    num: '04',
                    title: 'La moral y el juicio social',
                    desc: 'El juicio social al que es sometida una mujer dista mucho del que enfrenta un hombre ante una misma conducta. El machismo está presente en ambos sexos, pues responde a patrones culturales que hemos aprendido y perpetuado como sociedad. Sin embargo, hoy las mujeres cuestionamos cada vez más los criterios morales bajo los cuales hemos sido juzgadas.',
                  },
                  {
                    num: '05',
                    title: 'Las decisiones y sus consecuencias',
                    desc: 'Me cuesta atribuir responsabilidades individuales sin considerar las circunstancias personales, económicas y culturales que, de alguna forma, moldean nuestras decisiones. Sin embargo, creo que comprender las decisiones de una persona a partir de su historia de vida no necesariamente justifica sus actos.',
                  },
                ].map((axis) => (
                  <div key={axis.num} className="giselle-theme-item">
                    <span className="folio-kicker" style={{ color: '#C7A36B' }}>
                      {axis.num}
                    </span>
                    <div>
                      <p className="serif-delicate" style={{ fontSize: '1.42rem', fontWeight: 500, color: '#F7F3EA', marginBottom: '8px' }}>
                        {axis.title}
                      </p>
                      <p className="montserrat-body" style={{ fontSize: 'var(--fs-body)', color: '#C8C0B2', lineHeight: 1.76, margin: 0 }}>
                        {axis.desc}
                      </p>
                    </div>
                  </div>
                ))}
              </div>
            </div>
          </EditorialReveal>
        </div>
      </section>

      {/* 4. CLUB DE LECTURA Y COMUNIDAD (CIERRE NOCTURNO COHERENTE) */}
      <section id="avances" data-cinema-section="true" className="editorial-darkroom-band" style={{ padding: '68px 24px', width: '100%', scrollMarginTop: '78px' }}>
        <div style={{ maxWidth: '1080px', margin: '0 auto' }}>
          <div className="folio-header folio-header-dark">
            <span className="folio-header-index">02 / Comunidad</span>
            <span className="folio-header-meta">Encuentro y conversación</span>
          </div>

          <EditorialReveal>
            <div id="club-lectura" className="giselle-club-grid">
              <div>
                <h2
                  data-type-reveal="true"
                  className="serif-delicate"
                  style={{
                    fontSize: 'clamp(2.3rem, 4vw, 3.2rem)',
                    fontWeight: 500,
                    color: '#F7F3EA',
                    marginBottom: '16px',
                    lineHeight: 1.12,
                  }}
                >
                  {clubHeading}
                </h2>
                <p
                  className="montserrat-body"
                  style={{
                    fontSize: 'var(--fs-body)',
                    color: '#C8C0B2',
                    lineHeight: 1.84,
                    marginBottom: '22px',
                    maxWidth: '54ch',
                    whiteSpace: 'pre-line',
                  }}
                >
                  {clubDescription}
                </p>
                <p className="folio-kicker" style={{ color: '#C7A36B', margin: 0 }}>
                  Espacio abierto de lectoras · Carmen Ibáñez
                </p>
              </div>

              <NewsletterNovedadesForm bookTitle={book.title} theme="dark" />
            </div>
          </EditorialReveal>
        </div>
      </section>

      {/* 5. FOOTER NOCTURNO CON LOGO DORADO TRANSPARENTE */}
      <footer
        style={{
          marginTop: 'auto',
          backgroundColor: '#070709',
          color: '#F7F3EA',
          padding: '64px 24px 38px',
          borderTop: '1px solid var(--rule-dark)',
          position: 'relative',
          zIndex: 25,
          boxShadow: '0 -28px 68px rgba(0, 0, 0, 0.55)',
        }}
      >
        <div
          style={{
            maxWidth: '1220px',
            margin: '0 auto',
            display: 'flex',
            flexDirection: 'column',
            alignItems: 'center',
            textAlign: 'center',
          }}
        >
          <BrandMonogram size={80} variant="raw" />

          <span
            className="serif-delicate"
            style={{
              fontSize: '1.9rem',
              fontStyle: 'italic',
              fontWeight: 500,
              color: '#F7F3EA',
              marginTop: '12px',
              marginBottom: '4px',
            }}
          >
            {book.title}
          </span>

          <p
            className="montserrat-body"
            style={{
              fontSize: 'var(--fs-body-sm)',
              color: '#C7A36B',
              letterSpacing: '0.08em',
              textTransform: 'uppercase',
              marginBottom: '26px',
            }}
          >
            Una novela de Carmen Ibáñez
          </p>

          <div style={{ display: 'flex', flexWrap: 'wrap', justifyContent: 'center', gap: '24px', alignItems: 'center', marginBottom: '28px' }}>
            <Link
              href="/"
              className="montserrat-body petrol-footer-link"
              style={{
                borderBottom: '1px solid rgba(200, 192, 178, 0.35)',
                paddingBottom: '4px',
                whiteSpace: 'nowrap',
              }}
            >
              ← Regresar a carmenibanez.cl
            </Link>
            <Link
              href="/terminos"
              className="montserrat-body petrol-footer-link"
            >
              Términos y envíos
            </Link>
            <QrShareModal variant="dark" />
          </div>

          <div
            style={{
              width: '100%',
              height: '1px',
              backgroundColor: 'var(--rule-dark)',
              marginBottom: '22px',
            }}
          />

          <p className="montserrat-body" style={{ fontSize: 'var(--fs-body-sm)', color: '#A89F91', margin: 0 }}>
            © 2026 Carmen Ibáñez · Micro-sitio literario de {book.title}.
          </p>
        </div>
      </footer>
    </div>
  );
}
