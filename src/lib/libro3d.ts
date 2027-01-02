/**
 * Motor 3D del libro «Hojea Giselle» (WebGL2, sin librerías).
 * 1 unidad = ancho de una hoja. El lomo está en x = 0 y la mesa en z = 0.
 * Las hojas son superficies que se doblan sin estirarse: cada una es una curva
 * de largo 1 definida por el ángulo de sus segmentos, y al pasar se interpola
 * entre su forma en reposo a la derecha y a la izquierda.
 * La mesa es una imagen generada en Blender (plato) desde la misma cámara; aquí solo recibe la sombra.
 */

export type Slide = {
  id: string;
  /** Imagen de la página izquierda y derecha (null = en blanco). */
  l: string | null;
  r: string | null;
  /** Fracción del libro que queda a la izquierda (0 a 1). */
  f: number;
  /** Libro cerrado, visto por la portada o por la contraportada. */
  closed?: 'front' | 'back';
};

/** Datos de la secuencia de llegada (salen de libro-digital/3d/llegada.py). Medidas en px de la pantalla de referencia.
 * Cuadros pares: generados en Blender; impares: interpolados (interpolar.py), solo se ven en movimiento. */
export const FILM = {
  ancha: { n: 95, h: 570, d: 4.614063, far: 1.52, start: -0.2, fin: [-16.242, -4.889], fw: 1480, fh: 620, ppu: 318.559, pw: 1900, ph: 620, oy: -6.979 },
  angosta: { n: 79, h: 597, d: 5.458148, far: 1.6, start: -0.15, fin: [-12.466, 25.114], fw: 600, fh: 820, ppu: 282.406, pw: 980, ph: 820, oy: 23.265 },
} as const;
export type FilmKind = keyof typeof FILM;

/** Dónde cae un punto de la escena dentro de un cuadro de la secuencia (px desde el centro, y hacia arriba). */
export function filmPoint(kind: FilmKind, t: number, p: [number, number, number]) {
  const F = FILM[kind], a = 0.33 + (1 - t), o = 0.3 * Math.sin(((1 - t) * Math.PI) / 2), d = F.d * (F.far * (1 - t) + t);
  const e: V3 = [Math.sin(o) * Math.sin(a) * d, -Math.cos(o) * Math.sin(a) * d, 0.04 + Math.cos(a) * d];
  const z = norm([e[0], e[1], e[2] - 0.04]), up: V3 = [-Math.sin(o) * Math.cos(a), Math.cos(o) * Math.cos(a), Math.sin(a)], x = norm(cross(up, z)), y = cross(z, x);
  const f = F.h / 2 / Math.tan(0.19);
  const at = (q: V3) => { const v: V3 = [q[0] - e[0], q[1] - e[1], q[2] - e[2]], w = -dot(v, z); return [(dot(v, x) / w) * f, (dot(v, y) / w) * f]; };
  const c = at([0.5, 0, 0.06]), q = at(p);
  return { x: q[0] - c[0] + F.fin[0] * t, y: q[1] - c[1] + F.start * F.h * (1 - t) + F.fin[1] * t };
}

export type Insets = { top: number; bottom: number; side: number };

const H = 640 / 440 / 2;
const T = 0.15;
const N = 44;
const S = Array.from({ length: N + 1 }, (_, i) => Math.pow(i / N, 1.45));
const COVERS = new Set(['portada', 'contra']);
const FLOATS = 9;

const VS = `#version 300 es
layout(location=0) in vec3 p; layout(location=1) in vec3 n; layout(location=2) in vec3 u;
uniform mat4 M, SM; uniform vec2 off;
out vec3 P, Nn, U; out vec4 Q;
void main(){ P=p; Nn=n; U=u; Q=SM*vec4(p+n*.004,1.); gl_Position=M*vec4(p,1.); gl_Position.xy+=off*gl_Position.w; }`;

