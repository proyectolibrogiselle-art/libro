/**
 * Video del lanzamiento de «Giselle» (07-12-2026). Sin autoplay; el MP4 se pide
 * solo al pulsar play (preload="none"), el póster es una imagen ligera.
 */
export default function LaunchVideo() {
  return (
    <section
      id="lanzamiento"
      aria-labelledby="lanzamiento-title"
      data-cinema-section="true"
      className="editorial-darkroom-band"
      style={{ padding: '72px 28px', scrollMarginTop: '80px' }}
    >
      <div style={{ maxWidth: '1220px', margin: '0 auto' }}>
        <div className="folio-header folio-header-dark">
          <span className="folio-header-index">Lanzamiento · 07 Dic 2026</span>
          <span className="folio-header-meta">Auditorio Torre 2 · Las Condes</span>
        </div>

        <div className="launch-video-grid">
          <div className="launch-video-frame" data-pantalla="true">
            <video
              controls
              playsInline
              preload="metadata"
              poster="/videos/lanzamiento-giselle-portada.jpg"
              title="Video del lanzamiento de la novela «Giselle» de Carmen Ibáñez"
              aria-label="Video del lanzamiento de la novela «Giselle» de Carmen Ibáñez, 7 de diciembre de 2026"
            >
              <source src="/videos/lanzamiento-giselle.mp4" type="video/mp4" />
              Tu navegador no puede reproducir este video.{' '}
              <a href="/videos/lanzamiento-giselle.mp4">Descárgalo aquí</a>.
            </video>
          </div>

          <div>
            <span className="folio-kicker" style={{ color: '#E2C694', display: 'block', marginBottom: '14px' }}>
              Ya disponible · Edición impresa
            </span>
            <h2
              id="lanzamiento-title"
              data-type-reveal="true"
              className="serif-delicate"
              style={{ fontSize: 'clamp(2.2rem, 3.8vw, 3.2rem)', fontWeight: 500, lineHeight: 1.08, color: '#F7F3EA', marginBottom: '18px' }}
            >
              Así fue el lanzamiento de{' '}
              <em style={{ fontStyle: 'italic', color: '#E2C694' }}>«Giselle»</em>
            </h2>
            <p
              className="montserrat-body"
              style={{ fontSize: 'var(--fs-body)', lineHeight: 1.8, color: 'var(--text-secondary)', maxWidth: '46ch', marginBottom: '14px' }}
            >
              El lunes 7 de diciembre de 2026 presenté mi primera novela en el Auditorio Torre 2, Av. Apoquindo 4800, Las Condes.
            </p>
            <p
              className="montserrat-body"
              style={{ fontSize: 'var(--fs-body)', lineHeight: 1.8, color: 'var(--text-secondary)', maxWidth: '46ch', margin: 0 }}
            >
              Gracias a quienes llegaron a compartir esa noche, a quienes escribieron, abrazaron y se llevaron un ejemplar dedicado. «Giselle» ya está en sus manos.
            </p>
          </div>
        </div>
      </div>
    </section>
  );
}
