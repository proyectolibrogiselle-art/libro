import ContactForm from '@/components/ContactForm';
import Link from 'next/link';
import HeaderNav from '@/components/HeaderNav';
import { BooksService } from '@/lib/supabase/books.service';
import { AuthorsService, EventsService, GalleryService, NewsService } from '@/lib/supabase/modules.service';
import { Book } from '@/types/book';
import { Author, EventItem, GalleryItem, News } from '@/types/entities';
import PublicationsCarousel from '@/components/PublicationsCarousel';
import GalleryMarquee from '@/components/GalleryMarquee';
import NewsSection from '@/components/NewsSection';
import BrandMonogram from '@/components/BrandMonogram';
import EditorialReveal from '@/components/EditorialReveal';
import NoirAtmosphereCanvas from '@/components/NoirAtmosphereCanvas';
import ParallaxFrame from '@/components/ParallaxFrame';
import AuthorPoetics from '@/components/AuthorPoetics';
import AuthorBio from '@/components/AuthorBio';
import QrShareModal from '@/components/QrShareModal';
import AddToCartButton from '@/components/AddToCartButton';
import ChristmasPriceNote from '@/components/ChristmasPriceNote';
import NewYearSection from '@/components/NewYearSection';
import LaunchVideo from '@/components/LaunchVideo';
import InterviewVideo from '@/components/InterviewVideo';
import { isSafeHttpUrl } from '@/schemas/url';
import {
  PinIcon,
  ArrowRightIcon,
} from '@/components/Icons';

// Revalidación periódica (ISR)
export const revalidate = 60;

