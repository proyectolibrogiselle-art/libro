/**
 * Entrevista a Carmen Ibáñez sobre «Giselle» (~9 min). Sin autoplay; preload="none":
 * el MP4 (720p, ~65 MB) solo se pide al pulsar play y se descarga por partes.
 */
export default function InterviewVideo() {
  return (
    <section
      id="entrevista"
      aria-labelledby="entrevista-title"
      data-cinema-section="true"
      className="editorial-darkroom-band"
      style={{ padding: '72px 28px', scrollMarginTop: '80px' }}
    >
      <div style={{ maxWidth: '1220px', margin: '0 auto' }}>
        <div className="folio-header folio-header-dark">
          <span className="folio-header-index">Entrevista · «Giselle»</span>
          <span className="folio-header-meta">9 minutos</span>
        </div>

        <div className="launch-video-grid">
          <div className="launch-video-frame">
            <video
              controls
              playsInline
              preload="none"
              poster="/videos/entrevista-giselle-portada.jpg"
              title="Entrevista a Carmen Ibáñez sobre su novela «Giselle»"
              aria-label="Entrevista a Carmen Ibáñez sobre su novela «Giselle»"
            >
              <source src="/videos/entrevista-giselle.mp4" type="video/mp4" />
              Tu navegador no puede reproducir este video.{' '}
              <a href="/videos/entrevista-giselle.mp4">Descárgalo aquí</a>.
            </video>
          </div>

          <div>
            <span className="folio-kicker" style={{ color: '#E2C694', display: 'block', marginBottom: '14px' }}>
              Conversación con la autora
            </span>
            <h2
              id="entrevista-title"
              data-type-reveal="true"
              className="serif-delicate"
              style={{ fontSize: 'clamp(2.2rem, 3.8vw, 3.2rem)', fontWeight: 500, lineHeight: 1.08, color: '#F7F3EA', marginBottom: '18px' }}
            >
              Cómo nació{' '}
              <em style={{ fontStyle: 'italic', color: '#E2C694' }}>«Giselle»</em>
            </h2>
            <p
              className="montserrat-body"
              style={{ fontSize: 'var(--fs-body)', lineHeight: 1.8, color: 'var(--text-secondary)', maxWidth: '46ch', marginBottom: '14px' }}
            >
              En esta entrevista cuento cómo apareció Giselle en mi vida, por qué la conozco desde niña y qué hay de real en la novela.
            </p>
            <p
              className="montserrat-body"
              style={{ fontSize: 'var(--fs-body)', lineHeight: 1.8, color: 'var(--text-secondary)', maxWidth: '46ch', margin: 0 }}
            >
              También hablo de las tres mujeres que la protagonizan, de lo que me enseñó escribirla y de lo que espero que sientan quienes la lean.
            </p>
          </div>
        </div>
      </div>
    </section>
  );
}
