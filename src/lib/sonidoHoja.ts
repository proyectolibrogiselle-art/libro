/**
 * Sonido del libro digital. Cada toma dura lo mismo que su movimiento en libro3d.ts (las crea libro-digital/hojas.py):
 * una hoja, varias hojas seguidas, o la tapa. El sonido viaja de un lado a otro junto con la hoja.
 */
import type { Giro } from './libro3d';

const TOMAS: Record<Giro, string[]> = {
  una: ['una1', 'una2', 'una3', 'una4'],
  varias: ['varias1', 'varias2'],
  abre: ['abre'],
  cierra: ['cierra'],
};

const archivos = new Map<string, Promise<ArrayBuffer | null>>();
const listos = new Map<string, AudioBuffer>();
let ctx: AudioContext | null = null;
let ultima = '';
let sonando: { src: AudioBufferSourceNode; gain: GainNode } | null = null;

/** Descarga las tomas (pesan muy poco) cuando el libro está cerca. */
export function cargarHojas() {
  for (const n of Object.values(TOMAS).flat()) {
    if (archivos.has(n)) continue;
    archivos.set(n, fetch(`/audio/hojear/${n}.mp3`).then((r) => (r.ok ? r.arrayBuffer() : null)).catch(() => null));
  }
}

async function toma(c: AudioContext, n: string) {
  const ya = listos.get(n);
  if (ya) return ya;
  const datos = await archivos.get(n);
  if (!datos) { archivos.delete(n); return null; }
  const buffer = await c.decodeAudioData(datos.slice(0));
  listos.set(n, buffer);
  return buffer;
}

/** `conVoz`: más suave cuando la autora está leyendo. */
export function sonarHoja(giro: Giro, avanza: boolean, conVoz: boolean) {
  if (document.hidden) return;
  const pedido = performance.now();
  try {
    cargarHojas();
    ctx ??= new AudioContext();
    const c = ctx;
    if (c.state !== 'running') void c.resume().catch(() => {});
    const lista = TOMAS[giro].length > 1 ? TOMAS[giro].filter((n) => n !== ultima) : TOMAS[giro];
    const n = lista[Math.floor(Math.random() * lista.length)];
    ultima = n;
    toma(c, n).then((buffer) => {
      // Si tardó en llegar, entra ya avanzado para seguir a la hoja; si tardó demasiado, mejor silencio.
      const tarde = (performance.now() - pedido) / 1000;
      if (!buffer || c !== ctx || tarde > 0.6) return;
      if (sonando) {
        sonando.gain.gain.setTargetAtTime(0, c.currentTime, 0.04);
        sonando.src.stop(c.currentTime + 0.25);
      }
      const src = c.createBufferSource(), gain = c.createGain(), pan = c.createStereoPanner();
      src.buffer = buffer;
      src.playbackRate.value = 0.98 + Math.random() * 0.04;
      gain.gain.value = (conVoz ? 0.45 : 0.75) * (0.9 + Math.random() * 0.2);
      const lado = avanza ? 0.4 : -0.4;
      pan.pan.setValueAtTime(lado, c.currentTime);
      pan.pan.linearRampToValueAtTime(-lado, c.currentTime + buffer.duration * 0.85);
      src.connect(gain).connect(pan).connect(c.destination);
      src.start(0, tarde);
      const esta = { src, gain };
      sonando = esta;
      src.onended = () => { if (sonando === esta) sonando = null; };
    }).catch(() => {});
  } catch { /* sin sonido de hoja, el libro funciona igual */ }
}

export function cerrarHojas() {
  void ctx?.close().catch(() => {});
  ctx = null;
  listos.clear();
  sonando = null;
}
