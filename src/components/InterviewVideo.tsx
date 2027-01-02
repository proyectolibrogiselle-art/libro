'use client';

/**
 * Entrevista a Carmen Ibáñez sobre «Giselle» (~9 min). Sin autoplay; preload="none":
 * el MP4 (720p, ~65 MB) solo se pide al pulsar play y se descarga por partes.
 * Portada propia con botón y capítulos que saltan al minuto indicado.
 */
import { useRef, useState } from 'react';
import s from './InterviewVideo.module.css';

const SRC = '/videos/entrevista-giselle.mp4';
const POSTER = '/videos/entrevista-giselle-portada.jpg';

const CHAPTERS: { t: number; label: string }[] = [
  { t: 22, label: 'Cómo nació Giselle' },
  { t: 84, label: 'Lo real y lo inventado' },
  { t: 139, label: 'Las tres mujeres de la novela' },
  { t: 282, label: 'Lo que me enseñó escribirla' },
  { t: 336, label: 'Lo que espero de quienes la lean' },
  { t: 367, label: '«Antonia», mi próxima novela' },
  { t: 437, label: '¿Y los lectores hombres?' },
];

const fmt = (t: number) => `${Math.floor(t / 60)}:${String(t % 60).padStart(2, '0')}`;

export default function InterviewVideo() {
  const ref = useRef<HTMLVideoElement>(null);
  const [started, setStarted] = useState(false);
  const [current, setCurrent] = useState(-1);

  const play = (t?: number) => {
    const v = ref.current;
    if (!v) return;
    setStarted(true);
    if (typeof t === 'number') v.currentTime = t;
    void v.play().catch(() => {});
  };

  const onTime = () => {
    const v = ref.current;
    if (!v) return;
    let idx = -1;
    CHAPTERS.forEach((c, i) => { if (v.currentTime >= c.t) idx = i; });
    if (idx !== current) setCurrent(idx);
  };

  return (
    <section id="entrevista" data-hoja="true" aria-labelledby="entrevista-title" data-cinema-section="true" className={s.section}>
      <div className={s.inner}>
        <header className={s.head}>
          <span className={`montserrat-body ${s.kicker}`}>Entrevista a la autora</span>
          <h2 id="entrevista-title" className={`serif-delicate ${s.title}`}>
            Cómo nació <em>«Giselle»</em>
          </h2>
        </header>

        <div className={s.main}>
          <div className={s.stage} data-pantalla="true">
            <span className={`${s.corner} ${s.tl}`} aria-hidden="true" />
            <span className={`${s.corner} ${s.tr}`} aria-hidden="true" />
            <span className={`${s.corner} ${s.bl}`} aria-hidden="true" />
            <span className={`${s.corner} ${s.br}`} aria-hidden="true" />
            <div className={s.frame}>
              <video
                ref={ref}
                controls={started}
                playsInline
                preload="none"
                controlsList="nodownload noplaybackrate"
                disablePictureInPicture
                onContextMenu={(e) => e.preventDefault()}
                poster={POSTER}
                onTimeUpdate={onTime}
                title="Entrevista a Carmen Ibáñez sobre su novela «Giselle»"
                aria-label="Entrevista a Carmen Ibáñez sobre su novela «Giselle»"
              >
                <source src={SRC} type="video/mp4" />
                Tu navegador no puede reproducir este video.
              </video>
              <button
                type="button"
                className={`${s.cover} ${started ? s.hidden : ''}`}
                onClick={() => play()}
                aria-label="Reproducir la entrevista (9 minutos)"
                tabIndex={started ? -1 : 0}
              >
                {/* eslint-disable-next-line @next/next/no-img-element */}
                <img src={POSTER} alt="" loading="lazy" />
                <span className={s.play} aria-hidden="true">
                  <svg viewBox="0 0 24 24"><path d="M6 4l14 8-14 8z" /></svg>
                </span>
                <span className={s.coverText} aria-hidden="true">
                  <span className={`serif-delicate ${s.coverName}`}>Carmen Ibáñez</span>
                  <span className={`montserrat-body ${s.coverMeta}`}>Ver entrevista · 9 min</span>
                </span>
              </button>
            </div>
          </div>
          <nav aria-label="Capítulos de la entrevista">
            <p className={`montserrat-body ${s.chaptersTitle}`}>En esta entrevista</p>
            <ol className={s.chapters}>
              {CHAPTERS.map((c, i) => (
                <li key={c.t}>
                  <button
                    type="button"
                    className={`montserrat-body ${s.chapter} ${i === current ? s.active : ''}`}
                    onClick={() => play(c.t)}
                  >
                    <time>{fmt(c.t)}</time>
                    <span>{c.label}</span>
                    <span className={s.arrow} aria-hidden="true">▶</span>
                  </button>
                </li>
              ))}
            </ol>
          </nav>
        </div>

        <div className={s.below}>
          <div>
            <blockquote className={s.quote}>
              <span className={`serif-delicate ${s.quoteMark}`} aria-hidden="true">“</span>
              <p className="serif-delicate">La conozco desde niña, porque es parte de mi historia familiar.</p>
              <footer className="montserrat-body">Carmen Ibáñez, sobre Giselle</footer>
            </blockquote>
            <p className={`montserrat-body ${s.intro}`}>
              En esta conversación cuento cómo apareció Giselle en mi vida, qué hay de real en la novela y lo que espero que sientan quienes la lean.
            </p>
          </div>

        </div>
      </div>
    </section>
  );
}