const FS = `#version 300 es
precision highp float; precision highp sampler2DShadow;
in vec3 P, Nn, U; in vec4 Q; out vec4 o;
uniform sampler2D tF, tB, wood; uniform sampler2DShadow sh;
uniform vec3 eye, L; uniform int mat; uniform vec2 cov; uniform vec4 box; uniform float alto; uniform mat4 PM; uniform vec4 g1, g2; uniform vec2 gw;
vec3 lin(vec3 c){ return pow(c, vec3(2.2)); }
float h1(vec2 q){ return fract(sin(dot(q, vec2(127.1,311.7)))*43758.5453); }
float vn(vec2 q){ vec2 i=floor(q), f=fract(q); f=f*f*(3.-2.*f); return mix(mix(h1(i),h1(i+vec2(1,0)),f.x), mix(h1(i+vec2(0,1)),h1(i+vec2(1,1)),f.x), f.y); }
float sombra(float r, float bias){
  vec3 q=Q.xyz*.5+.5; float s=0.;
  if(q.x<0.||q.x>1.||q.y<0.||q.y>1.) return 1.;
  for(int i=0;i<18;i++){ float a=float(i)*2.39996, d=sqrt((float(i)+.5)/18.)*r; s+=texture(sh, vec3(q.xy+vec2(cos(a),sin(a))*d, q.z-bias)); }
  return s/18.;
}
// Luz de lectura: un renglón (x0,y0,x1,y1) con los bordes difuminados.
float renglon(vec2 uv, vec4 g){
  vec2 b=vec2(.030,.0095);
  return smoothstep(g.x-b.x,g.x+.004,uv.x)*(1.-smoothstep(g.z-.004,g.z+b.x,uv.x))*smoothstep(g.y-b.y,g.y+.003,uv.y)*(1.-smoothstep(g.w-.003,g.w+b.y,uv.y));
}
void main(){
  vec3 V=normalize(eye-P), n=normalize(Nn); bool atras=dot(n,V)<0.; if(atras) n=-n;
  vec3 sun=vec3(1.,.89,.72)*1.42, cielo=vec3(.72,.66,.58)*.44, piso=vec3(.40,.25,.15)*.42;
  float nl=dot(n,L), d=length(P.xy-vec2(.1,.05));
  vec3 c, amb=mix(piso,cielo,n.z*.5+.5); float gloss=0., pot=30., s;
  if(mat==0){
    vec2 uv=U.xy; if(atras) uv.x=1.-uv.x;
    bool tapa=(atras?cov.y:cov.x)>.5; float luz=atras?0.:min(1.,renglon(uv,g1)*gw.x+renglon(uv,g2)*gw.y);
    vec3 t=lin((atras?texture(tB,uv):texture(tF,uv)).rgb);
    if(tapa){ c=t*(1.35+.35*luz)+vec3(.060,.034,.012)*luz; gloss=.055; pot=18.; nl=max(nl,0.); }
    else {
      float fib=vn(uv*vec2(420.,610.))*.5+vn(uv*vec2(90.,130.))*.5;
      c=t*vec3(.90,.835,.715)*(.965+.07*fib);
      c*=mix(vec3(1.),vec3(1.07,.86,.52),luz);
      nl=max((nl+.18)/1.18,0.);
      if(atras==false && nl<=0.) nl=0.;
    }
    amb*=U.z; s=sombra(.011,.0016); s=mix(s,1.,.10);
    sun*=mix(.72,1.,U.z);
  } else if(mat==1){
    float k=U.y*U.z*150.; float raya=vn(vec2(U.x*7.,k))*.6+vn(vec2(U.x*2.+9.,k*2.3))*.4;
    c=vec3(.98,.84,.62)*mix(.42,1.05,smoothstep(.22,.72,raya));
    if(U.y>1.-.006/max(U.z*.15,.004)) c=vec3(.012);
    c*=mix(1.,.62,U.y); nl=max(nl,0.)*.6+.42; s=mix(.55,1.,sombra(.008,.002));
  } else if(mat==2){ c=vec3(.012,.011,.011); gloss=.18; nl=max(nl,0.); s=sombra(.008,.002);
  } else {
    vec4 q=PM*vec4(P,1.); vec2 uv=vec2(.5+.5*q.x/q.w, .5-.5*q.y/q.w); vec3 w=texture(wood,uv).rgb;
    vec2 e=max(max(box.xy-P.xy,P.xy-box.zw),0.); float dd=length(e);
    s=dd>.8 ? 1. : sombra(.007,.0012)*.4+sombra(.040,.002)*.6;
    float ao=1.-.45*exp(-dd/(.03+alto*.30));
    o=vec4(w*mix(vec3(.40,.35,.34),vec3(1.),s)*ao,1.); return;
  }
  vec3 hv=normalize(L+V); float sp=pow(max(dot(n,hv),0.),pot)*gloss;
  vec3 col=c*(amb+sun*nl*s)+sp*sun*s*.55;
  col=col*(1.+col*.10)/(1.+col*.32);
  col=pow(col,vec3(1./2.2)); col+=(h1(gl_FragCoord.xy)-.5)*.008;
  o=vec4(col,1.);
}`;

const VD = `#version 300 es
layout(location=0) in vec3 p; uniform mat4 SM; void main(){ gl_Position=SM*vec4(p,1.); }`;
const FD = `#version 300 es
precision mediump float; void main(){}`;

type V3 = [number, number, number];
type Curve = { th: number[]; x: number[]; z: number[] };
type Group = { start: number; count: number; mat: number; f?: string | null; b?: string | null };