export default async function HomePage() {
  let author: Author | null = null;
  let books: Book[] = [];
  let newsList: News[] = [];
  let eventsList: EventItem[] = [];
  let galleryList: GalleryItem[] = [];

  try {
    author = await AuthorsService.getPrimaryAuthor();
  } catch (err) {
    console.warn('Conexión con Supabase (autores) en curso, usando fallback:', err);
  }

  try {
    books = await BooksService.getPublishedBooks();
  } catch (err) {
    console.warn('Conexión con Supabase (libros) en curso, usando fallback:', err);
  }

  try {
    newsList = await NewsService.getAllNews();
  } catch (err) {
    console.warn('Conexión con Supabase (noticias) en curso, usando fallback:', err);
  }

  try {
    eventsList = await EventsService.getUpcomingEvents();
  } catch (err) {
    console.warn('Conexión con Supabase (eventos) en curso, usando fallback:', err);
  }

  try {
    galleryList = await GalleryService.getItemsByCategory();
  } catch (err) {
    console.warn('Conexión con Supabase (galería) en curso, usando fallback:', err);
  }

  const displayBooks: Book[] = books.length > 0 ? books : [
    {
      id: 'd9b1c720-3b6a-4f51-8b22-e7df12908f91',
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
    },
  ];

  const displayEvents: EventItem[] = eventsList.length > 0 ? eventsList : [
    {
      id: 'evento-lanzamiento-2026',
      title: 'Lanzamiento oficial de la novela «Giselle»',
      description:
        'Presentación oficial de la primera novela de Carmen Ibáñez, realizada de 19:00 a 22:00 horas en una noche íntima con invitación. Gracias a quienes nos acompañaron.',
      event_date: '2026-12-07T19:00:00-03:00',
      location: 'Auditorio Torre 2, nivel -1 · Av. Apoquindo 4800, Las Condes, Santiago',
      registration_url: '#contacto',
      image_url: '/images/autora-agenda-hd.jpg',
      created_at: new Date().toISOString(),
      updated_at: new Date().toISOString(),
    },
  ];

  const fallbackNews: News[] = [
    {
      id: 'news-lanzamiento-dic',
      title: 'Giselle ya está disponible: así fue su presentación el 7 de diciembre',
      slug: 'presentacion-giselle-7-diciembre',
      content:
        'El 7 de diciembre, de 19:00 a 22:00 horas, presenté Giselle, mi primera novela psicológica, en el Auditorio Torre 2 (Av. Apoquindo 4800, Las Condes). Gracias a quienes llegaron a compartir esa noche: Giselle ya está disponible en su edición impresa.',
      image_url: null,
      published_at: '2026-11-26T12:00:00Z',
      created_at: '2026-11-26T12:00:00Z',
      updated_at: '2026-11-26T12:00:00Z',
    },
  ];

  const displayNews: News[] = newsList.length > 0 ? newsList : fallbackNews;

  const displayGallery: GalleryItem[] = galleryList.length > 0 ? galleryList : [
    {
      id: 'gal-1',
      title: 'Carmen Ibáñez — Retrato oficial',
      description: 'Sesión editorial de presentación de la autora.',
      image_url: '/images/giselle-portada.png',
      category: 'Inspiración',
      created_at: new Date().toISOString(),
      updated_at: new Date().toISOString(),
    },
    {
      id: 'gal-2',
      title: 'Edición oficial «Giselle»',
      description: 'Portada de la obra debut de Carmen Ibáñez.',
      image_url: '/images/giselle-oficial.jpg',
      category: 'Eventos',
      created_at: new Date().toISOString(),
      updated_at: new Date().toISOString(),
    },
  ];

  // Retrato B/N editado para Hero; fotografía de estudio limpia del lanzamiento en Agenda
  const heroArtPortrait = '/images/hero-carmen-bw.jpg';
  const launchPortrait = '/images/autora-agenda-hd.jpg';
  const authorName = (author?.name || 'Carmen Ibáñez').trim();
  const nameParts = authorName.split(/\s+/);
  const authorFirst = nameParts.length > 1 ? nameParts.slice(0, -1).join(' ') : authorName;
  const authorLast = nameParts.length > 1 ? nameParts[nameParts.length - 1] : '';
  const nowMs = Date.now();

  return (
    <div style={{ minHeight: '100vh', display: 'flex', flexDirection: 'column', position: 'relative' }}>
      {/* 1. NAVEGACIÓN PRINCIPAL */}
      <HeaderNav />

      {/* 2. HERO ARQUITECTÓNICO ASIMÉTRICO + ATMÓSFERA EN CANVAS */}
      <section
        id="inicio"
        data-cinema-section="true"
        data-cinema-hero="true"
        className="editorial-band-dark"
        style={{ padding: '0 28px', width: '100%', overflow: 'hidden' }}
      >
        <NoirAtmosphereCanvas intensity="subtle" />
        <div style={{ maxWidth: '1220px', margin: '0 auto', position: 'relative', zIndex: 2 }}>
          <div className="hero-editorial-container">
            <div style={{ display: 'flex', flexDirection: 'column', justifyContent: 'center' }}>
              <div style={{ display: 'flex', alignItems: 'center', gap: '14px', marginBottom: '22px' }}>
                <span style={{ display: 'inline-block', width: '28px', height: '1px', backgroundColor: 'var(--accent-platinum)' }} />
                <span className="folio-kicker" style={{ color: 'var(--accent-platinum)' }}>
                  Autora chilena · Narrativa psicológica
                </span>
              </div>

              <h1
                className="serif-delicate"
                style={{
                  fontSize: 'clamp(3.3rem, 6.2vw, 5.4rem)',
                  fontWeight: 500,
                  lineHeight: 0.98,
                  marginBottom: '18px',
                  color: '#F7F3EA',
                }}
              >
                {authorFirst}{' '}
                {authorLast && <em style={{ fontStyle: 'italic', color: '#E2C694' }}>{authorLast}</em>}
              </h1>

              <p
                className="serif-delicate"
                style={{
                  fontSize: 'clamp(1.4rem, 2.2vw, 1.95rem)',
                  fontStyle: 'italic',
                  color: 'var(--accent-platinum-bright)',
                  lineHeight: 1.35,
                  marginBottom: '22px',
                  fontWeight: 400,
                }}
              >
                &ldquo;Escribo sobre vidas reales.&rdquo;
              </p>

              <p
                className="montserrat-body"
                style={{
                  fontSize: 'var(--fs-body)',
                  lineHeight: 1.82,
                  color: 'var(--text-secondary)',
                  maxWidth: '48ch',
                  marginBottom: '34px',
                }}
              >
                Con mis novelas transitarán por un túnel de emociones. No escribo novelas rosas y no esperen finales perfectos.
              </p>

              {/* Acciones alineadas en horizontal con imán sutil */}
              <div className="cta-row-inline" style={{ marginBottom: '22px' }}>
                <AddToCartButton
                  variant="copper"
                  prefix="Comprar «Giselle»"
                />
                <Link href="/giselle" className="btn-platinum-outline" data-cursor="EXPLORAR">
                  <span>Explorar la novela</span>
                  <ArrowRightIcon size={15} />
                </Link>
              </div>

              <ChristmasPriceNote tone="dark" size="compact" className="christmas-note-hero" />

              {/* Pie arquitectónico de metadatos */}
              <div
                style={{
                  display: 'flex',
                  flexWrap: 'wrap',
                  gap: '16px 36px',
                  paddingTop: '20px',
                  borderTop: '1px solid var(--rule-dark)',
                }}
              >
                <div>
                  <span className="folio-kicker" style={{ display: 'block', color: 'var(--text-muted)', marginBottom: '2px' }}>
                    Ya disponible
                  </span>
                  <span className="montserrat-body" style={{ fontSize: 'var(--fs-body-sm)', color: '#F7F3EA' }}>
                    Desde el 07 Dic 2026
                  </span>
                </div>
                <div>
                  <span className="folio-kicker" style={{ display: 'block', color: 'var(--text-muted)', marginBottom: '2px' }}>
                    Lugar
                  </span>
                  <span className="montserrat-body" style={{ fontSize: 'var(--fs-body-sm)', color: '#F7F3EA' }}>
                    Santiago, Chile
                  </span>
                </div>
                <div>
                  <span className="folio-kicker" style={{ display: 'block', color: 'var(--text-muted)', marginBottom: '2px' }}>
                    Obra debut
                  </span>
                  <span className="montserrat-body" style={{ fontSize: 'var(--fs-body-sm)', color: '#F7F3EA' }}>
                    Giselle (Primera edición)
                  </span>
                </div>
              </div>
            </div>

            {/* Fotografía artística B/N con parallax GSAP y marginalia vertical */}
            <div style={{ display: 'flex', justifyContent: 'center', alignItems: 'center', gap: '20px' }}>
              <div className="portrait-editorial-wrap" data-cursor="CARMEN">
                <ParallaxFrame speed={5} className="portrait-editorial-frame">
                  <img
                    src={heroArtPortrait}
                    alt={`${author?.name || 'Carmen Ibáñez'} — Retrato editorial en blanco y negro`}
                    className="portrait-editorial-img cinema-ken-burns"
                  />
                </ParallaxFrame>
              </div>
              <span className="editorial-vertical-tag" aria-hidden="true">
                MONOGRAFÍA · VOL. I · CHILE 2026
              </span>
            </div>
          </div>
        </div>
      </section>

      {/* 2b. VIDEO DEL LANZAMIENTO (destacado, justo bajo el hero) */}
      <LaunchVideo />
      <NewYearSection />

      {/* 3. 01 / LA AUTORA — GRILLA SUIZA SOBRE PAPEL ALGODÓN */}
      <section id="la-autora" data-cinema-section="true" className="editorial-band-ivory" style={{ padding: '68px 28px' }}>
        <div style={{ maxWidth: '1220px', margin: '0 auto' }}>
          <div className="folio-header">
            <span className="folio-header-index">01 / Semblanza literaria</span>
            <span className="folio-header-meta">Identidad y oficio de escribir</span>
          </div>

          <EditorialReveal>
            <div className="editorial-author-spread">
            <div>
              <h2
                data-type-reveal="true"
                className="serif-delicate"
                style={{
                  fontSize: 'clamp(2.5rem, 4.2vw, 3.6rem)',
                  fontWeight: 500,
                  lineHeight: 1.06,
                  color: '#171513',
                  marginBottom: '12px',
                }}
              >
                Sobre <em style={{ fontStyle: 'italic', color: 'var(--accent-copper-deep)' }}>Carmen Ibáñez</em>
              </h2>
              <p
                className="montserrat-body"
                style={{
                  fontSize: 'var(--fs-body)',
                  color: 'var(--ink-muted)',
                  marginBottom: '32px',
                  maxWidth: '42ch',
                  lineHeight: 1.7,
                }}
              >
                Carmen Ibáñez es más que mi seudónimo. Es una identidad, un proyecto literario y una apuesta por la independencia creativa.
              </p>

              <AuthorPoetics />
            </div>

            <div className="editorial-author-prose">
              <AuthorBio
                text={author?.bio_long ||
                  'Carmen Ibáñez es una parte de mí, una parte muy importante de mi identidad. Escogí mi segundo nombre y mi segundo apellido porque tanto mi infancia como mi vida han estado profundamente ligadas a mi familia materna. Y precisamente mi primera novela, «Giselle», forma parte de esa historia familiar.\n\nEl arte ha sido parte de mi vida desde que tengo uso de razón. Durante gran parte de mi educación secundaria participé en el taller de teatro, donde, además de actuar, colaboraba en la creación de los libretos. Más adelante estudié teatro y allí pude experimentar, crear y dejar volar mi imaginación.\n\nFinalmente, decidí realizar cursos de literatura para adquirir herramientas que me permitieran desarrollar de manera más profesional el oficio de escribir.\n\nEscribir es una forma de expresar y dar forma a mis ideas. No es fácil hacerlo, porque, de cierta manera, entregas al lector una parte muy personal de ti.\n\nMe interesa explorar la psicología de mis personajes, especialmente la de las mujeres. Primero, porque es un mundo al que pertenezco y, segundo, porque en él se encierran tantas preguntas cuyas respuestas muchas veces debemos medir para poder encajar en la sociedad.\n\nConstruyo mis personajes femeninos explorando los distintos escenarios que conforman su mundo, desde mis conocimientos y mis propias experiencias. Y, sobre todo, escribo con una prosa sencilla y libre.\n\nEscribo sobre vidas reales.\n\nLo que busco es que mis lectoras disfruten, gocen y sufran cada página. Con mis novelas transitarán por un túnel de emociones. No escribo novelas rosas y no esperen finales perfectos.\n\nSolo espero que cada una de ellas rescate aquello que le pertenezca dentro del mundo que les presento.'}
              />

              <div
                style={{
                  width: '48px',
                  height: '1px',
                  backgroundColor: 'var(--accent-copper-deep)',
                  marginBottom: '20px',
                }}
              />

              <p
                className="serif-delicate"
                style={{
                  fontSize: '1.42rem',
                  fontStyle: 'italic',
                  lineHeight: 1.5,
                  color: '#6E4E21',
                  maxWidth: '48ch',
                  margin: 0,
                }}
              >
                {author?.bio_short || 'Escritora y fundadora del sello literario Carmen Ibáñez.'}
              </p>
            </div>
          </div>
          </EditorialReveal>
        </div>
      </section>

      {/* 3b. ENTREVISTA A LA AUTORA */}
      <InterviewVideo />

      {/* 4. MANIFIESTO CONTEMPLATIVO CON LOGO TRANSPARENTE REAL */}
      <section id="manifiesto" data-cinema-section="true" className="editorial-band-cream" style={{ padding: '64px 28px', width: '100%' }}>
        <div
          style={{
            maxWidth: '880px',
            margin: '0 auto',
            textAlign: 'center',
            display: 'flex',
            flexDirection: 'column',
            alignItems: 'center',
          }}
        >
          <BrandMonogram size={108} variant="raw" />

          <span className="folio-kicker" style={{ color: 'var(--accent-copper-deep)', marginTop: '16px', marginBottom: '20px' }}>
            Manifiesto literario
          </span>

          <blockquote
            data-type-reveal="true"
            className="serif-delicate"
            style={{
              fontSize: 'clamp(1.65rem, 3vw, 2.35rem)',
              fontStyle: 'italic',
              color: '#171513',
              lineHeight: 1.38,
              margin: '0 auto 24px',
              maxWidth: '34ch',
              fontWeight: 400,
            }}
          >
            &ldquo;La literatura debe poseer un lenguaje universal que nos permita emocionarnos, encontrarnos, cuestionar y cuestionarnos, nutrirnos y expandir nuestra mente.&rdquo;
          </blockquote>

          <p
            className="montserrat-body"
            style={{
              fontSize: 'var(--fs-body)',
              lineHeight: 1.85,
              color: '#4D453D',
              maxWidth: '58ch',
              margin: '0 auto 26px',
            }}
          >
            Creo que, cuando decidimos entrar en este mundo, tenemos el deber de transmitir fielmente al lector aquello que queremos expresar. Escribir, para mí, es una forma de liberación. Es por eso que me permito abordar temáticas incómodas, tabúes y conductas cuestionables. Prefiero presentar la complejidad del ser humano y dejar que el lector emita su propio juicio.
          </p>

          <p className="folio-kicker" style={{ color: 'var(--ink-muted)', margin: 0 }}>
            Carmen Ibáñez
          </p>
        </div>
      </section>

      {/* 5. 02 / PUBLICACIONES (VITRINA OSCURA DE ALTA EDICIÓN) */}
      <section id="publicaciones" data-cinema-section="true" className="editorial-band-dark" style={{ padding: '68px 28px 60px', width: '100%' }}>
        <div style={{ maxWidth: '1220px', margin: '0 auto' }}>
          <div className="folio-header folio-header-dark">
            <span className="folio-header-index">02 / Publicaciones</span>
            <span className="folio-header-meta">Primera edición · 2026</span>
          </div>

          <EditorialReveal>
            <PublicationsCarousel books={displayBooks} />
          </EditorialReveal>
        </div>
      </section>

      {/* 5B. INTERLUDIO CINEMATOGRÁFICO WIDESCREEN (FOTOGRAMA CAPÍTULO VII A SANGRE COMPLETA) */}
      <section data-cinema-section="true" className="cinema-widescreen-band" aria-label="Adelanto Capítulo VII de Giselle">
        <img
          src="/images/atmosfera-espejo-hd.jpg"
          alt="Atmósfera nocturna de Giselle — Capítulo VII"
          className="cinema-widescreen-media"
        />
        <div className="cinema-widescreen-scrim" aria-hidden="true" />
        <NoirAtmosphereCanvas intensity="subtle" />

        <div style={{ position: 'relative', zIndex: 2, maxWidth: '1220px', margin: '0 auto', padding: '62px 28px', width: '100%' }}>
          <EditorialReveal>
            <div style={{ maxWidth: '640px' }}>
              <div style={{ display: 'flex', alignItems: 'center', gap: '14px', marginBottom: '20px' }}>
                <span style={{ display: 'inline-block', width: '32px', height: '1px', backgroundColor: '#C7A36B' }} />
                <span className="folio-kicker" style={{ color: '#E2C694' }}>
                  Escena · Capítulo VII · En aquel bar
                </span>
              </div>

              <blockquote
                className="serif-delicate"
                style={{
                  fontSize: 'clamp(1.65rem, 3.1vw, 2.45rem)',
                  fontStyle: 'italic',
                  color: '#F7F3EA',
                  lineHeight: 1.42,
                  margin: '0 0 30px',
                }}
              >
                &ldquo;Lo que ninguno de los dos imaginó fue que esa misma noche volverían a encontrarse en aquel bar. Ahí, entre el humo de los cigarrillos y las luces tenues. Era una imagen sacada de un cuadro.&rdquo;
              </blockquote>

              <Link href="/giselle#sinopsis" className="btn-platinum-outline">
                <span>Entrar al universo nocturno de Giselle</span>
                <ArrowRightIcon size={15} />
              </Link>
            </div>
          </EditorialReveal>
        </div>
      </section>

      {/* 5C. 03 / EN PROCESO DE ESCRITURA — «ANTONIA» (PRÓXIMA NOVELA) */}
      <section id="en-proceso" data-cinema-section="true" className="editorial-antonia-band" style={{ padding: '72px 28px', width: '100%' }}>
        <div style={{ maxWidth: '1220px', margin: '0 auto' }}>
          <div className="folio-header folio-header-dark">
            <span className="folio-header-index">03 / En proceso de escritura</span>
            <span className="folio-header-meta">Próxima novela · Narrativa psicológica y misterio</span>
          </div>

          <EditorialReveal>
            <div className="antonia-atelier-grid">
              <div>
                <div style={{ overflow: 'hidden', borderRadius: '4px', border: '1px solid rgba(247, 243, 234, 0.16)', boxShadow: '0 26px 64px rgba(0, 0, 0, 0.55)' }}>
                  <img
                    src="/images/antonia-casona.jpg"
                    alt="Atmósfera de Antonia — Antigua casona bajo tarde lluviosa"
                    style={{ width: '100%', aspectRatio: '3 / 4', objectFit: 'cover', display: 'block' }}
                  />
                </div>

                <div className="antonia-triptych-grid" aria-label="Atmósferas visuales de Antonia">
                  <figure className="antonia-triptych-card" style={{ margin: 0 }}>
                    <img
                      src="/images/antonia-ventana.jpg"
                      alt="La incertidumbre — Ventanal empañado por la lluvia"
                      className="antonia-triptych-img"
                    />
                    <figcaption className="folio-kicker" style={{ color: '#C8C0B2', fontSize: '0.62rem' }}>
                      La incertidumbre.
                    </figcaption>
                  </figure>
                  <figure className="antonia-triptych-card" style={{ margin: 0 }}>
                    <img
                      src="/images/antonia-piano.jpg"
                      alt="Los secretos — Salón antiguo con piano en penumbra"
                      className="antonia-triptych-img"
                    />
                    <figcaption className="folio-kicker" style={{ color: '#C8C0B2', fontSize: '0.62rem' }}>
                      Los secretos.
                    </figcaption>
                  </figure>
                  <figure className="antonia-triptych-card" style={{ margin: 0 }}>
                    <img
                      src="/images/antonia-camino.jpg"
                      alt="Lo desconocido — Camino rural entre bruma y cerros"
                      className="antonia-triptych-img"
                    />
                    <figcaption className="folio-kicker" style={{ color: '#C8C0B2', fontSize: '0.62rem' }}>
                      Lo desconocido.
                    </figcaption>
                  </figure>
                </div>
              </div>

              <div>
                <div style={{ display: 'flex', alignItems: 'center', gap: '12px', marginBottom: '16px' }}>
                  <span style={{ display: 'inline-block', width: '28px', height: '1px', backgroundColor: '#C7A36B' }} />
                  <span className="folio-kicker" style={{ color: '#E2C694' }}>
                    Próxima novela · Sin fecha anunciada
                  </span>
                </div>

                <h2
                  data-type-reveal="true"
                  className="serif-delicate"
                  style={{
                    fontSize: 'clamp(2.9rem, 5vw, 4.3rem)',
                    fontWeight: 500,
                    fontStyle: 'italic',
                    lineHeight: 0.98,
                    color: '#F7F3EA',
                    marginBottom: '10px',
                  }}
                >
                  Antonia
                </h2>

                <p
                  className="montserrat-body"
                  style={{
                    fontSize: 'var(--fs-body)',
                    color: '#A89F91',
                    letterSpacing: '0.06em',
                    textTransform: 'uppercase',
                    marginBottom: '26px',
                  }}
                >
                  Actualmente en proceso de escritura
                </p>

                <div
                  className="montserrat-body"
                  style={{
                    fontSize: 'var(--fs-body)',
                    lineHeight: 1.88,
                    color: '#DDD5C7',
                    display: 'flex',
                    flexDirection: 'column',
                    gap: '16px',
                    maxWidth: '54ch',
                    marginBottom: '30px',
                  }}
                >
                  <p style={{ margin: 0 }}>
                    En &laquo;Antonia&raquo; me interesa explorar lo que siente una mujer que, durante su infancia, vivió un hecho terrible que en su vida adulta la sumerge en el miedo y la soledad.
                  </p>
                  <p style={{ margin: 0 }}>
                    Antonia se aleja completamente de Giselle. Es una mujer callada, tímida, introspectiva, llena de miedos y profundamente protectora.
                  </p>
                  <p style={{ margin: 0 }}>
                    A través de ella busco explorar las consecuencias psicológicas de una infancia traumática, el peso de la culpa y la manera en que nuestros recuerdos pueden condicionar nuestra existencia.
                  </p>
                  <p style={{ margin: 0 }}>
                    Una novela psicológica en la que el misterio, la culpa y la memoria se entrelazan.
                  </p>
                </div>

                <blockquote
                  style={{
                    borderLeft: '1.5px solid #C7A36B',
                    paddingLeft: '20px',
                    margin: '0 0 18px',
                  }}
                >
                  <p
                    className="serif-delicate"
                    style={{
                      fontSize: '1.46rem',
                      fontStyle: 'italic',
                      color: '#E2C694',
                      lineHeight: 1.44,
                      margin: '0 0 8px',
                    }}
                  >
                    &ldquo;La culpa puede condicionar toda nuestra existencia cuando no logramos comprender las circunstancias en las que actuamos.&rdquo;
                  </p>
                  <footer className="folio-kicker" style={{ color: '#9E9482' }}>
                    Carmen Ibáñez
                  </footer>
                </blockquote>
              </div>
            </div>
          </EditorialReveal>
        </div>
      </section>

      {/* 6. 04 / NOTICIAS, PRENSA Y REFLEXIONES */}
      <section id="noticias" data-cinema-section="true" className="editorial-band-ivory" style={{ padding: '68px 28px' }}>
        <div style={{ maxWidth: '1220px', margin: '0 auto' }}>
          <div className="folio-header">
            <span className="folio-header-index">04 / Prensa y reflexiones</span>
            <span className="folio-header-meta">Actualidad editorial</span>
          </div>

          <h2
            data-type-reveal="true"
            className="serif-delicate"
            style={{
              fontSize: 'clamp(2.4rem, 4vw, 3.4rem)',
              fontWeight: 500,
              lineHeight: 1.1,
              color: '#171513',
              marginBottom: '40px',
            }}
          >
            Noticias y <em style={{ fontStyle: 'italic', color: 'var(--accent-copper-deep)' }}>artículos</em>
          </h2>

          <EditorialReveal>
            <NewsSection newsList={displayNews} />
          </EditorialReveal>

          <EditorialReveal delayMs={90}>
            <div className="reflexiones-panel">
              <div>
                <span className="folio-kicker" style={{ color: 'var(--accent-copper-deep)', display: 'block', marginBottom: '10px' }}>
                  Cuaderno abierto
                </span>
                <h3
                  className="serif-delicate"
                  style={{
                    fontSize: 'clamp(1.85rem, 3vw, 2.4rem)',
                    fontWeight: 500,
                    lineHeight: 1.15,
                    color: '#171513',
                    margin: 0,
                  }}
                >
                  Reflexiones <em style={{ fontStyle: 'italic', color: 'var(--accent-copper-deep)' }}>de autora</em>
                </h3>
              </div>

              <div
                className="montserrat-body"
                style={{
                  fontSize: 'var(--fs-body)',
                  color: '#3A332C',
                  lineHeight: 1.85,
                  display: 'flex',
                  flexDirection: 'column',
                  gap: '14px',
                }}
              >
                <p style={{ margin: 0 }}>
                  A través de mis vivencias y de los años de experiencia, he aprendido a cuestionar aquello que como sociedad hemos normalizado.
                </p>
                <p style={{ margin: 0 }}>
                  En este espacio busco compartir mi manera de interpretar el mundo y cómo esa mirada ha ido cambiando con el paso de los años.
                </p>
                <p style={{ margin: 0 }}>
                  No pretendo imponer mi pensamiento, sino compartir mis reflexiones y abrir un espacio que nos permita cuestionar nuestras propias convicciones.
                </p>
                <span className="folio-kicker" style={{ color: 'var(--ink-muted)', marginTop: '4px' }}>
                  Carmen Ibáñez
                </span>
              </div>
            </div>
          </EditorialReveal>
        </div>
      </section>

      {/* 7. 05 / EVENTOS Y FIRMAS — AGENDA ARQUITECTÓNICA */}
      <section id="eventos" data-cinema-section="true" className="editorial-band-cream" style={{ padding: '68px 28px', width: '100%' }}>
        <div style={{ maxWidth: '1220px', margin: '0 auto' }}>
          <div className="folio-header">
            <span className="folio-header-index">05 / Agenda</span>
            <span className="folio-header-meta">Presentaciones presenciales</span>
          </div>

          <div
            style={{
              display: 'flex',
              flexWrap: 'wrap',
              justifyContent: 'space-between',
              alignItems: 'flex-end',
              gap: '20px',
              marginBottom: '44px',
            }}
          >
            <h2
              data-type-reveal="true"
              className="serif-delicate"
              style={{
                fontSize: 'clamp(2.4rem, 4vw, 3.4rem)',
                fontWeight: 500,
                lineHeight: 1.08,
                color: '#171513',
              }}
            >
              Eventos y <em style={{ fontStyle: 'italic', color: 'var(--accent-copper-deep)' }}>firmas</em>
            </h2>
            <p className="montserrat-body" style={{ color: '#4D453D', fontSize: 'var(--fs-body)', maxWidth: '42ch', margin: 0 }}>
              Encuentros con lectoras y firma de ejemplares dedicados.
            </p>
          </div>

          <div>
            {displayEvents.map((ev) => {
              const eventDateObj = new Date(ev.event_date);
              // Evento realizado: pasaron más de 6 h desde su inicio (lógica por fecha, no depende de la BD)
              const isPast = eventDateObj.getTime() + 6 * 60 * 60 * 1000 < nowMs;
              const evDescription = isPast
                ? (ev.description || '').replace(/\s*Valor del libro:[^.]*\.?/i, '').trim()
                : ev.description;
              const dayNum = eventDateObj.toLocaleDateString('es-ES', { timeZone: 'America/Santiago', day: '2-digit' });
              const monthYear = eventDateObj.toLocaleDateString('es-ES', { timeZone: 'America/Santiago', month: 'short', year: 'numeric' }).toUpperCase();
              const weekday = eventDateObj.toLocaleDateString('es-ES', { timeZone: 'America/Santiago', weekday: 'long' });

              return (
                <article key={ev.id} className="editorial-agenda-row">
                  <div>
                    <span
                      className="serif-delicate"
                      style={{
                        display: 'block',
                        fontSize: '3.2rem',
                        lineHeight: 0.9,
                        color: 'var(--accent-copper-deep)',
                        fontWeight: 500,
                        marginBottom: '6px',
                      }}
                    >
                      {dayNum}
                    </span>
                    <span className="folio-kicker" style={{ display: 'block', color: '#171513' }}>
                      {monthYear}
                    </span>
                    <span
                      className="montserrat-body"
                      style={{ display: 'block', fontSize: 'var(--fs-body-sm)', color: 'var(--ink-muted)', textTransform: 'capitalize' }}
                    >
                      {weekday}
                    </span>
                  </div>

                  {/* Fotografía documental de lanzamiento revelada en cortina */}
                  <EditorialReveal variant="curtain">
                    <div
                      style={{
                        borderRadius: '2px',
                        overflow: 'hidden',
                        aspectRatio: '3 / 4',
                        maxWidth: '200px',
                        width: '100%',
                        backgroundColor: '#171513',
                        border: '1px solid var(--rule-light)',
                      }}
                    >
                      <img
                        src={ev.image_url && ev.image_url !== '/images/giselle-portada.png' && !ev.image_url.includes('1794242185373') ? ev.image_url : launchPortrait}
                        alt={`${ev.title} — Carmen Ibáñez`}
                        style={{ width: '100%', height: '100%', objectFit: 'cover', objectPosition: 'center top', display: 'block' }}
                      />
                    </div>
                  </EditorialReveal>

                  <div>
                    <h3
                      className="serif-delicate"
                      style={{
                        fontSize: 'clamp(1.55rem, 2.4vw, 1.95rem)',
                        fontWeight: 500,
                        color: '#171513',
                        lineHeight: 1.2,
                        marginBottom: '8px',
                      }}
                    >
                      {ev.title}
                    </h3>
                    <p
                      className="montserrat-body"
                      style={{
                        fontSize: 'var(--fs-body-sm)',
                        color: 'var(--accent-copper-deep)',
                        marginBottom: '8px',
                        display: 'flex',
                        alignItems: 'center',
                        gap: '7px',
                        fontWeight: 500,
                      }}
                    >
                      <PinIcon size={14} style={{ flexShrink: 0 }} />
                      <span>{ev.location}</span>
                    </p>
                    <p
                      className="montserrat-body"
                      style={{
                        fontSize: 'var(--fs-body)',
                        color: '#4D453D',
                        lineHeight: 1.72,
                        maxWidth: '62ch',
                        margin: 0,
                      }}
                    >
                      {evDescription}
                    </p>
                  </div>

                  <div>
                    {isPast ? (
                      <span className="folio-kicker" style={{ color: 'var(--accent-copper-deep)', display: 'inline-flex', alignItems: 'center', gap: '8px' }}>
                        <span aria-hidden="true" style={{ display: 'inline-block', width: '18px', height: '1px', backgroundColor: 'currentColor' }} />
                        Realizado
                      </span>
                    ) : isSafeHttpUrl(ev.registration_url) ? (
                      <a
                        href={ev.registration_url!}
                        target="_blank"
                        rel="noopener noreferrer"
                        className="btn-paper-outline"
                      >
                        <span>Consultar invitación</span>
                        <ArrowRightIcon size={14} />
                      </a>
                    ) : (
                      <a href="#contacto" className="btn-paper-outline">
                        <span>Consultar invitación</span>
                        <ArrowRightIcon size={14} />
                      </a>
                    )}
                  </div>
                </article>
              );
            })}
            {!displayEvents.some((ev) => new Date(ev.event_date).getTime() + 6 * 60 * 60 * 1000 >= nowMs) && (
              <p
                className="serif-delicate"
                style={{ fontSize: '1.35rem', fontStyle: 'italic', color: '#4D453D', margin: '28px 0 0', paddingTop: '22px', borderTop: '1px solid var(--rule-light)' }}
              >
                Próximas presentaciones y firmas: pronto.
              </p>
            )}
          </div>
        </div>
      </section>

      {/* 8. 06 / MULTIMEDIA (fotos y videos) EN SALA OSCURA */}
      <span id="galeria" aria-hidden="true" />
      <section id="multimedia" aria-labelledby="multimedia-title" data-cinema-section="true" className="editorial-darkroom-band" style={{ padding: '72px 28px', position: 'relative' }}>
        <NoirAtmosphereCanvas intensity="subtle" />
        <div style={{ maxWidth: '1220px', margin: '0 auto', position: 'relative', zIndex: 2 }}>
          <div className="folio-header folio-header-dark">
            <span className="folio-header-index">06 / Multimedia</span>
            <span className="folio-header-meta">Entrevistas, lecturas y fotografías</span>
          </div>

          <div
            style={{
              display: 'flex',
              flexWrap: 'wrap',
              justifyContent: 'space-between',
              alignItems: 'flex-end',
              gap: '20px',
              marginBottom: '56px',
            }}
          >
            <h2
              id="multimedia-title"
              data-type-reveal="true"
              className="serif-delicate"
              style={{
                fontSize: 'clamp(2.5rem, 4.2vw, 3.6rem)',
                fontWeight: 500,
                lineHeight: 1.08,
                color: '#F7F3EA',
              }}
            >
              Multimedia <em style={{ fontStyle: 'italic', color: '#E2C694' }}>editorial</em>
            </h2>
            <p className="montserrat-body" style={{ color: 'var(--text-secondary)', fontSize: 'var(--fs-body)', maxWidth: '42ch', margin: 0 }}>
              Entrevistas, lecturas y fotografías: la voz y el mundo visual de Carmen Ibáñez.
            </p>
          </div>

          <EditorialReveal variant="curtain">
            <GalleryMarquee items={displayGallery} theme="dark" />
          </EditorialReveal>
        </div>
      </section>

      {/* 8B. SELLO LITERARIO CARMEN IBÁÑEZ */}
      <section id="sello-literario" data-cinema-section="true" className="editorial-band-ivory" style={{ padding: '72px 28px', width: '100%' }}>
        <div style={{ maxWidth: '1220px', margin: '0 auto' }}>
          <div className="folio-header">
            <span className="folio-header-index">07 / Proyecto independiente</span>
            <span className="folio-header-meta">Identidad editorial</span>
          </div>

          <EditorialReveal>
            <div className="sello-colophon-grid">
              <div>
                <BrandMonogram size={82} variant="raw" />
                <h2
                  data-type-reveal="true"
                  className="serif-delicate"
                  style={{
                    fontSize: 'clamp(2.2rem, 3.8vw, 3.1rem)',
                    fontWeight: 500,
                    lineHeight: 1.1,
                    color: '#171513',
                    marginTop: '18px',
                    marginBottom: '10px',
                  }}
                >
                  Sello literario <em style={{ fontStyle: 'italic', color: 'var(--accent-copper-deep)' }}>Carmen Ibáñez</em>
                </h2>
                <p className="folio-kicker" style={{ color: 'var(--ink-muted)', margin: 0 }}>
                  Independencia creativa · Chile
                </p>
              </div>

              <div
                className="montserrat-body"
                style={{
                  fontSize: 'var(--fs-body)',
                  color: '#2E2822',
                  lineHeight: 1.88,
                  display: 'flex',
                  flexDirection: 'column',
                  gap: '16px',
                  maxWidth: '58ch',
                }}
              >
                <p style={{ margin: 0 }}>
                  Carmen Ibáñez nace de mi deseo de construir un proyecto literario con identidad propia, que me permita conservar mi independencia creativa y tener el control sobre el proceso de publicación de mis obras.
                </p>
                <p style={{ margin: 0 }}>
                  Crear mi propio sello literario significa asumir el desafío de desarrollar este oficio desde una perspectiva profesional, respetando mi manera de entender y hacer literatura.
                </p>
                <p style={{ margin: 0 }}>
                  Aspiro a consolidar un proyecto que crezca junto conmigo como escritora y que, en un futuro, pueda abrir un espacio para otras mujeres que deseen encontrar en la literatura una forma de expresión y libertad.
                </p>
                <p style={{ margin: 0 }}>
                  Carmen Ibáñez es más que mi seudónimo. Es una identidad, un proyecto literario y una apuesta por la independencia creativa.
                </p>
                <div style={{ paddingTop: '12px', borderTop: '1px solid var(--rule-light)' }}>
                  <p className="serif-delicate" style={{ fontSize: '1.35rem', fontStyle: 'italic', color: '#6E4E21', margin: '0 0 2px' }}>
                    Carmen Ibáñez
                  </p>
                  <p className="folio-kicker" style={{ color: 'var(--ink-muted)', margin: 0 }}>
                    Escritora y fundadora del sello literario Carmen Ibáñez.
                  </p>
                </div>
              </div>
            </div>
          </EditorialReveal>
        </div>
      </section>

      {/* 9. 08 / CONTACTO */}
      <section id="contacto" data-cinema-section="true" className="editorial-band-cream" style={{ padding: '68px 28px', width: '100%' }}>
        <div style={{ maxWidth: '1220px', margin: '0 auto' }}>
          <div className="folio-header">
            <span className="folio-header-index">08 / Correspondencia</span>
            <span className="folio-header-meta">contacto@carmenibanez.cl</span>
          </div>

          <div className="editorial-author-spread" style={{ alignItems: 'start' }}>
            <div>
              <h2
                data-type-reveal="true"
                className="serif-delicate"
                style={{
                  fontSize: 'clamp(2.5rem, 4.2vw, 3.6rem)',
                  fontWeight: 500,
                  lineHeight: 1.08,
                  color: '#171513',
                  marginBottom: '16px',
                }}
              >
                Hablemos de <em style={{ fontStyle: 'italic', color: 'var(--accent-copper-deep)' }}>literatura</em>
              </h2>
              <p
                className="montserrat-body"
                style={{
                  color: '#4D453D',
                  fontSize: 'var(--fs-body)',
                  lineHeight: 1.8,
                  maxWidth: '42ch',
                  marginBottom: '28px',
                }}
              >
                Para mensajes de lectoras, consultas de prensa, invitaciones a ferias del libro o coordinación de ejemplares.
              </p>

              <div style={{ borderTop: '1px solid var(--rule-light)', paddingTop: '20px' }}>
                <span className="folio-kicker" style={{ display: 'block', color: 'var(--ink-muted)', marginBottom: '4px' }}>
                  Correo directo
                </span>
                <a
                  href="mailto:contacto@carmenibanez.cl"
                  className="serif-delicate"
                  style={{ fontSize: '1.35rem', color: '#171513', borderBottom: '1px solid rgba(23,21,19,0.25)' }}
                >
                  contacto@carmenibanez.cl
                </a>
                <div>
                  <QrShareModal variant="paper" />
                </div>
              </div>
            </div>

            <ContactForm />
          </div>
        </div>
      </section>

      {/* 10. FOOTER MONOGRÁFICO CON LOGO DORADO PURO */}
      <footer
        className="editorial-band-dark"
        style={{
          marginTop: 'auto',
          padding: '72px 28px 40px',
          borderTop: '1px solid var(--rule-dark)',
          position: 'relative',
          zIndex: 25,
          boxShadow: '0 -28px 68px rgba(0, 0, 0, 0.45)',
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
          <BrandMonogram size={92} variant="raw" />

          <p
            className="serif-delicate"
            style={{
              fontSize: '1.85rem',
              fontWeight: 500,
              marginTop: '14px',
              marginBottom: '4px',
              color: '#F7F3EA',
            }}
          >
            Carmen Ibáñez
          </p>

          <p
            className="serif-delicate"
            style={{
              fontSize: '1.2rem',
              fontStyle: 'italic',
              color: 'var(--accent-platinum)',
              marginBottom: '36px',
            }}
          >
            Historias que también viven en nosotras
          </p>

          <div
            style={{
              display: 'flex',
              flexWrap: 'wrap',
              justifyContent: 'center',
              gap: '20px 32px',
              marginBottom: '40px',
            }}
          >
            <a
              href="https://www.instagram.com/carmenibaez22"
              target="_blank"
              rel="noopener noreferrer"
              className="montserrat-body petrol-footer-link"
            >
              Instagram (@carmenibaez22)
            </a>
            <a
              href="https://www.threads.com/@carmenibaez22"
              target="_blank"
              rel="noopener noreferrer"
              className="montserrat-body petrol-footer-link"
            >
              Threads
            </a>
            <a
              href="https://www.linkedin.com/in/angela-soto-ib%C3%B1aez-27a86698"
              target="_blank"
              rel="noopener noreferrer"
              className="montserrat-body petrol-footer-link"
            >
              LinkedIn
            </a>
            <a
              href="mailto:contacto@carmenibanez.cl"
              className="montserrat-body petrol-footer-link"
            >
              Prensa y contacto
            </a>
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
              marginBottom: '24px',
            }}
          />

          <p className="montserrat-body" style={{ fontSize: 'var(--fs-body-sm)', color: '#A89F91', margin: 0 }}>
            © 2026 Carmen Ibáñez · Todos los derechos reservados.
          </p>
        </div>
      </footer>
    </div>
  );
}
