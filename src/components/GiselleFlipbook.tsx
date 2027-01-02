'use client';

/**
 * «Hojea Giselle»: libro que se abre y se hojea en 3D, con narración
 * opcional por página. Solo contiene las páginas autorizadas por la autora:
 * portada, nota de la autora, prólogo, inicio del capítulo 1, las páginas 90-91
 * (solo si la persona confirma que es mayor de edad) y contraportada. La narración es la voz de la autora. No hay descarga del libro.
 *
 * El libro se dibuja en 3D (src/lib/libro3d.ts). Cada página es una imagen en
 * /images/hojear3d; el mismo texto va oculto a la vista para lectores de pantalla.
 */

import React, { useCallback, useEffect, useRef, useState } from 'react';
import { cargarHojas, cerrarHojas, sonarHoja } from '@/lib/sonidoHoja';
import { FILM, Libro3D, filmPoint, type FilmKind, type Slide } from '@/lib/libro3d';
import { GUIA } from '@/lib/giselleGuia';

type PageDef = { key: string; audio?: string; className?: string; hard?: boolean; num?: number;
  /** Nombre que se muestra sobre el libro. */
  label?: string;
  /** Cabecera corrida, como en la edición impresa. */
  head?: string;
  /** Solo existe en el libro si la persona confirmó que es mayor de 18 años. */
  adulto?: boolean;
  /** La narración se detiene aquí (aviso de contenido). */
  pausa?: boolean;
  content?: React.ReactNode };

const Chapter = ({ title, children }: { title: string; children: React.ReactNode }) => (
  <div className="fb-text">
    <h3 className="fb-chapter">{title}</h3>
    <div className="fb-ornament" aria-hidden="true"><span />◆<span /></div>
    {children}
  </div>
);