const mix = (a: number, b: number, t: number) => a + (b - a) * t;
const clamp = (v: number, a = 0, b = 1) => Math.min(b, Math.max(a, v));
const ease = (t: number) => t * t * t * (t * (6 * t - 15) + 10);
const norm = (v: V3): V3 => { const l = Math.hypot(...v); return [v[0] / l, v[1] / l, v[2] / l]; };
const cross = (a: V3, b: V3): V3 => [a[1] * b[2] - a[2] * b[1], a[2] * b[0] - a[0] * b[2], a[0] * b[1] - a[1] * b[0]];
const dot = (a: V3, b: V3) => a[0] * b[0] + a[1] * b[1] + a[2] * b[2];

function mul(a: Float32Array, b: Float32Array) {
  const o = new Float32Array(16);
  for (let i = 0; i < 4; i++) for (let j = 0; j < 4; j++) for (let k = 0; k < 4; k++) o[j * 4 + i] += a[k * 4 + i] * b[j * 4 + k];
  return o;
}
function lookAt(e: V3, c: V3, up: V3) {
  const z = norm([e[0] - c[0], e[1] - c[1], e[2] - c[2]]), x = norm(cross(up, z)), y = cross(z, x);
  return new Float32Array([x[0], y[0], z[0], 0, x[1], y[1], z[1], 0, x[2], y[2], z[2], 0, -dot(x, e), -dot(y, e), -dot(z, e), 1]);
}

/** Forma en reposo de una mitad: sale del lomo a la altura z0 y termina a la altura t. */
function rest(t: number, z0: number, open: number): Curve {
  const lam = z0 > t ? 0.24 : 0.07;
  const crown = open * (0.012 + 0.022 * clamp(t / 0.06));
  const h = (x: number) => t + (z0 - t) * Math.exp(-Math.pow(x / lam, z0 > t ? 1.5 : 1)) + crown * Math.sin(Math.PI * Math.pow(Math.min(x, 1), 0.62)) * (1 - 0.25 * x);
  const xs = [0], zs = [h(0)], th: number[] = [];
  let x = 0, len = 0, k = 1, px = 0, pz = zs[0];
  const d = 0.0025;
  while (k <= N && x < 1.3) {
    const z1 = h(x), z2 = h(x + d), l = Math.hypot(d, z2 - z1);
    while (k <= N && len + l >= S[k] - 1e-9) {
      const q = (S[k] - len) / l, nx = x + d * q, nz = mix(z1, z2, q);
      th.push(Math.atan2(nz - pz, nx - px)); xs.push(nx); zs.push(nz); px = nx; pz = nz; k++;
    }
    len += l; x += d;
  }
  return { th, x: xs, z: zs };
}

/** Lo que se mueve al pasar: una hoja, varias seguidas, o la tapa que abre o cierra. */
export type Giro = 'una' | 'varias' | 'abre' | 'cierra';

export class Libro3D {
  private gl: WebGL2RenderingContext;
  private prog!: WebGLProgram; private dep!: WebGLProgram;
  private u: Record<string, WebGLUniformLocation | null> = {};
  private vbo!: WebGLBuffer; private fbo!: WebGLFramebuffer; private smap!: WebGLTexture;
  private tex = new Map<string, WebGLTexture>(); private blank!: WebGLTexture; private plates: Partial<Record<FilmKind, WebGLTexture>> = {};
  private q = 1; private prev = 0; private slow = 0;
  private slides: Slide[] = []; private k = 0;
  private anim: { a: number; b: number; back: boolean; t0: number; dur: number } | null = null;
  private raf = 0; private dead = false; private data: number[] = []; private groups: Group[] = [];
  private ins: Insets = { top: 60, bottom: 24, side: 90 }; private w = 1; private h = 1;
  private view: { d: number; x: number; y: number }[] = [];
  private par = [0, 0]; private parT = [0, 0];
  private L = norm([-0.62, 0.36, 0.72]); private SM: Float32Array;
  private last: { M: Float32Array; off: [number, number] } | null = null;
  /** Renglón que se está leyendo y el anterior, que se apaga mientras se enciende el nuevo. */
  private lit: { page: string; now: number[] | null; was: number[] | null; t0: number } | null = null;
  onSettle: () => void = () => {};

