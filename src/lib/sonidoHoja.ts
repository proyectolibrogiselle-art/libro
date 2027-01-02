/**
 * Sonido de las hojas del libro digital: papel al avanzar y retroceder, y la tapa al abrir o cerrar.
 * Varias tomas y pequeñas diferencias de tono y volumen para que nunca suene repetido.
 */
const IDA = ['hoja1', 'hoja2', 'hoja3'];
const VUELTA = ['hoja4', 'hoja5'];

const archivos = new Map<string, Promise<ArrayBuffer | null>>();
const listos = new Map<string, AudioBuffer>();
let ctx: AudioContext | null = null;
let ultima = '';
let sonando: { src: AudioBufferSourceNode; gain: GainNode } | null = null;

/** Descarga las tomas (pesan muy poco) cuando el libro está cerca. */
export function cargarHojas() {
  for (const n of [...IDA, ...VUELTA, 'tapa1', 'tapa2']) {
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
export function sonarHoja(avanza: boolean, tapa: boolean, conVoz: boolean) {
  if (document.hidden) return;
  try {
    cargarHojas();
    ctx ??= new AudioContext();
    const c = ctx;
    if (c.state !== 'running') void c.resume().catch(() => {});
    const lista = (avanza ? IDA : VUELTA).filter((n) => n !== ultima);
    const n = tapa ? (avanza ? 'tapa1' : 'tapa2') : lista[Math.floor(Math.random() * lista.length)];
    ultima = n;
    const pedido = performance.now();
    toma(c, n).then((buffer) => {
      // Si tardó en llegar, mejor silencio que un sonido a destiempo.
      if (!buffer || c !== ctx || performance.now() - pedido > 260) return;
      if (sonando) {
        sonando.gain.gain.setTargetAtTime(0, c.currentTime, 0.04);
        sonando.src.stop(c.currentTime + 0.25);
      }
      const src = c.createBufferSource(), gain = c.createGain();
      src.buffer = buffer;
      src.playbackRate.value = 0.95 + Math.random() * 0.1;
      gain.gain.value = (conVoz ? 0.3 : 0.5) * (0.88 + Math.random() * 0.24);
      src.connect(gain).connect(c.destination);
      src.start();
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