const PAGES: PageDef[] = [
  {
    key: 'portada',
    label: 'Portada',
    hard: true,
    className: 'fb-cover',
    content: <p>Portada de «Giselle», novela de Carmen Ibáñez. Una novela inspirada en hechos reales.</p>,
  },
  {
    key: 'nota',
    label: 'Nota de la autora',
    num: 5,
    audio: 'nota',
    content: (
      <Chapter title="Nota de la autora">
        <p className="fb-first">Hay historias que nacen de vivencias, de recuerdos de infancia, y van creciendo, adaptándose y mutando con los años y la imaginación.</p>
        <p>Hoy escribo desde mis recuerdos. Siempre fui una mujer con mucha imaginación y con ganas de dejarla volar.</p>
        <p>Entre estudios de teatro y cursos literarios, decidí permitirme dar un paso hacia este maravilloso mundo de la literatura. Lo hago con la convicción de que nunca es tarde para transformar aquello que llevamos dentro en una voz propia, atrevernos a comenzar y, finalmente, creer en nosotras mismas.</p>
        <p className="fb-signature">Carmen Ibáñez</p>
      </Chapter>
    ),
  },
  {
    key: 'prologo',
    label: 'Prólogo',
    num: 7,
    audio: 'prologo',
    className: 'fb-dense',
    content: (
      <Chapter title="Prólogo">
        <p className="fb-first">¿Qué tan libres somos al momento de tomar decisiones?</p>
        <p>¿Cuánto pesan el amor, las circunstancias, la sociedad y las normas impuestas?</p>
        <p>¿Es posible anteponer nuestros objetivos y deseos al amor sin dejar huellas en el camino?</p>
        <p>Giselle estaba convencida de ser libre y dueña de sus decisiones. Había construido su propia utopía alrededor de la belleza y la vanidad, un mundo en el que se concedía la libertad de actuar sin restricciones.</p>
        <p>Pero las decisiones no siempre nos conducen al lugar que imaginamos. A veces, aquello que nace del deseo termina enfrentándonos a nuestras propias contradicciones. Lo que parecía una certeza se transforma en una duda, y las consecuencias de nuestras elecciones pueden acompañarnos mucho más tiempo del que alguna vez imaginamos.</p>
        <p>Entre amores, conflictos, mentiras y verdades, iremos descubriendo quién fue Giselle.</p>
        <p>Y, ¿por qué no?, quizá encontremos en ella un poco de nosotras.</p>
      </Chapter>
    ),
  },
  {
    key: 'cap1',
    label: 'Capítulo 1',
    num: 9,
    audio: 'cap1',
    className: 'fb-dense',
    content: (
      <Chapter title="Capítulo 1">
        <p className="fb-first">Giselle se despertó de súbito.</p>
        <p>Todo giraba a su alrededor. Intentó comprender dónde se encontraba, pero las palpitaciones y la respiración agitada no le permitían ordenar sus pensamientos.</p>
        <p>Mientras trataba de recordar, sintió algo sobre su cuerpo.</p>
        <p>El calor húmedo de otra piel desnuda rozaba su espalda.</p>
        <p>Se incorporó lentamente y vio, a su lado, a un hombre que no lograba reconocer. Intentó hilar la serie de acontecimientos que podían haberla llevado a despertar en aquella habitación, pero fue en vano. Aún estaba demasiado aturdida.</p>
        <p>Se levantó con cuidado, procurando no despertar al desconocido, que dormía plácidamente.</p>
        <p>Buscó su ropa interior. El frío le erizaba la piel y caminaba de puntillas. El vapor tibio de su aliento entibiaba sus manos.</p>
        <p>De pronto reparó en todos los espejos que había en aquel lugar, especialmente en uno instalado en el techo, rodeado por grandes marcos dorados. Sonrió.</p>
        <p>Por fin vio su ropa, que colgaba de una silla negra ovalada, y se apresuró a recogerla junto a su bolso.</p>
        <p>Ya en el baño, se miró al espejo. Tenía los ojos manchados con el rímel. Se lavó el rostro con agua fría y buscó entre sus cosas una aspirina. Siempre llevaba una consigo.</p>
      </Chapter>
    ),
  },
  {
    key: 'aviso',
    label: 'Antes de continuar',
    pausa: true,
    className: 'fb-blank',
    content: (
      <div className="fb-notice">
        <div className="fb-ornament" aria-hidden="true"><span />◆<span /></div>
        <p>Fragmento de la novela «Giselle», narrado por su autora, Carmen Ibáñez.</p>
        <p>Contiene escenas de carácter sexual y está dirigido a un público adulto.</p>
      </div>
    ),
  },
  {
    key: 'p90',
    adulto: true,
    label: 'Páginas 90 y 91',
    num: 90,
    head: 'Carmen Ibáñez',
    audio: 'p90',
    className: 'fb-tight',
    content: (
      <div className="fb-text" data-nosnippet="">
        <p>Su mirada era tan intensa que no pudo hablar; retrocedió unos pasos.</p>
        <p>Cuando estuvo junto a ella, la tomó de la mano y la llevó hasta un callejón cercano.</p>
        <p>La acorraló contra la pared y levantó su vestido mientras la besaba apasionadamente.</p>
        <p>Giselle correspondió a su beso con la misma intensidad y lo atrajo hacia ella.</p>
        <p>Ya no quería detenerlo.</p>
        <p>El frío de la pared tensó sus músculos; su cuerpo temblaba y le castañeaban los dientes, aunque el aire era tibio.</p>
        <p>Ya era demasiado tarde para arrepentirse.</p>
        <p>Y, en ese momento, tampoco quería hacerlo.</p>
        <p>Todos los pensamientos que había tenido minutos antes se desvanecieron.</p>
        <p>Santos la levantó entre sus brazos y la hizo suya, saciando todo su deseo.</p>
        <p>Giselle clavó los dedos en sus hombros, incapaz de contener los gemidos que se le escapaban.</p>
        <p>Santos cubrió su boca para ahogarlos.</p>
        <p>Aquel hombre le había provocado tanto placer que podría haberse quedado pegada a él toda la noche.</p>
        <p>Cuando terminaron, Santos la bajó abruptamente.</p>
        <p>La observó mientras ella aún trataba de recobrar el aliento.</p>
        <p>Se apoyó en la pared y encendió un cigarrillo.</p>
        <p>Giselle lo miraba.</p>
        <p>No sabía qué decir ni qué esperar.</p>
        <p>Agachó la cabeza y se arregló la ropa y el pelo.</p>
        <p>El incómodo silencio fue roto por Santos.</p>
        <p>—Es tarde. Es mejor que te vayas.</p>
        <p>Caminó delante de ella.</p>
        <p>Luego se detuvo, la miró, subió el cierre de su chaqueta y agregó:</p>
        <p>—Aquí es más seguro que tomes un taxi.</p>
      </div>
    ),
  },
  {
    key: 'p91',
    adulto: true,
    label: 'Páginas 90 y 91',
    num: 91,
    head: 'Giselle',
    audio: 'p91',
    className: 'fb-tight',
    content: (
      <div className="fb-text" data-nosnippet="">
        <p>Se aproximó y, con un frío beso en la mejilla, se despidió sin agregar una sola palabra.</p>
        <p>Giselle se quedó ahí, parada, tratando de entender qué había pasado.</p>
        <p>Descolocada, miró a su alrededor y siguió caminando hasta que logró tomar un auto.</p>
        <p>Solo quería sentirse en un lugar seguro.</p>
        <div className="fb-break" aria-hidden="true">◆</div>
        <p className="fb-first">Una vez en su departamento, se sirvió una copa.</p>
        <p>Luego otra.</p>
        <p>Entró a la ducha y, de pronto, comenzó a llorar.</p>
      </div>
    ),
  },
  {
    key: 'guarda-2',
    label: 'Fin del adelanto',
    className: 'fb-blank',
    content: (
      <div className="fb-endnote">
        <p>Continúa en la edición impresa</p>
      </div>
    ),
  },
  {
    key: 'contraportada',
    label: 'Contraportada',
    audio: 'contraportada',
    hard: true,
    className: 'fb-back',
    content: (
      <div className="fb-back-inner">
        <h3 className="fb-back-title">Giselle</h3>
        <div className="fb-ornament fb-ornament-gold" aria-hidden="true"><span />◆<span /></div>
        <p>La belleza, la seducción y la independencia formaban parte del mundo de Giselle, una mujer decidida a vivir bajo sus propias reglas.</p>
        <p>Pero detrás de aquella seguridad existían contradicciones que terminarían marcando su vida y la de quienes la rodeaban.</p>
        <p>Entre amores, secretos, encuentros y despedidas, su historia se entrelaza con la de una familia marcada por afectos profundos y acontecimientos que cambiarían sus vidas para siempre.</p>
        <p>Una historia de pasiones, pérdidas y verdades que el paso de los años no consiguió borrar.</p>
        <p>Porque conocer las decisiones de una mujer no siempre significa comprender las razones que la llevaron a tomarlas.</p>
        <div className="fb-ornament fb-ornament-gold" aria-hidden="true"><span />◆<span /></div>
        <p className="fb-back-tag">Una novela inspirada en hechos reales</p>
      </div>
    ),
  },
];

type Vista = Slide & { label: string; audio: string[]; pausa?: boolean };