  constructor(private canvas: HTMLCanvasElement, private base: string) {
    const gl = canvas.getContext('webgl2', { antialias: true, alpha: false, powerPreference: 'high-performance' });
    if (!gl) throw new Error('sin webgl2');
    this.gl = gl;
    const mk = (v: string, f: string) => {
      const p = gl.createProgram()!;
      for (const [t, s] of [[gl.VERTEX_SHADER, v], [gl.FRAGMENT_SHADER, f]] as [number, string][]) {
        const sh = gl.createShader(t)!; gl.shaderSource(sh, s); gl.compileShader(sh);
        if (!gl.getShaderParameter(sh, gl.COMPILE_STATUS)) throw new Error(gl.getShaderInfoLog(sh) ?? 'shader');
        gl.attachShader(p, sh);
      }
      gl.linkProgram(p); if (!gl.getProgramParameter(p, gl.LINK_STATUS)) throw new Error(gl.getProgramInfoLog(p) ?? 'link');
      return p;
    };
    this.prog = mk(VS, FS); this.dep = mk(VD, FD);
    for (const n of ['M', 'SM', 'off', 'tF', 'tB', 'wood', 'sh', 'eye', 'L', 'mat', 'cov', 'box', 'alto', 'PM', 'g1', 'g2', 'gw']) this.u[n] = gl.getUniformLocation(this.prog, n);
    this.vbo = gl.createBuffer()!; gl.bindBuffer(gl.ARRAY_BUFFER, this.vbo);
    [0, 1, 2].forEach((i) => { gl.enableVertexAttribArray(i); gl.vertexAttribPointer(i, 3, gl.FLOAT, false, FLOATS * 4, i * 12); });
    this.smap = gl.createTexture()!; gl.bindTexture(gl.TEXTURE_2D, this.smap);
    gl.texStorage2D(gl.TEXTURE_2D, 1, gl.DEPTH_COMPONENT24, 2048, 2048);
    for (const [a, b] of [[gl.TEXTURE_MIN_FILTER, gl.LINEAR], [gl.TEXTURE_MAG_FILTER, gl.LINEAR], [gl.TEXTURE_WRAP_S, gl.CLAMP_TO_EDGE], [gl.TEXTURE_WRAP_T, gl.CLAMP_TO_EDGE], [gl.TEXTURE_COMPARE_MODE, gl.COMPARE_REF_TO_TEXTURE], [gl.TEXTURE_COMPARE_FUNC, gl.LEQUAL]]) gl.texParameteri(gl.TEXTURE_2D, a, b);
    this.fbo = gl.createFramebuffer()!; gl.bindFramebuffer(gl.FRAMEBUFFER, this.fbo);
    gl.framebufferTexture2D(gl.FRAMEBUFFER, gl.DEPTH_ATTACHMENT, gl.TEXTURE_2D, this.smap, 0);
    gl.bindFramebuffer(gl.FRAMEBUFFER, null);
    const lv = lookAt([this.L[0] * 4, this.L[1] * 4, this.L[2] * 4], [0, 0, 0], [0, 1, 0]);
    this.SM = mul(new Float32Array([1 / 1.75, 0, 0, 0, 0, 1 / 1.45, 0, 0, 0, 0, -1 / 2.5, 0, 0, 0, -4 / 2.5, 1]), lv);
    this.blank = this.solid([255, 255, 255]);
    
    gl.enable(gl.DEPTH_TEST);
  }

  private solid(c: number[]) {
    const gl = this.gl, t = gl.createTexture()!; gl.bindTexture(gl.TEXTURE_2D, t);
    gl.texImage2D(gl.TEXTURE_2D, 0, gl.RGBA, 1, 1, 0, gl.RGBA, gl.UNSIGNED_BYTE, new Uint8Array([...c, 255])); return t;
  }
  private load(name: string, c: number[]) {
    const gl = this.gl, t = this.solid(c), img = new Image();
    img.onload = () => {
      if (this.dead) return;
      gl.bindTexture(gl.TEXTURE_2D, t); gl.texImage2D(gl.TEXTURE_2D, 0, gl.RGBA, gl.RGBA, gl.UNSIGNED_BYTE, img); gl.generateMipmap(gl.TEXTURE_2D);
      const w = gl.CLAMP_TO_EDGE;
      gl.texParameteri(gl.TEXTURE_2D, gl.TEXTURE_WRAP_S, w); gl.texParameteri(gl.TEXTURE_2D, gl.TEXTURE_WRAP_T, w);
      gl.texParameteri(gl.TEXTURE_2D, gl.TEXTURE_MIN_FILTER, gl.LINEAR_MIPMAP_LINEAR);
      const an = gl.getExtension('EXT_texture_filter_anisotropic');
      if (an) gl.texParameterf(gl.TEXTURE_2D, an.TEXTURE_MAX_ANISOTROPY_EXT, Math.min(8, gl.getParameter(an.MAX_TEXTURE_MAX_ANISOTROPY_EXT)));
      this.wake();
    };
    img.src = `${this.base}${name}.webp`; return t;
  }
  private get(name?: string | null) {
    if (!name) return this.blank;
    let t = this.tex.get(name);
    if (!t) { t = this.load(name, COVERS.has(name) ? [20, 18, 17] : [255, 255, 255]); this.tex.set(name, t); }
    return t;
  }

  setSlides(s: Slide[], index: number) { this.slides = s; this.k = clamp(index, 0, s.length - 1); this.anim = null; this.preload(); this.wake(); }
  private preload() { for (let i = this.k - 1; i <= this.k + 2; i++) { const s = this.slides[i]; if (s) { this.get(s.l); this.get(s.r); } } }

  /** Pasa a la diapositiva vecina con la hoja en movimiento. Devuelve qué se mueve, para que suene lo mismo que se ve. */
  goTo(i: number, still = false): Giro | null {
    if (i === this.k || !this.slides[i]) return null;
    const closes = Boolean(this.slides[i].closed);
    const back = i < this.k, a = Math.min(i, this.k), b = Math.max(i, this.k);
    this.k = i; this.preload();
    const jump = this.slides[b].f - this.slides[a].f > 0.15 && (!this.slides[b].closed || Boolean(this.slides[a].closed));
    this.anim = still ? null : { a, b, back, t0: performance.now(), dur: jump ? 1700 : this.slides[a].closed || this.slides[b].closed ? 1350 : 1150 };
    if (still) this.onSettle();
    this.wake();
    if (still) return null;
    return jump ? 'varias' : closes ? 'cierra' : this.slides[a].closed || this.slides[b].closed ? 'abre' : 'una';
  }

  /** Ilumina un renglón de una página (fracciones de la hoja). Sin renglón, apaga la luz. */
  guide(page: string, box: number[] | null) {
    if (!box && !this.lit?.now) return;
    if (this.lit && this.lit.page === page && this.lit.now === box) return;
    this.lit = { page: box ? page : this.lit!.page, now: box, was: this.lit && (!box || this.lit.page === page) ? this.lit.now : null, t0: performance.now() };
    this.wake();
  }

  resize(ins: Insets) {
    const r = this.canvas.getBoundingClientRect(); if (!r.width) return;
    this.w = r.width; this.h = r.height; this.ins = ins;
    const dpr = this.q * Math.min(window.devicePixelRatio || 1, 2) * (this.w * this.h < 900000 && (window.devicePixelRatio || 1) < 1.5 ? 1.5 : 1);
    this.canvas.width = Math.round(this.w * dpr); this.canvas.height = Math.round(this.h * dpr);
    this.fit(); this.wake();
  }

  pointer(x: number, y: number) { this.parT = [clamp(x, -1, 1), clamp(y, -1, 1)]; this.wake(); }

  private camera(d: number, yaw = 0, tilt = 0) {
    const a = 0.33 + tilt, c: V3 = [0, 0, 0.04];
    const e: V3 = [Math.sin(yaw) * d * Math.cos(a), -Math.sin(a) * d, c[2] + Math.cos(a) * Math.cos(yaw) * d];
    const f = 1 / Math.tan(0.19), n = 0.5, far = 40;
    const P = new Float32Array([f * this.h / this.w, 0, 0, 0, 0, f, 0, 0, 0, 0, (far + n) / (n - far), -1, 0, 0, 2 * far * n / (n - far), 0]);
    return { e, M: mul(P, lookAt(e, c, [0, 1, 0])) };
  }
  private static pt(M: Float32Array, x: number, y: number, z: number) {
    const w = M[3] * x + M[7] * y + M[11] * z + M[15];
    return [(M[0] * x + M[4] * y + M[8] * z + M[12]) / w, (M[1] * x + M[5] * y + M[9] * z + M[13]) / w];
  }
  private bounds(M: Float32Array, x0: number, x1: number) {
    let l = 9, r = -9, b = 9, t = -9;
    for (const x of [x0, x1]) for (const y of [-H - 0.05, H]) for (const z of [0, T]) { const [u, v] = Libro3D.pt(M, x, y, z); l = Math.min(l, u); r = Math.max(r, u); b = Math.min(b, v); t = Math.max(t, v); }
    return { l: (l * this.w) / 2, r: (r * this.w) / 2, b: (b * this.h) / 2, t: (t * this.h) / 2 };
  }
  /** Distancia y encuadre: el libro entero si cabe; si no, la página derecha completa y parte de la izquierda. */
  private fit() {
    const W = this.w - 2 * this.ins.side, A = this.h - this.ins.top - this.ins.bottom;
    let lo = 1.5, hi = 36;
    for (let i = 0; i < 40; i++) {
      const d = (lo + hi) / 2, m = this.camera(d).M, q = this.bounds(m, -0.14, 1.05);
      if (q.r - q.l > W || q.t - q.b > A) lo = d; else hi = d;
    }
    const m = this.camera(hi).M, cy = (this.ins.bottom - this.ins.top) / 2;
    const all = this.bounds(m, -1.05, 1.05), y = cy - (all.t + all.b) / 2;
    const x = all.r - all.l <= W + 1 ? -(all.r + all.l) / 2 : W / 2 - all.r;
    const fr = this.bounds(m, -0.02, 1.04), bk = this.bounds(m, -1.04, 0.02);
    this.view = [{ d: hi, x: -(fr.l + fr.r) / 2, y }, { d: hi, x, y }, { d: hi, x: -(bk.l + bk.r) / 2, y }];
  }