/** Hojas del libro. Con espacio, las páginas 90 y 91 se ven juntas; en pantallas angostas, una por vez. */
function vistas(ancho: boolean, adulto: boolean): Vista[] {
  return [
    { id: 'portada', label: 'Portada', l: null, r: 'portada', f: 0, closed: 'front', audio: [] },
    { id: 'nota', label: 'Nota de la autora', l: null, r: 'nota', f: 0.03, audio: ['nota'] },
    { id: 'prologo', label: 'Prólogo', l: null, r: 'prologo', f: 0.045, audio: ['prologo'] },
    { id: 'cap1', label: 'Capítulo 1', l: null, r: 'cap1', f: 0.06, audio: ['cap1'] },
    { id: 'aviso', label: 'Antes de continuar', l: null, r: 'aviso', f: 0.075, audio: [], pausa: true },
    ...(!adulto ? [] : ancho
      ? [{ id: 'p90', label: 'Páginas 90 y 91', l: 'p90', r: 'p91', f: 0.33, audio: ['p90', 'p91'] }]
      : [
          { id: 'p90', label: 'Página 90', l: null, r: 'p90', f: 0.33, audio: ['p90'] },
          { id: 'p91', label: 'Página 91', l: null, r: 'p91', f: 0.345, audio: ['p91'] },
        ]),
    { id: 'fin', label: 'Fin del adelanto', l: null, r: 'fin', f: 0.92, audio: [] },
    { id: 'contraportada', label: 'Contraportada', l: 'contra', r: null, f: 1, closed: 'back', audio: ['contraportada'] },
  ];
}