  private kind(): FilmKind { return this.w >= 900 ? 'ancha' : 'angosta'; }
  /** Escala y posición del libro cerrado, para empalmar la secuencia de llegada con el libro 3D (px desde el centro). */
  closedView() {
    if (!this.view.length) return null;
    const M = this.camera(this.view[0].d).M, px = (x: number, z: number) => { const [u, v] = Libro3D.pt(M, x, 0, z); return [(u * this.w) / 2, (v * this.h) / 2]; };
    const c = px(0.5, 0.06);
    return { ppu: px(1, 0)[0] - px(0, 0)[0], x: c[0] + this.view[0].x, y: c[1] + this.view[0].y };
  }
  /** Cámara con la que se generó el plato de la mesa. */
  private plateCam() {
    const F = FILM[this.kind()], a = 0.33, f = F.h / Math.tan(0.19);
    const v = lookAt([0, -Math.sin(a) * F.d, 0.04 + Math.cos(a) * F.d], [0, 0, 0.04], [0, 1, 0]);
    return mul(new Float32Array([f / F.pw, 0, 0, 0, 0, f / F.ph, 0, 0, 0, (-2 * F.oy) / F.ph, 0, -1, 0, 0, 0, 0]), v);
  }

  /** Posición en pantalla (px, relativa al lienzo) de un punto de la hoja. */
  project(x: number, y: number, z = T) {
    if (!this.last) return { x: 0, y: 0 };
    const [u, v] = Libro3D.pt(this.last.M, x, y * H, z);
    return { x: ((u + this.last.off[0] + 1) / 2) * this.w, y: ((1 - v - this.last.off[1]) / 2) * this.h };
  }

  private wake() { if (!this.raf && !this.dead) this.raf = requestAnimationFrame(this.frame); }

  private v(p: V3, n: V3, u: number, v: number, w: number) { this.data.push(p[0], p[1], p[2], n[0], n[1], n[2], u, v, w); }
  /** Rejilla de filas × columnas a triángulos. */
  private grid(rows: number, cols: number, at: (i: number, j: number) => [V3, V3, number, number, number], g: Omit<Group, 'start' | 'count'>) {
    const start = this.data.length / FLOATS;
    const P: [V3, V3, number, number, number][][] = [];
    for (let i = 0; i <= rows; i++) { P.push([]); for (let j = 0; j <= cols; j++) P[i].push(at(i, j)); }
    for (let i = 0; i < rows; i++) for (let j = 0; j < cols; j++) for (const [a, b] of [[0, 0], [1, 0], [1, 1], [0, 0], [1, 1], [0, 1]]) this.v(...P[i + a][j + b]);
    this.groups.push({ ...g, start, count: this.data.length / FLOATS - start });
  }

  /** Mitad del libro: superficie, cantos y lomo. */
  private block(side: 1 | -1, c: Curve, t: number, open: number, img: string | null) {
    const nrm = (j: number): V3 => { const a = (c.th[Math.max(0, j - 1)] + c.th[Math.min(N - 1, j)]) / 2; return [-Math.sin(a) * side, 0, Math.cos(a)]; };
    this.grid(6, N, (i, j) => {
      const y = H - (2 * H * i) / 6;
      return [[side * c.x[j], y, c.z[j]], nrm(j), side > 0 ? S[j] : 1 - S[j], i / 6, 1 - 0.62 * open * Math.exp(-S[j] / 0.045)];
    }, { mat: 0, f: img });
    const sp = (0.05 * t) / T * open + 0.006, tr = t / T;
    const low = (j: number) => Math.max(0, c.z[j] - t);
    for (const e of [-1, 1]) this.grid(1, N, (i, j) => [[side * (c.x[j] + sp * i * Math.pow(S[j], 5)), e * (H + (e < 0 ? sp * 0.7 * i : 0)), i ? low(j) : c.z[j]], [0, e, 0.25], S[j], i, tr], { mat: 1 });
    this.grid(1, 8, (i, j) => {
      const y = -H + (2 * H * j) / 8;
      return [[side * (c.x[N] + sp * i), y - (j === 0 ? sp * 0.7 * i : 0), i ? low(N) : c.z[N]], [side, 0, 0.35], j / 4, i, tr];
    }, { mat: 1 });
    if (open < 0.98) this.grid(1, 1, (i, j) => [[-side * 0.004 * i, j ? H : -H, i ? 0 : c.z[0]], [-side, 0, 0.1], 0, 0, 0], { mat: 2 });
  }

  /** Hoja en movimiento: a = 0 en reposo a la derecha, 1 a la izquierda. */
  private leaf(p: number, R: Curve, Lf: Curve, z0: number, f: string | null, b: string | null, lift: number, stiff: number, open: number) {
    const rows = 12, air = Math.sin(Math.PI * p);
    const col: { x: number[]; z: number[]; n: V3[] }[] = [];
    for (let i = 0; i <= rows; i++) {
      const y = i / rows - 0.5, q = ease(clamp(p + 0.055 * y * air * stiff));
      let x = 0, z = z0 + lift; const X = [x], Z = [z], th: number[] = [];
      for (let j = 0; j < N; j++) {
        const s = (S[j] + S[j + 1]) / 2;
        const curl = stiff * (0.62 * Math.sin(2 * Math.PI * p) * (s - 0.42) + 0.10 * air * Math.sin(3.1 * s + 2.4 * y));
        const a = clamp(q + curl * air * 0.75, 0, 1);
        const t = mix(R.th[j], Math.PI - Lf.th[j], a);
        th.push(t); x += Math.cos(t) * (S[j + 1] - S[j]); z += Math.sin(t) * (S[j + 1] - S[j]);
        // Nunca atraviesa la mitad sobre la que descansa.
        const C = x >= 0 ? R : Lf, xa = Math.abs(x); let k = 0; while (k < N - 1 && C.x[k + 1] < xa) k++;
        const floor = mix(C.z[k], C.z[k + 1], clamp((xa - C.x[k]) / (C.x[k + 1] - C.x[k]))) + lift;
        if (xa < C.x[N] && z < floor) z = floor;
        X.push(x); Z.push(z);
      }
      const n: V3[] = X.map((_, j) => { const a = Math.max(0, j - 1), b2 = Math.min(N, j + 1); const dx = X[b2] - X[a], dz = Z[b2] - Z[a], l = Math.hypot(dx, dz) || 1; return [-dz / l, 0, dx / l]; });
      col.push({ x: X, z: Z, n });
    }
    this.grid(rows, N, (i, j) => [[col[i].x[j], H - (2 * H * i) / rows, col[i].z[j]], col[i].n[j], S[j], i / rows, 1 - 0.62 * open * Math.exp(-S[j] / 0.045)], { mat: 0, f, b });
  }