export default function GiselleFlipbook() {
  const rootRef = useRef<HTMLDivElement>(null);
  const hostRef = useRef<HTMLDivElement>(null);
  const noticeRef = useRef<HTMLDivElement>(null);
  const bookRef = useRef<Libro3D | null>(null);
  const audioRef = useRef<HTMLAudioElement | null>(null);
  const queueRef = useRef<string[]>([]);
  /** Voces ya descargadas (dirección local de cada una). */
  const clipsRef = useRef(new Map<string, string>());
  const narratingRef = useRef(false);
  const advanceTimer = useRef<number | undefined>(undefined);
  const listRef = useRef<Vista[]>(vistas(true, false));
  const indexRef = useRef(0);

  const [index, setIndex] = useState(0);
  const [wide, setWide] = useState<boolean | null>(null);
  const [adult, setAdult] = useState(false);
  /** Vista a la que hay que ir apenas cambie la lista de hojas (respuesta al aviso). */
  const pendingRef = useRef<string | null>(null);
  const [settled, setSettled] = useState(true);
  const [failed, setFailed] = useState(false);
  const [gen, setGen] = useState(0);
  const [full, setFull] = useState(false);
  const [canFull, setCanFull] = useState(false);
  const [narrating, setNarrating] = useState(false);
  const tripRef = useRef<HTMLDivElement>(null);
  const introRef = useRef<HTMLDivElement>(null);
  /** La cámara ya está sobre el libro: aparecen los controles. */
  const [here, setHere] = useState(false);
  const [music, setMusic] = useState(false);
  const mixRef = useRef<{ ctx: AudioContext; gain: GainNode } | null>(null);
  const nearRef = useRef(true);
  /** Aviso breve cuando alguien intenta bajar con el libro abierto. */
  const [nudge, setNudge] = useState(false);

  const stopAudio = useCallback(() => {
    window.clearTimeout(advanceTimer.current);
    queueRef.current = [];
    const a = audioRef.current;
    if (a) { a.pause(); delete a.dataset.clip; a.removeAttribute('src'); a.load(); }
  }, []);

  const goTo = useCallback((i: number) => {
    const list = listRef.current;
    if (i < 0 || i >= list.length || i === indexRef.current) return;
    stopAudio();
    const from = indexRef.current;
    indexRef.current = i;
    setIndex(i);
    setSettled(false);
    const still = window.matchMedia('(prefers-reduced-motion: reduce)').matches;
    if (!still) sonarHoja(i > from, Boolean(list[i].closed || list[from].closed), narratingRef.current);
    if (bookRef.current) bookRef.current.goTo(i, still);
    else setSettled(true);
  }, [stopAudio]);

  const playNext = useCallback(() => {
    const a = audioRef.current;
    if (!a || !narratingRef.current) return;
    const next = queueRef.current.shift();
    if (next) {
      const src = clipsRef.current.get(next) ?? `/audio/hojear/${next}.mp3`;
      let tries = 0;
      // Si se cae la conexión, reintenta unos segundos antes de rendirse: la voz no se apaga sola.
      const start = () => {
        a.src = src;
        a.dataset.clip = next;
        a.play().catch((e: Error) => {
          if (e.name === 'AbortError' || !narratingRef.current || a.dataset.clip !== next) return;
          if (e.name !== 'NotAllowedError' && tries++ < 12) {
            advanceTimer.current = window.setTimeout(start, 1000);
            return;
          }
          narratingRef.current = false;
          setNarrating(false);
        });
      };
      start();
      // Deja descargadas las voces que vienen, para que el paso de hoja no dependa de la señal.
      const list = listRef.current;
      const soon = [...queueRef.current, ...list.slice(indexRef.current + 1, indexRef.current + 3).flatMap((v) => v.audio)];
      for (const c of soon) {
        if (clipsRef.current.has(c)) continue;
        clipsRef.current.set(c, `/audio/hojear/${c}.mp3`);
        fetch(`/audio/hojear/${c}.mp3`)
          .then((q) => (q.ok ? q.blob() : Promise.reject(new Error('audio'))))
          .then((b) => { clipsRef.current.set(c, URL.createObjectURL(b)); })
          .catch(() => { clipsRef.current.delete(c); });
      }
      return;
    }
    // Terminó lo visible: pasa sola a la siguiente hoja (si queda alguna).
    const i = indexRef.current;
    // En el aviso de adultos la voz queda activada y continúa apenas la persona responde.
    if (listRef.current[i].pausa) return;
    if (i < listRef.current.length - 1) {
      advanceTimer.current = window.setTimeout(() => goTo(i + 1), 1100);
    } else {
      narratingRef.current = false;
      setNarrating(false);
    }
  }, [goTo]);

  const narrateCurrent = useCallback(() => {
    stopAudio();
    queueRef.current = [...listRef.current[indexRef.current].audio];
    // iPhone solo habilita el sonido dentro del toque: si la hoja no tiene voz, suena un silencio breve.
    if (queueRef.current.length === 0) queueRef.current = ['silencio'];
    playNext();
  }, [playNext, stopAudio]);

  useEffect(() => {
    const audio = new Audio();
    audio.preload = 'none';
    audio.addEventListener('ended', playNext);
    audioRef.current = audio;
    return () => { audio.removeEventListener('ended', playNext); window.clearTimeout(advanceTimer.current); audio.pause(); audioRef.current = null; };
  }, [playNext]);

  // Mientras se escucha, una luz tenue acompaña el renglón que la autora va leyendo.
  useEffect(() => {
    if (!narrating) return;
    let raf = 0;
    const step = () => {
      raf = requestAnimationFrame(step);
      const a = audioRef.current, book = bookRef.current;
      if (!a || !book) return;
      const g = GUIA[a.dataset.clip ?? ''];
      if (!g || a.ended) { book.guide('', null); return; }
      if (a.paused || a.readyState < 2) return;
      const t = a.currentTime + 0.12;
      let box: number[] | null = null;
      for (const l of g.lineas) { if (l.t > t) break; box = l.caja; }
      book.guide(g.hoja, t > g.fin ? null : box);
    };
    raf = requestAnimationFrame(step);
    return () => { cancelAnimationFrame(raf); bookRef.current?.guide('', null); };
  }, [narrating, index]);

  // Música ambiental: baja cuando habla la autora y se apaga al salir de la sección.
  const level = useCallback((secs = 1.2) => {
    const m = mixRef.current;
    if (!m) return;
    const v = !music || !nearRef.current || document.hidden ? 0 : narrating ? 0.16 : 0.6;
    m.gain.gain.cancelScheduledValues(m.ctx.currentTime);
    m.gain.gain.setTargetAtTime(v, m.ctx.currentTime, secs / 3);
  }, [music, narrating]);
  useEffect(() => { level(music ? 2.4 : 1); }, [level, music]);
  useEffect(() => {
    const trip = tripRef.current;
    if (!trip) return;
    const io = new IntersectionObserver((es) => { nearRef.current = es[es.length - 1].isIntersecting; if (nearRef.current) cargarHojas(); level(1.5); }, { rootMargin: '-25% 0px' });
    io.observe(trip);
    const onHide = () => level(0.4);
    document.addEventListener('visibilitychange', onHide);
    return () => { io.disconnect(); document.removeEventListener('visibilitychange', onHide); };
  }, [level]);
  useEffect(() => () => { mixRef.current?.ctx.close(); mixRef.current = null; cerrarHojas(); }, []);

  const toggleMusic = () => {
    const on = !music;
    setMusic(on);
    if (!on || mixRef.current) { mixRef.current?.ctx.resume(); return; }
    // El contexto se crea dentro del toque: así lo exigen los navegadores.
    const ctx = new AudioContext();
    const gain = ctx.createGain();
    gain.gain.value = 0;
    gain.connect(ctx.destination);
    mixRef.current = { ctx, gain };
    fetch('/audio/hojear/ambiente.mp3').then((r) => r.arrayBuffer()).then((b) => ctx.decodeAudioData(b)).then((buffer) => {
      const src = ctx.createBufferSource();
      src.buffer = buffer;
      src.loop = true;
      src.connect(gain);
      src.start();
    }).catch(() => setMusic(false));
  };

  /** Secuencia de la llegada, generada en Blender: se dibuja según cuánto se ha bajado. */
  const filmRef = useRef<HTMLCanvasElement>(null);
  const glowRef = useRef<HTMLDivElement>(null);
  const film = useRef<{ kind: FilmKind; img: (HTMLImageElement | undefined)[]; last?: HTMLImageElement; t: number; to: number; raf: number; stop: boolean } | null>(null);

  const drawFilm = useCallback(() => {
    const f = film.current, c = filmRef.current, root = rootRef.current;
    if (!f || !c || !root) return;
    const w = root.clientWidth, h = root.clientHeight, F = FILM[f.kind];
    const ok = (im?: HTMLImageElement) => Boolean(im && im.complete && im.naturalWidth);
    // El cuadro más cercano que ya esté cargado. No se mezclan dos: el título se vería doble.
    const want = Math.round(f.t * (F.n - 1));
    let i = -1;
    for (let j = 0; j < F.n && i < 0; j++) { if (ok(f.img[want - j])) i = want - j; else if (ok(f.img[want + j])) i = want + j; }
    const top = ok(f.last) && (f.t > 0.9995 || i < 0);
    if (!top && i < 0) return;
    const t = top ? 1 : i / (F.n - 1);
    const dpr = Math.min(window.devicePixelRatio || 1, 2, f.kind === 'ancha' ? 2600 / w : 2);
    if (c.width !== Math.round(w * dpr) || c.height !== Math.round(h * dpr)) { c.width = Math.round(w * dpr); c.height = Math.round(h * dpr); }
    const x = c.getContext('2d');
    if (!x) return;
    // Al final, el libro de la secuencia calza con el libro 3D que está debajo.
    const v = bookRef.current?.closedView();
    const k1 = v ? v.ppu / F.ppu : 0, ex = v ? v.x - k1 * F.fin[0] : 0, ey = v ? v.y - k1 * F.fin[1] : 0;
    const k0 = Math.max(k1, w / F.fw, h / F.fh), ke = Math.max(k1, (w + 2 * Math.abs(ex)) / F.fw, (h + 2 * Math.abs(ey)) / F.fh);
    const k = k0 + (ke - k0) * t, cx = w / 2 + ex * t, cy = h / 2 - ey * t;
    x.setTransform(dpr, 0, 0, dpr, 0, 0);
    x.imageSmoothingQuality = 'high';
    x.drawImage(top ? f.last! : f.img[i]!, cx - (F.fw * k) / 2, cy - (F.fh * k) / 2, F.fw * k, F.fh * k);
    const g = glowRef.current;
    if (g) {
      const q = filmPoint(f.kind, t, [-0.334, 1.12, 0.57]);
      g.style.transform = `translate(${cx + q.x * k}px, ${cy - q.y * k}px) scale(${(k * F.ppu) / 300})`;
    }
  }, []);

  const runFilm = useCallback(() => {
    const f = film.current;
    if (!f || f.raf) return;
    let prev = performance.now();
    const step = (now: number) => {
      f.raf = 0;
      if (f.stop) return;
      f.t += (f.to - f.t) * (1 - Math.exp(-Math.min(60, now - prev) / 90));
      prev = now;
      if (Math.abs(f.to - f.t) < 0.0006) f.t = f.to;
      drawFilm();
      if (f.t !== f.to) f.raf = requestAnimationFrame(step);
    };
    f.raf = requestAnimationFrame(step);
  }, [drawFilm]);

  // Carga primero unos pocos cuadros repartidos y después completa los intermedios.
  useEffect(() => {
    if (wide === null) return;
    const trip = tripRef.current;
    if (!trip) return;
    const kind: FilmKind = wide ? 'ancha' : 'angosta', n = FILM[kind].n;
    const f = { kind, img: new Array<HTMLImageElement | undefined>(n), last: undefined as HTMLImageElement | undefined, t: film.current?.t ?? 0, to: film.current?.to ?? 0, raf: 0, stop: false };
    film.current = f;
    const get = (name: string) => new Promise<HTMLImageElement>((ok, no) => {
      const im = new Image();
      im.decoding = 'async';
      im.onload = () => ok(im);
      im.onerror = no;
      im.src = `/images/hojear3d/${kind}/${name}.webp`;
    });
    const quiet = window.matchMedia('(prefers-reduced-motion: reduce)').matches;
    const io = new IntersectionObserver((es) => {
      if (!es.some((e) => e.isIntersecting)) return;
      io.disconnect();
      get('final').then((im) => { f.last = im; if (film.current === f) runFilm(); }).catch(() => {});
      if (quiet) return;
      const order = [0];
      for (const s of [16, 8, 4, 2, 1]) for (let i = 0; i < n; i += s) if (!order.includes(i)) order.push(i);
      const next = async () => {
        while (order.length && !f.stop) {
          const i = order.shift()!;
          try { f.img[i] = await get(String(i).padStart(3, '0')); runFilm(); } catch { /* falta un cuadro: se usa el vecino */ }
        }
      };
      for (let j = 0; j < 5; j++) next();
    }, { rootMargin: '1800px 0px' });
    io.observe(trip);
    return () => { io.disconnect(); f.stop = true; cancelAnimationFrame(f.raf); };
  }, [wide, runFilm]);

  const leaveRef = useRef<() => void>(() => {});

  // Llegada: al bajar por la página, la cámara sube desde el borde de la mesa hasta quedar sobre el libro.
  const arrive = useCallback(() => {
    const trip = tripRef.current;
    const root = rootRef.current;
    if (!trip || !root) return;
    const quiet = window.matchMedia('(prefers-reduced-motion: reduce)').matches;
    const big = document.fullscreenElement === root || root.hasAttribute('popover');
    const run = trip.offsetHeight - root.offsetHeight;
    const top = root.getBoundingClientRect().top;
    // Si la página se movió igual (menú o barra lateral), el libro se cierra solo.
    if (indexRef.current > 0 && !big && (top > 200 || top < -200)) leaveRef.current();
    const raw = quiet || big || run < 50 ? 1 : Math.min(1, Math.max(0, (67 - trip.getBoundingClientRect().top) / (run * 0.86)));
    const t = raw * raw * (3 - 2 * raw);
    const f = film.current;
    if (f) {
      // Al detenerse queda siempre en un cuadro original.
      const m = (FILM[f.kind].n - 1) / 2;
      f.to = Math.round(t * m) / m;
      if (big) f.t = f.to;
      runFilm();
    }
    setHere(t > 0.93);
    if (introRef.current) {
      const o = Math.max(0, 1 - raw * 2.6);
      introRef.current.style.opacity = String(o);
      root.style.setProperty('--llegada', String(o));
      introRef.current.style.visibility = o > 0.02 ? 'visible' : 'hidden';
    }
  }, [runFilm]);
  useEffect(() => {
    arrive();
    window.addEventListener('scroll', arrive, { passive: true });
    window.addEventListener('resize', arrive);
    return () => { window.removeEventListener('scroll', arrive); window.removeEventListener('resize', arrive); };
  }, [arrive]);

  // Libro 3D: se crea al acercarse a la sección y se ajusta al tamaño del escenario.
  useEffect(() => {
    const root = rootRef.current;
    const host = hostRef.current;
    if (!root || !host) return;
    setCanFull(Boolean(document.fullscreenEnabled) || 'showPopover' in root);
    let book: Libro3D | null = null;
    const canvas = document.createElement('canvas');
    const measure = () => {
      setFull(document.fullscreenElement === root || root.hasAttribute('popover'));
      const w = root.clientWidth;
      setWide(w >= 900);
      book?.resize(w >= 900 ? { top: 66, bottom: 26, side: 110 } : { top: 60, bottom: 86, side: 14 });
      arrive();
      placeNotice();
    };
    const placeNotice = () => {
      const n = noticeRef.current;
      if (!n || !book) return;
      const a = book.project(0.5, -0.2);
      const l = book.project(0.1, -0.2);
      const r = book.project(0.9, -0.2);
      n.style.transform = `translate(${a.x}px, ${a.y}px) translateX(-50%)`;
      n.style.width = `${Math.min(300, r.x - l.x)}px`;
    };
    const start = () => {
      try {
        book = new Libro3D(canvas, '/images/hojear3d/');
      } catch {
        setFailed(true);
        return;
      }
      host.appendChild(canvas);
      bookRef.current = book;
      book.onSettle = () => { setSettled(true); placeNotice(); if (narratingRef.current) narrateCurrent(); };
      book.setSlides(listRef.current, indexRef.current);
      measure();
      requestAnimationFrame(() => requestAnimationFrame(placeNotice));
    };
    const onLost = (e: Event) => { e.preventDefault(); if (book) window.setTimeout(() => setGen((g) => g + 1), 400); };
    canvas.addEventListener('webglcontextlost', onLost);
    const near = new IntersectionObserver((es) => { if (es.some((x) => x.isIntersecting)) { near.disconnect(); start(); } }, { rootMargin: '900px 0px' });
    near.observe(root);
    const ro = new ResizeObserver(measure);
    ro.observe(root);
    document.addEventListener('fullscreenchange', measure);
    root.addEventListener('libro-ampliado', measure);

    // Tocar una mitad pasa la hoja; deslizar el dedo también.
    let down: { x: number; y: number } | null = null;
    const onDown = (e: PointerEvent) => { down = { x: e.clientX, y: e.clientY }; };
    const onUp = (e: PointerEvent) => {
      if (!down || !book || !root.classList.contains('is-here')) return;
      const dx = e.clientX - down.x, dy = e.clientY - down.y;
      down = null;
      if (Math.abs(dx) > 40 && Math.abs(dx) > Math.abs(dy) * 1.5) { goTo(indexRef.current + (dx < 0 ? 1 : -1)); return; }
      if (Math.hypot(dx, dy) > 10) return;
      const b = canvas.getBoundingClientRect(), x = e.clientX - b.left, y = e.clientY - b.top;
      const closed = listRef.current[indexRef.current].closed;
      const lo = book.project(closed === 'front' ? 0 : -1, 1), hi = book.project(closed === 'back' ? 0 : 1, -1);
      if (x < lo.x - 20 || x > hi.x + 20 || y < lo.y || y > hi.y) return;
      const spine = closed === 'front' ? -1 : closed === 'back' ? Infinity : book.project(0, 0).x;
      goTo(indexRef.current + (x > spine ? 1 : -1));
    };
    const quiet = window.matchMedia('(prefers-reduced-motion: reduce)').matches;
    const onMove = (e: PointerEvent) => {
      if (quiet || e.pointerType !== 'mouse' || !book || indexRef.current === 0) return;
      const b = canvas.getBoundingClientRect();
      book.pointer(((e.clientX - b.left) / b.width) * 2 - 1, ((e.clientY - b.top) / b.height) * 2 - 1);
      placeNotice();
    };
    const onLeave = () => book?.pointer(0, 0);
    canvas.addEventListener('pointerdown', onDown);
    canvas.addEventListener('pointerup', onUp);
    canvas.addEventListener('pointermove', onMove);
    canvas.addEventListener('pointerleave', onLeave);
    return () => {
      near.disconnect();
      ro.disconnect();
      document.removeEventListener('fullscreenchange', measure);
      root.removeEventListener('libro-ampliado', measure);
      canvas.removeEventListener('webglcontextlost', onLost);
      document.documentElement.style.overflow = '';
      book?.destroy();
      book = null;
      bookRef.current = null;
      canvas.remove();
    };
  }, [arrive, gen, goTo, narrateCurrent]);

  // Cambia la lista de hojas (ancho de pantalla o confirmación de edad) sin perder el lugar.
  useEffect(() => {
    if (wide === null) return;
    const id = listRef.current[indexRef.current].id;
    const list = vistas(wide, adult);
    let i = list.findIndex((v) => v.id === id);
    if (i < 0) i = list.findIndex((v) => v.id === (id === 'p91' && adult ? 'p90' : 'aviso'));
    listRef.current = list;
    if (i !== indexRef.current || !bookRef.current) stopAudio();
    indexRef.current = i;
    setIndex(i);
    setSettled(true);
    bookRef.current?.setSlides(list, i);
    const to = pendingRef.current;
    pendingRef.current = null;
    if (to) goTo(list.findIndex((v) => v.id === to));
    // Si cambió el tamaño de la pantalla mientras se escuchaba, retoma la voz de la hoja.
    else if (narratingRef.current && !audioRef.current?.dataset.clip) narrateCurrent();
  }, [wide, adult, goTo, stopAudio, narrateCurrent]);

  const answer = (yes: boolean) => {
    const to = yes ? 'p90' : 'fin';
    if (adult === yes) goTo(listRef.current.findIndex((v) => v.id === to));
    else {
      pendingRef.current = to;
      setAdult(yes);
    }
  };

  const toggleNarration = () => {
    if (narratingRef.current) {
      narratingRef.current = false;
      setNarrating(false);
      stopAudio();
      return;
    }
    narratingRef.current = true;
    setNarrating(true);
    narrateCurrent();
  };

  /** Alternativa a la pantalla completa (iPhone o permiso denegado): el libro cubre la ventana. */
  const overlay = useCallback((on: boolean) => {
    const root = rootRef.current;
    if (!root) return;
    if (on) {
      root.setAttribute('popover', 'manual');
      root.showPopover();
    } else {
      root.hidePopover();
      root.removeAttribute('popover');
    }
    document.documentElement.style.overflow = on ? 'hidden' : '';
    root.dispatchEvent(new Event('libro-ampliado'));
  }, []);

  const toggleFull = () => {
    const root = rootRef.current;
    if (!root) return;
    if (document.fullscreenElement) document.exitFullscreen();
    else if (root.hasAttribute('popover')) overlay(false);
    else if (document.fullscreenEnabled) root.requestFullscreen().catch(() => overlay(true));
    else overlay(true);
  };

  useEffect(() => {
    const onEsc = (e: KeyboardEvent) => {
      if (e.key === 'Escape' && rootRef.current?.hasAttribute('popover')) overlay(false);
    };
    window.addEventListener('keydown', onEsc);
    return () => window.removeEventListener('keydown', onEsc);
  }, [overlay]);

  useEffect(() => {
    const onKey = (e: KeyboardEvent) => {
      const t = e.target as HTMLElement | null;
      if (t && /INPUT|TEXTAREA|SELECT/.test(t.tagName)) return;
      const r = hostRef.current?.getBoundingClientRect();
      if (!r || r.bottom < 0 || r.top > window.innerHeight || !rootRef.current?.classList.contains('is-here')) return;
      if (e.key === 'ArrowRight') goTo(indexRef.current + 1);
      if (e.key === 'ArrowLeft') goTo(indexRef.current - 1);
    };
    window.addEventListener('keydown', onKey);
    return () => window.removeEventListener('keydown', onKey);
  }, [goTo]);

  // Con el libro abierto la página no se desplaza: se sale con el botón o con Escape.
  const locked = index > 0 && !listRef.current[Math.min(index, listRef.current.length - 1)].closed;
  useEffect(() => {
    leaveRef.current = () => {
      narratingRef.current = false;
      setNarrating(false);
      goTo(0);
    };
  }, [goTo]);
  const leave = () => {
    const root = rootRef.current;
    if (document.fullscreenElement) document.exitFullscreen();
    if (root?.hasAttribute('popover')) overlay(false);
    leaveRef.current();
  };
  useEffect(() => {
    if (!locked) return;
    const trip = tripRef.current;
    const root = rootRef.current;
    if (trip && root && !document.fullscreenElement && !root.hasAttribute('popover')) {
      const run = trip.offsetHeight - root.offsetHeight;
      const start = trip.getBoundingClientRect().top + window.scrollY - 67;
      if (window.scrollY < start + run * 0.86 || window.scrollY > start + run) window.scrollTo({ top: start + Math.max(0, run) * 0.94, behavior: 'smooth' });
    }
    let timer = 0;
    const stop = (e: Event) => {
      if ((e.target as HTMLElement | null)?.closest?.('header, [role="dialog"]')) return;
      e.preventDefault();
      e.stopImmediatePropagation();
      window.clearTimeout(timer);
      setNudge(true);
      timer = window.setTimeout(() => setNudge(false), 1600);
    };
    let t0 = { x: 0, y: 0 };
    const onStart = (e: TouchEvent) => { t0 = { x: e.touches[0].clientX, y: e.touches[0].clientY }; };
    const onTouch = (e: TouchEvent) => {
      if (e.touches.length > 1) return;
      const dx = Math.abs(e.touches[0].clientX - t0.x), dy = Math.abs(e.touches[0].clientY - t0.y);
      if (dy > dx && dy > 12) stop(e); // deslizar hacia el lado pasa la hoja
      else if (e.cancelable) e.preventDefault();
    };
    const onKey = (e: KeyboardEvent) => {
      if (e.key === 'Escape') { leaveRef.current(); return; }
      if (/^(ArrowUp|ArrowDown|PageUp|PageDown|Home|End)$/.test(e.key) || (e.key === ' ' && !(e.target as HTMLElement).closest('button, a, input, textarea'))) stop(e);
    };
    window.addEventListener('wheel', stop, { capture: true, passive: false });
    window.addEventListener('touchstart', onStart, { capture: true, passive: true });
    window.addEventListener('touchmove', onTouch, { capture: true, passive: false });
    window.addEventListener('keydown', onKey, { capture: true });
    return () => {
      window.clearTimeout(timer);
      setNudge(false);
      window.removeEventListener('wheel', stop, { capture: true });
      window.removeEventListener('touchstart', onStart, { capture: true });
      window.removeEventListener('touchmove', onTouch, { capture: true });
      window.removeEventListener('keydown', onKey, { capture: true });
    };
  }, [locked]);

  const list = wide === null ? listRef.current : vistas(wide, adult);
  const view = list[Math.min(index, list.length - 1)];
  const last = list.length - 1;

  const musicButton = (cls: string, text: string) => (
    <button type="button" className={`${cls}${music ? ' is-on' : ''}`} onClick={toggleMusic} aria-pressed={music} aria-label={music ? 'Apagar la música' : 'Poner música'}>
      <svg viewBox="0 0 24 24" width="19" height="19" fill="none" stroke="currentColor" strokeWidth="1.9" strokeLinecap="round" strokeLinejoin="round" aria-hidden="true">
        <path d="M9 18V5.5L20 3v12.5" /><circle cx="6.2" cy="18" r="2.8" /><circle cx="17.2" cy="15.5" r="2.8" />{!music && <path d="M3 3l18 18" />}
      </svg>
      <span>{text}</span>
    </button>
  );

  return (
    <div ref={tripRef} className="flipbook-trip">
    <div ref={rootRef} className={`flipbook${full ? ' is-full' : ''}${here || failed ? ' is-here' : ''}${index === 0 ? ' is-closed' : ''}`} data-vista={view.id} data-quieto={settled}>
      <div ref={hostRef} className="flipbook-host" onContextMenu={(e) => e.preventDefault()} aria-hidden="true">
        {failed && (view.r || view.l) && <img src={`/images/hojear3d/${view.r ?? view.l}.webp`} alt="" className="flipbook-plain" draggable={false} />}
      </div>

      <div ref={introRef} className="flipbook-intro">
        <p className="flipbook-folio">02 / Publicaciones</p>
        <h2>Hojea Giselle</h2>
        <p>Abre el libro, pasa sus hojas y, si quieres, escucha cómo comienza la historia.</p>
        <div className="flipbook-intro-actions">
          {musicButton('flipbook-enter', music ? 'Música activada' : 'Entrar con música')}
          <a href="#comprar-giselle" className="flipbook-buy-link">Ver precio y comprar</a>
        </div>
      </div>

      <div className={`flipbook-arrival${index === 0 && settled ? '' : ' is-off'}`} aria-hidden="true">
        <canvas ref={filmRef} />
        <div ref={glowRef} className="flipbook-glow"><i /></div>
      </div>

      {/* El mismo texto, para lectores de pantalla */}
      <div className="flipbook-text">
        {PAGES.filter((p) => p.content && (adult || !p.adulto)).map((p) => (
          <div key={p.key}>{p.content}</div>
        ))}
      </div>

      <div className="flipbook-bar">
        <span className="flipbook-place" aria-live="polite">{view.label}</span>
        <button type="button" role="switch" aria-checked={narrating} className={`flipbook-voice${narrating ? ' is-on' : ''}`} onClick={toggleNarration}>
          <span className="flipbook-switch" aria-hidden="true" />
          <span>Escuchar a la autora <em>{narrating ? 'activado' : 'opcional'}</em></span>
        </button>
        {musicButton('flipbook-music', 'Música')}
        {canFull && (
          <button type="button" className="flipbook-full" onClick={toggleFull} aria-pressed={full} aria-label={full ? 'Reducir' : 'Ampliar'}>
            <svg viewBox="0 0 24 24" width="18" height="18" fill="none" stroke="currentColor" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round" aria-hidden="true">
              <path d={full ? 'M9 4v5H4M15 4v5h5M9 20v-5H4M15 20v-5h5' : 'M4 9V4h5M20 9V4h-5M4 15v5h5M20 15v5h-5'} />
            </svg>
            <span>{full ? 'Reducir' : 'Ampliar'}</span>
          </button>
        )}
        {index > 0 && (
          <button type="button" className={`flipbook-exit${nudge ? ' is-nudge' : ''}`} onClick={leave}>
            <svg viewBox="0 0 24 24" width="17" height="17" fill="none" stroke="currentColor" strokeWidth="2.2" strokeLinecap="round" aria-hidden="true"><path d="M6 6l12 12M18 6L6 18" /></svg>
            <span>Salir</span>
          </button>
        )}
      </div>

      <p className="flipbook-hint" aria-hidden="true">
        <span>{here ? 'Ábrelo, o baja para conocer la historia' : 'Baja para acercarte'}</span>
        <svg viewBox="0 0 24 24" width="20" height="20" fill="none" stroke="currentColor" strokeWidth="1.8" strokeLinecap="round" strokeLinejoin="round"><path d="M5 9l7 7 7-7" /></svg>
      </p>
      <p className={`flipbook-nudge${nudge ? ' is-visible' : ''}`} role="status">{nudge ? 'Para seguir bajando, sal del libro' : ''}</p>

      <div ref={noticeRef} className={`flipbook-notice${view.id === 'aviso' && settled ? ' is-visible' : ''}`}>
        <button type="button" className="fb-yes" onClick={() => answer(true)}>Soy mayor de 18 años, continuar</button>
        <button type="button" className="fb-no" onClick={() => answer(false)}>Saltar esta parte</button>
      </div>

      <button type="button" className="flipbook-arrow is-prev" onClick={() => goTo(indexRef.current - 1)} disabled={index === 0} aria-label="Página anterior">
        <svg viewBox="0 0 24 24" width="24" height="24" fill="none" stroke="currentColor" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round" aria-hidden="true"><path d="M15 5l-7 7 7 7" /></svg>
        <span>Anterior</span>
      </button>
      {view.id === 'contraportada' ? (
        <a href="#comprar-giselle" className="flipbook-arrow is-next is-buy"><span>Comprar el libro</span></a>
      ) : (
      <button type="button" className="flipbook-arrow is-next" onClick={() => goTo(indexRef.current + 1)} disabled={index >= last} aria-label={index === 0 ? 'Abrir el libro' : 'Página siguiente'}>
        <span>{index === 0 ? 'Abrir el libro' : 'Siguiente'}</span>
        <svg viewBox="0 0 24 24" width="24" height="24" fill="none" stroke="currentColor" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round" aria-hidden="true"><path d="M9 5l7 7-7 7" /></svg>
      </button>
      )}
    </div>
    <div className="flipbook-road" aria-hidden="true" />
    </div>
  );
}