  private frame = (now: number) => {
    this.raf = 0; if (this.dead || !this.slides.length || !this.view.length) return;
    const gl = this.gl;
    // Si el equipo no da abasto, baja la resolución antes que la fluidez.
    const dt = now - this.prev; this.prev = now;
    if (this.anim && dt < 250) this.slow = this.slow * 0.9 + (dt > 40 ? 0.1 : 0);
    if (this.slow > 0.75 && this.q > 0.6) { this.slow = 0; this.q *= 0.8; this.resize(this.ins); }
    let p = 1, done = false;
    if (this.anim) { p = clamp((now - this.anim.t0) / this.anim.dur); if (p >= 1) { done = true; this.anim = null; } }
    const an = this.anim, A = an ? this.slides[an.a] : this.slides[this.k], B = an ? this.slides[an.b] : A;
    if (an?.back) p = 1 - p;
    const e = an ? ease(p) : 0;
    const op = (s: Slide) => (s.closed ? 0 : 1), cv = (s: Slide) => (s.closed === 'front' ? 0 : s.closed === 'back' ? 2 : 1);
    const both = Boolean(an && A.closed && B.closed);
    const open = both ? Math.sin(Math.PI * e) : mix(op(A), op(B), e), f = mix(A.f, B.f, e), tL = T * f, tR = T * (1 - f);
    const z0 = Math.max(0.03, Math.max(tL, tR) - 0.07 * open);
    const R = rest(Math.max(tR, 0.003), z0, open), Lf = rest(Math.max(tL, 0.003), z0, open);

    this.data = []; this.groups = [];
    const q = 6; this.grid(1, 1, (i, j) => [[j ? q : -q, i ? -q : q, 0], [0, 0, 1], 0, 0, 0], { mat: 3 });
    const showL = A.closed !== 'front' || both, showR = B.closed !== 'back' || both;
    if (showL) this.block(-1, Lf, Math.max(tL, 0.003), open, A.l);
    if (showR) this.block(1, R, Math.max(tR, 0.003), open, B.r);
    if (an) {
      const jump = both || (B.f - A.f > 0.15 && !B.closed), n = jump ? 6 : 1, stiff = A.closed || B.closed ? 0.42 : 1;
      for (let i = 0; i < n; i++) {
        const lag = n > 1 ? (i / (n - 1)) * 0.42 : 0, pi = clamp((p - lag) / (1 - (n > 1 ? 0.42 : 0)));
        this.leaf(pi, R, Lf, z0, i === 0 ? A.r : null, i === n - 1 ? B.l : null, 0.0022 + 0.0012 * (pi < 0.5 ? n - i : i), stiff, open);
      }
    }

    // Cámara
    this.par = [mix(this.par[0], this.parT[0], 0.08), mix(this.par[1], this.parT[1], 0.08)];
    const c = mix(cv(A), cv(B), e), i0 = Math.min(1, Math.floor(c)), g = c - i0, va = this.view[i0], vb = this.view[i0 + 1];
    const cam = this.camera(mix(va.d, vb.d, g), this.par[0] * 0.045, this.par[1] * 0.03);
    const off: [number, number] = [(mix(va.x, vb.x, g) / this.w) * 2, (mix(va.y, vb.y, g) / this.h) * 2];
    this.last = { M: cam.M, off };

    gl.bindBuffer(gl.ARRAY_BUFFER, this.vbo); gl.bufferData(gl.ARRAY_BUFFER, new Float32Array(this.data), gl.DYNAMIC_DRAW);
    gl.useProgram(this.dep); gl.bindFramebuffer(gl.FRAMEBUFFER, this.fbo); gl.viewport(0, 0, 2048, 2048); gl.clear(gl.DEPTH_BUFFER_BIT);
    gl.uniformMatrix4fv(gl.getUniformLocation(this.dep, 'SM'), false, this.SM);
    for (const x of this.groups) if (x.mat !== 3) gl.drawArrays(gl.TRIANGLES, x.start, x.count);
    gl.bindFramebuffer(gl.FRAMEBUFFER, null); gl.viewport(0, 0, this.canvas.width, this.canvas.height); gl.clearColor(0.06, 0.035, 0.02, 1); gl.clear(gl.COLOR_BUFFER_BIT | gl.DEPTH_BUFFER_BIT);
    gl.useProgram(this.prog); const u = this.u;
    gl.uniformMatrix4fv(u.M, false, cam.M); gl.uniformMatrix4fv(u.SM, false, this.SM); gl.uniform2f(u.off, off[0], off[1]);
    gl.uniform3fv(u.eye, cam.e); gl.uniform3fv(u.L, this.L); gl.uniform1i(u.tF, 0); gl.uniform1i(u.tB, 1); gl.uniform1i(u.wood, 2); gl.uniform1i(u.sh, 3);
    gl.uniform4f(u.box, showL ? -1 : 0, -H, showR ? 1 : 0, H); gl.uniform1f(u.alto, T * 0.6); gl.uniformMatrix4fv(u.PM, false, this.plateCam());
    gl.activeTexture(gl.TEXTURE2); gl.bindTexture(gl.TEXTURE_2D, (this.plates[this.kind()] ??= this.load(`plato-${this.kind()}`, [58, 34, 21]))); gl.activeTexture(gl.TEXTURE3); gl.bindTexture(gl.TEXTURE_2D, this.smap);
    const li = this.lit, lk = li ? clamp((now - li.t0) / 420) : 0, le = lk * lk * (3 - 2 * lk), none = [0, 0, 0, 0];
    gl.uniform4fv(u.g1, li?.now ?? none); gl.uniform4fv(u.g2, li?.was ?? none);
    // De adelante hacia atrás: lo tapado no se calcula.
    for (let i = this.groups.length - 1; i >= 0; i--) {
      const x = this.groups[i];
      gl.activeTexture(gl.TEXTURE1); gl.bindTexture(gl.TEXTURE_2D, this.get(x.b)); gl.activeTexture(gl.TEXTURE0); gl.bindTexture(gl.TEXTURE_2D, this.get(x.f));
      gl.uniform2f(u.cov, COVERS.has(x.f ?? '') ? 1 : 0, COVERS.has(x.b ?? '') ? 1 : 0); gl.uniform1i(u.mat, x.mat);
      const on = li && x.f === li.page; gl.uniform2f(u.gw, on && li.now ? le : 0, on && li.was ? 1 - le : 0); gl.drawArrays(gl.TRIANGLES, x.start, x.count);
    }
    if (done) this.onSettle();
    if (this.anim || (li && lk < 1) || Math.abs(this.par[0] - this.parT[0]) + Math.abs(this.par[1] - this.parT[1]) > 0.004) this.wake();
  };

  destroy() { this.dead = true; cancelAnimationFrame(this.raf); this.gl.getExtension('WEBGL_lose_context')?.loseContext(); }
}
