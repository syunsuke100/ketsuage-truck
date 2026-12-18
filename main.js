import * as THREE from 'three';
import { OrbitControls } from 'three/addons/controls/OrbitControls.js';
import { RoomEnvironment } from 'three/addons/environments/RoomEnvironment.js';
import { RoundedBoxGeometry } from 'three/addons/geometries/RoundedBoxGeometry.js';
import { Sky } from 'three/addons/objects/Sky.js';

/* ================= 小道具 ================= */
const $ = id => document.getElementById(id);
const clamp = (v, a = 0, b = 1) => Math.min(b, Math.max(a, v));
const lerp = (a, b, t) => a + (b - a) * t;
const ease = t => t < .5 ? 2 * t * t : 1 - ((-2 * t + 2) ** 2) / 2;
const smooth = (e0, e1, x) => { const t = clamp((x - e0) / (e1 - e0)); return t * t * (3 - 2 * t); };
const V3 = THREE.Vector3;
const TEST = location.hash === '#test';
const calm = !!(window.matchMedia && matchMedia('(prefers-reduced-motion: reduce)').matches);
const TAU = Math.PI * 2;
const I18N = window.I18N || { t: k => k, num: (n, d) => Number(n).toFixed(d), onChange() {}, lang: 'ja' };
const T = (k, ...a) => I18N.t(k, ...a);

function hash3(x, y, z) {
  let h = Math.imul(x | 0, 374761393) ^ Math.imul(y | 0, 668265263) ^ Math.imul(z | 0, 1440662683);
  h = Math.imul(h ^ (h >>> 13), 1274126177);
  return ((h ^ (h >>> 16)) >>> 0) / 4294967295;
}
function vnoise(x, y, z) {
  const xi = Math.floor(x), yi = Math.floor(y), zi = Math.floor(z);
  const xf = x - xi, yf = y - yi, zf = z - zi;
  const u = xf * xf * (3 - 2 * xf), v = yf * yf * (3 - 2 * yf), w = zf * zf * (3 - 2 * zf);
  const c = (a, b, d) => hash3(xi + a, yi + b, zi + d);
  return lerp(lerp(lerp(c(0, 0, 0), c(1, 0, 0), u), lerp(c(0, 1, 0), c(1, 1, 0), u), v),
              lerp(lerp(c(0, 0, 1), c(1, 0, 1), u), lerp(c(0, 1, 1), c(1, 1, 1), u), v), w);
}
const fbm = (x, y, z) => vnoise(x, y, z) * .55 + vnoise(x * 2.03 + 7, y * 2.03, z * 2.03) * .3 + vnoise(x * 4.1, y * 4.1 + 3, z * 4.1) * .15;
const tnoise = (u, v, fu, fr, seed) => fbm(u * fu + seed, Math.cos(v * TAU) * fr + seed * 1.7, Math.sin(v * TAU) * fr);

function crPoint(p0, p1, p2, p3, t, o) {
  const t2 = t * t, t3 = t2 * t;
  o.x = .5 * (2 * p1.x + (-p0.x + p2.x) * t + (2 * p0.x - 5 * p1.x + 4 * p2.x - p3.x) * t2 + (-p0.x + 3 * p1.x - 3 * p2.x + p3.x) * t3);
  o.y = .5 * (2 * p1.y + (-p0.y + p2.y) * t + (2 * p0.y - 5 * p1.y + 4 * p2.y - p3.y) * t2 + (-p0.y + 3 * p1.y - 3 * p2.y + p3.y) * t3);
  o.z = .5 * (2 * p1.z + (-p0.z + p2.z) * t + (2 * p0.z - 5 * p1.z + 4 * p2.z - p3.z) * t2 + (-p0.z + 3 * p1.z - 3 * p2.z + p3.z) * t3);
}
function crTan(p0, p1, p2, p3, t, o) {
  const t2 = t * t;
  o.x = .5 * ((-p0.x + p2.x) + 2 * (2 * p0.x - 5 * p1.x + 4 * p2.x - p3.x) * t + 3 * (-p0.x + 3 * p1.x - 3 * p2.x + p3.x) * t2);
  o.y = .5 * ((-p0.y + p2.y) + 2 * (2 * p0.y - 5 * p1.y + 4 * p2.y - p3.y) * t + 3 * (-p0.y + 3 * p1.y - 3 * p2.y + p3.y) * t2);
  o.z = .5 * ((-p0.z + p2.z) + 2 * (2 * p0.z - 5 * p1.z + 4 * p2.z - p3.z) * t + 3 * (-p0.z + 3 * p1.z - 3 * p2.z + p3.z) * t2);
}
function kin(knots, vals, s) {
  let i = 0;
  while (i < knots.length - 2 && knots[i + 1] < s) i++;
  const t = clamp((s - knots[i]) / (knots[i + 1] - knots[i]));
  const v0 = vals[Math.max(0, i - 1)], v1 = vals[i], v2 = vals[i + 1], v3 = vals[Math.min(vals.length - 1, i + 2)];
  return .5 * (2 * v1 + (-v0 + v2) * t + (2 * v0 - 5 * v1 + 4 * v2 - v3) * t * t + (-v0 + 3 * v1 - 3 * v2 + v3) * t * t * t);
}
function canvasTex(w, h, draw, srgb = true) {
  const c = document.createElement('canvas'); c.width = w; c.height = h;
  draw(c.getContext('2d'), w, h);
  const t = new THREE.CanvasTexture(c);
  if (srgb) t.colorSpace = THREE.SRGBColorSpace;
  t.wrapS = t.wrapT = THREE.RepeatWrapping;
  t.anisotropy = 4;
  return t;
}
const rnd = (a, b) => a + Math.random() * (b - a);

/* ================= レンダラー ================= */
const stageEl = $('stage'), canvas = $('gl'), loadingEl = $('loading');
let renderer;
try {
  renderer = new THREE.WebGLRenderer({ canvas, antialias: true, powerPreference: 'high-performance' });
} catch (e) {
  loadingEl.textContent = T('loadingFail');
  const sm = document.createElement('small'); sm.textContent = T('loadingFailSub'); loadingEl.appendChild(sm);
  throw e;
}
let dpr = Math.min(window.devicePixelRatio || 1, 2);
renderer.setPixelRatio(dpr);
renderer.outputColorSpace = THREE.SRGBColorSpace;
renderer.toneMapping = THREE.ACESFilmicToneMapping;
renderer.toneMappingExposure = 1.05;
renderer.shadowMap.enabled = true;
renderer.shadowMap.type = THREE.PCFSoftShadowMap;

const scene = new THREE.Scene();
const camera = new THREE.PerspectiveCamera(38, 1, 0.05, 5000);
const controls = new OrbitControls(camera, canvas);
controls.enableDamping = true;
controls.dampingFactor = 0.08;
controls.enablePan = false;
controls.rotateSpeed = 0.7;
const pmrem = new THREE.PMREMGenerator(renderer);
const roomEnv = pmrem.fromScene(new RoomEnvironment(renderer), 0.04).texture;

/* ================= 毛（シェル法） ================= */
const furNoise = (() => {
  const N = 128, d = new Uint8Array(N * N * 4);
  for (let i = 0; i < N * N; i++) { d[i * 4] = Math.random() * 255; d[i * 4 + 1] = Math.random() * 255; d[i * 4 + 3] = 255; }
  const t = new THREE.DataTexture(d, N, N);
  t.wrapS = t.wrapT = THREE.RepeatWrapping;
  t.magFilter = t.minFilter = THREE.NearestFilter;
  t.needsUpdate = true;
  return t;
})();
function furMat(len, scale, shells) {
  const m = new THREE.MeshStandardMaterial({ vertexColors: true, roughness: 1, metalness: 0, envMapIntensity: 0.45 });
  m.defines = { USE_UV: '' };
  const u = { furLen: { value: len }, shells: { value: shells }, furNoise: { value: furNoise }, furScale: { value: new THREE.Vector2(scale[0], scale[1]) }, furFade: { value: 0 } };
  m.userData.u = u;
  m.onBeforeCompile = s => {
    Object.assign(s.uniforms, u);
    s.vertexShader = 'uniform float furLen;\nuniform float shells;\nattribute float fm;\nvarying float vShell;\nvarying float vFm;\n' +
      s.vertexShader.replace('#include <begin_vertex>', `#include <begin_vertex>
        float shl = float(gl_InstanceID + 1) / shells;
        vShell = shl; vFm = fm;
        transformed += normalize(objectNormal) * furLen * shl * fm;
        transformed.y -= furLen * 0.28 * shl * shl * fm;`);
    s.fragmentShader = 'uniform sampler2D furNoise;\nuniform vec2 furScale;\nuniform float furFade;\nvarying float vShell;\nvarying float vFm;\n' +
      s.fragmentShader.replace('#include <color_fragment>', `#include <color_fragment>
        vec2 fuv = vUv * furScale;
        vec4 fn = texture2D(furNoise, fuv);
        vec2 cell = fract(fuv) - 0.5 + (fn.g - 0.5) * 0.35;
        float taper = (1.0 - vShell) * (0.75 + fn.r * 0.55);
        if (length(cell) * 2.0 > taper || fn.r < vShell * 0.5 + furFade || vShell > vFm + 0.001) discard;
        diffuseColor.rgb *= mix(0.6, 1.08, vShell);`);
  };
  m.customProgramCacheKey = () => 'fur-shell-v1';
  return m;
}

class Tube {
  constructor(rings, segs) {
    this.rings = rings; this.segs = segs;
    const n = rings * (segs + 1); this.n = n;
    const geo = new THREE.BufferGeometry();
    this.posA = new THREE.BufferAttribute(new Float32Array(n * 3), 3).setUsage(THREE.DynamicDrawUsage);
    this.norA = new THREE.BufferAttribute(new Float32Array(n * 3), 3).setUsage(THREE.DynamicDrawUsage);
    const uv = new Float32Array(n * 2);
    for (let i = 0; i < rings; i++) for (let j = 0; j <= segs; j++) { const k = i * (segs + 1) + j; uv[k * 2] = i / (rings - 1); uv[k * 2 + 1] = j / segs; }
    const idx = [];
    for (let i = 0; i < rings - 1; i++) for (let j = 0; j < segs; j++) { const a = i * (segs + 1) + j, b = a + segs + 1; idx.push(a, b, a + 1, b, b + 1, a + 1); }
    geo.setAttribute('position', this.posA);
    geo.setAttribute('normal', this.norA);
    geo.setAttribute('uv', new THREE.BufferAttribute(uv, 2));
    geo.setAttribute('fm', new THREE.BufferAttribute(new Float32Array(n).fill(1), 1));
    geo.setIndex(idx);
    this.geo = geo;
    this.r = { c: new V3(), T: new V3(), U: new V3(), S: new V3(), ru: 0, rd: 0, rs: 0 };
    this.T0 = new V3(); this.T1 = new V3();
    this.cy = []; this.sz = [];
    for (let j = 0; j <= segs; j++) { const ph = j / segs * TAU; this.cy.push(-Math.cos(ph)); this.sz.push(Math.sin(ph)); }
  }
  setColors(fn) {
    const col = new Float32Array(this.n * 3);
    for (let i = 0; i < this.rings; i++) for (let j = 0; j <= this.segs; j++) {
      const k = i * (this.segs + 1) + j, c = fn(i / (this.rings - 1), j / this.segs);
      col[k * 3] = c.r; col[k * 3 + 1] = c.g; col[k * 3 + 2] = c.b;
    }
    this.geo.setAttribute('color', new THREE.BufferAttribute(col, 3));
  }
  setMask(fn) {
    const a = this.geo.attributes.fm.array;
    for (let i = 0; i < this.rings; i++) for (let j = 0; j <= this.segs; j++) a[i * (this.segs + 1) + j] = fn(i / (this.rings - 1), j / this.segs, i, j);
    this.geo.attributes.fm.needsUpdate = true;
  }
  update(ringFn) {
    const P = this.posA.array, r = this.r, S1 = this.segs + 1;
    for (let i = 0; i < this.rings; i++) {
      ringFn(i / (this.rings - 1), r);
      if (i === 0) this.T0.copy(r.T);
      if (i === this.rings - 1) this.T1.copy(r.T);
      for (let j = 0; j <= this.segs; j++) {
        const y = this.cy[j], z = this.sz[j], rv = y > 0 ? r.ru : r.rd, k = (i * S1 + j) * 3;
        P[k] = r.c.x + r.U.x * y * rv + r.S.x * z * r.rs;
        P[k + 1] = r.c.y + r.U.y * y * rv + r.S.y * z * r.rs;
        P[k + 2] = r.c.z + r.U.z * y * rv + r.S.z * z * r.rs;
      }
    }
    this.posA.needsUpdate = true;
    this.geo.computeVertexNormals();
    const N = this.norA.array;
    for (let i = 0; i < this.rings; i++) {
      const a = i * S1 * 3, b = (i * S1 + this.segs) * 3;
      for (let c = 0; c < 3; c++) { const m = (N[a + c] + N[b + c]) / 2; N[a + c] = m; N[b + c] = m; }
    }
    const fix = (i, T, s) => { for (let j = 0; j <= this.segs; j++) { const k = (i * S1 + j) * 3; N[k] = T.x * s; N[k + 1] = T.y * s; N[k + 2] = T.z * s; } };
    fix(0, this.T0, -1); fix(this.rings - 1, this.T1, 1);
    this.norA.needsUpdate = true;
  }
}

class Chain {
  constructor(n) {
    this.n = n; this.p = Array.from({ length: n }, () => new V3());
    this.ru = new Array(n).fill(0.1); this.rd = new Array(n).fill(0.1); this.rs = new Array(n).fill(0.1);
    this.cum = new Array(n).fill(0); this.zref = new V3(0, 0, 1); this.L = 1;
    this.capA = 0.06; this.capB = 0.06;
  }
  prep() { let L = 0; for (let i = 1; i < this.n; i++) { L += this.p[i].distanceTo(this.p[i - 1]); this.cum[i] = L; } this.L = L || 1; }
  ring(s, r) {
    const d = s * this.L; let i = 0;
    while (i < this.n - 2 && this.cum[i + 1] < d) i++;
    const t = clamp((d - this.cum[i]) / ((this.cum[i + 1] - this.cum[i]) || 1));
    const p0 = this.p[Math.max(0, i - 1)], p1 = this.p[i], p2 = this.p[i + 1], p3 = this.p[Math.min(this.n - 1, i + 2)];
    crPoint(p0, p1, p2, p3, t, r.c); crTan(p0, p1, p2, p3, t, r.T); r.T.normalize();
    r.U.crossVectors(this.zref, r.T);
    if (r.U.lengthSq() < 1e-6) r.U.set(0, 1, 0); else r.U.normalize();
    r.S.crossVectors(r.T, r.U);
    const k = t * t * (3 - 2 * t);
    let env = 1;
    if (s < this.capA) env = Math.sqrt(Math.max(0, s / this.capA));
    if (s > 1 - this.capB) env = Math.min(env, Math.sqrt(Math.max(0, (1 - s) / this.capB)));
    r.ru = lerp(this.ru[i], this.ru[i + 1], k) * env;
    r.rd = lerp(this.rd[i], this.rd[i + 1], k) * env;
    r.rs = lerp(this.rs[i], this.rs[i + 1], k) * env;
  }
}

function makePart(parent, rings, segs, colorFn, fur, opts = {}) {
  const tube = new Tube(rings, segs);
  tube.setColors(colorFn);
  const baseMat = new THREE.MeshStandardMaterial({ vertexColors: true, roughness: 0.92, color: new THREE.Color(0.58, 0.58, 0.58), envMapIntensity: 0.45 });
  const base = new THREE.Mesh(tube.geo, baseMat);
  base.castShadow = opts.shadow !== false; base.receiveShadow = true; base.frustumCulled = false;
  const fm = furMat(fur.len, fur.scale, fur.shells);
  const shells = new THREE.InstancedMesh(tube.geo, fm, fur.shells);
  const I = new THREE.Matrix4();
  for (let i = 0; i < fur.shells; i++) shells.setMatrixAt(i, I);
  shells.frustumCulled = false; shells.receiveShadow = true;
  parent.add(base, shells);
  return { tube, base, shells, baseMat, fm };
}

/* ================= 猫の毛色 ================= */
const COL = {
  tabL: new THREE.Color('#a08a6a'), tabM: new THREE.Color('#6e5843'), tabD: new THREE.Color('#2a2018'),
  white: new THREE.Color('#f4f0e8'), whiteS: new THREE.Color('#d6cdbd'), orange: new THREE.Color('#a8693a'),
  pink: new THREE.Color('#d39a92')
};
const KU = [0, .1, .2, .35, .5, .65, .8, .9, 1];
const TOPK = [0.5, 0.95, 1.12, 1.15, 1.17, 1.15, 1.08, 0.9, 0.5];
const BOTK = [-0.3, -0.62, -0.74, -0.56, -0.52, -0.8, -1.02, -0.92, -0.5];
const WIDK = [0.17, 0.21, 0.235, 0.2, 0.19, 0.22, 0.235, 0.21, 0.16];
const WHITEK = [0.1, 0.4, 0.34, -0.28, -0.45, -0.3, -0.05, 0.25, 0.6];

function tabby(u, v, ev, seed) {
  const n2 = tnoise(u, v, 26, 7, seed);
  return COL.tabM.clone().lerp(COL.tabL, clamp(0.45 + (n2 - 0.5) * 1.3 + ev * 0.18));
}
function bodyColor(u, v) {
  const ev = -Math.cos(v * TAU);
  const n1 = tnoise(u, v, 5, 1.3, 1), n3 = tnoise(u, v, 2.5, .8, 9), n4 = tnoise(u, v, 30, 9, 13);
  const c = tabby(u, v, ev, 5);
  const st = Math.sin((u * 10 + (n1 - 0.5) * 1.5 + (1 - ev) * 0.35) * TAU);
  let dark = smooth(0.1, 0.7, st) * smooth(-0.55, 0.15, ev);
  dark = Math.max(dark, smooth(0.8, 0.96, ev) * 0.85);
  c.lerp(COL.tabD, dark * 0.82);
  c.lerp(COL.orange, smooth(0.78, 0.95, u) * smooth(0.1, 0.6, ev) * 0.28);
  const wt = kin(KU, WHITEK, u) + (n3 - 0.5) * 0.35;
  const wv = smooth(wt + 0.06, wt - 0.06, ev);
  if (wv > 0) c.lerp(COL.white.clone().lerp(COL.whiteS, clamp(0.3 - ev * 0.4 + (n4 - .5) * .5)), wv);
  return c;
}
function legColor(u, v) {
  const n = tnoise(u, v, 8, 2, 11);
  return COL.white.clone().lerp(COL.whiteS, clamp(0.22 + (n - .5) * .5 + (1 - u) * 0.12));
}
function pawColor(u, v) {
  const ev = -Math.cos(v * TAU);
  return COL.white.clone().lerp(COL.whiteS, clamp(0.3 - ev * 0.3));
}
function tailColor(u, v) {
  const ev = -Math.cos(v * TAU);
  const c = tabby(u, v, ev, 4);
  const ring = smooth(0.15, 0.65, Math.sin(u * TAU * 5.2 + 1.2));
  c.lerp(COL.tabD, Math.max(ring * smooth(0.1, 0.22, u) * 0.75, smooth(0.84, 0.93, u) * 0.92));
  return c;
}
function neckColor(u, v) {
  const ev = -Math.cos(v * TAU), n = tnoise(u, v, 10, 3, 6);
  const c = tabby(u, v, ev, 6);
  c.lerp(COL.orange, .22 * smooth(.2, .7, ev));
  c.lerp(COL.tabD, smooth(0.85, 0.97, ev) * 0.5);
  return c.lerp(COL.white.clone().lerp(COL.whiteS, .2), smooth(0.05 + (n - .5) * .3, -0.25, ev));
}
const HK = [0, .08, .2, .35, .5, .62, .72, .82, .9, .96, 1];
const HX = [-.28, -.235, -.165, -.075, .015, .085, .145, .2, .245, .28, .3];
const HCY = [0, 0, .01, .02, .02, 0, -.03, -.045, -.05, -.05, -.05];
const HRU = [0, .15, .22, .255, .245, .19, .125, .1, .085, .06, 0];
const HRD = [0, .15, .2, .21, .2, .17, .14, .12, .1, .07, 0];
const HRS = [0, .15, .21, .24, .245, .205, .14, .11, .09, .06, 0];
function headColor(u, v) {
  const ph = v * TAU, ev = -Math.cos(ph), sd = Math.sin(ph);
  const n1 = tnoise(u, v, 4, 1.2, 8);
  const c = tabby(u, v, ev, 3);
  const lat = Math.atan2(sd, ev);
  const fore = smooth(0.55, 0.9, Math.cos(lat * 9 + (n1 - .5) * 1.5)) * smooth(0.25, 0.4, u) * smooth(0.66, 0.5, u) * smooth(0.2, 0.6, ev);
  c.lerp(COL.tabD, fore * 0.72);
  const cheek = smooth(0.09, 0.0, Math.abs(ev - 0.1 + (u - .45) * 0.35)) * smooth(0.22, 0.32, u) * smooth(0.62, 0.5, u) * smooth(0.3, 0.6, Math.abs(sd));
  c.lerp(COL.tabD, cheek * 0.75);
  c.lerp(COL.orange, smooth(0.08, 0.22, u) * smooth(0.42, 0.3, u) * smooth(0.2, 0.6, ev) * 0.45);
  const muzzle = smooth(0.64, 0.74, u) * smooth(0.38 + (n1 - .5) * .2, 0.18, ev);
  const chin = smooth(-0.1, -0.4, ev) * smooth(0.25, 0.45, u);
  const blaze = smooth(0.5, 0.68, u) * smooth(0.17, 0.07, Math.abs(lat));
  const blazeW = smooth(0.74, 0.86, u) * smooth(0.6, 0.35, Math.abs(lat));
  const w = clamp(Math.max(muzzle, chin, blaze, blazeW));
  c.lerp(COL.white.clone().lerp(COL.whiteS, clamp(.25 - ev * .3)), w);
  c.lerp(COL.pink, smooth(0.95, 0.99, u) * 0.6);
  return c;
}
function earColor(u, v) {
  const ev = -Math.cos(v * TAU);
  const c = COL.tabM.clone().lerp(COL.tabD, .25 + u * .35);
  return c.lerp(COL.pink, smooth(0.05, -0.45, ev) * smooth(0.95, 0.6, u) * smooth(0.0, 0.15, u) * 0.85);
}

/* ================= 共通素材 ================= */
const MAT = {
  chrome: new THREE.MeshStandardMaterial({ color: '#ffffff', metalness: 1, roughness: 0.07 }),
  darkMetal: new THREE.MeshStandardMaterial({ color: '#2b2c2f', metalness: 0.6, roughness: 0.45 }),
  frame: new THREE.MeshStandardMaterial({ color: '#17181a', metalness: 0.4, roughness: 0.55 }),
  plastic: new THREE.MeshStandardMaterial({ color: '#141416', roughness: 0.55 }),
  spring: new THREE.MeshPhysicalMaterial({ color: '#c4161c', metalness: 0.3, roughness: 0.3, clearcoat: 1 }),
};
const treadTex = canvasTex(64, 256, (g, w, h) => {
  g.fillStyle = '#808080'; g.fillRect(0, 0, w, h);
  g.fillStyle = '#202020';
  for (let y = 0; y < h; y += 16) { g.fillRect(8, y, 20, 8); g.fillRect(36, y + 8, 20, 8); }
  g.fillRect(30, 0, 4, h);
}, false);
treadTex.repeat.set(1, 10);
MAT.rubber = new THREE.MeshStandardMaterial({ color: '#171717', roughness: 0.93, bumpMap: treadTex, bumpScale: 3, side: THREE.DoubleSide });

class Helix extends THREE.Curve {
  constructor(turns, r) { super(); this.turns = turns; this.r = r; }
  getPoint(t, o = new V3()) { const a = t * this.turns * TAU; return o.set(Math.cos(a) * this.r, t, Math.sin(a) * this.r); }
}
const springGeo = new THREE.TubeGeometry(new Helix(7, 0.085), 160, 0.013, 6, false);

function makeWheel(r, w, rimMat = MAT.chrome) {
  const outer = new THREE.Group();
  const spin = new THREE.Group(); outer.add(spin);
  const ri = r * 0.6, hw = w / 2;
  const pts = [[ri, -hw], [r - .06 * r * 2, -hw], [r - .02, -hw + .02], [r, -hw + .07], [r, hw - .07], [r - .02, hw - .02], [r - .12 * r, hw], [ri, hw]].map(p => new THREE.Vector2(p[0], p[1]));
  const tire = new THREE.Mesh(new THREE.LatheGeometry(pts, 40), MAT.rubber);
  const rim = new THREE.Mesh(new THREE.CylinderGeometry(ri, ri, w * 0.8, 32), rimMat);
  const hub = new THREE.Mesh(new THREE.CylinderGeometry(ri * 0.32, ri * 0.38, w * 0.9, 16), MAT.darkMetal);
  const holder = new THREE.Group();
  holder.add(tire, rim, hub);
  for (let i = 0; i < 8; i++) {
    const a = i / 8 * TAU;
    const nut = new THREE.Mesh(new THREE.CylinderGeometry(ri * 0.06, ri * 0.06, w * 0.95, 6), MAT.chrome);
    nut.position.set(Math.cos(a) * ri * 0.55, 0, Math.sin(a) * ri * 0.55);
    holder.add(nut);
  }
  holder.rotation.x = Math.PI / 2;
  holder.traverse(o => { if (o.isMesh) { o.castShadow = true; o.receiveShadow = true; } });
  spin.add(holder);
  outer.userData.spin = spin; outer.userData.r = r;
  return outer;
}

/* ================= 和室 ================= */
const room = new THREE.Group();
scene.add(room);
function woodTexture(base, dark, w = 256, h = 256, vertical = true) {
  return canvasTex(w, h, (g) => {
    g.fillStyle = base; g.fillRect(0, 0, w, h);
    for (let i = 0; i < 90; i++) {
      g.strokeStyle = `rgba(${dark},${rnd(.05, .22)})`; g.lineWidth = rnd(.5, 2.5);
      g.beginPath();
      const x0 = rnd(0, vertical ? w : h);
      for (let k = 0; k <= 20; k++) {
        const s = k / 20 * (vertical ? h : w), off = Math.sin(s * .02 + i) * 4 + Math.sin(s * .11 + i * 3) * 1.5;
        if (vertical) g.lineTo(x0 + off, s); else g.lineTo(s, x0 + off);
      }
      g.stroke();
    }
  });
}
const tatamiTex = canvasTex(256, 512, (g, w, h) => {
  g.fillStyle = '#c7b373'; g.fillRect(0, 0, w, h);
  for (let y = 0; y < h; y += 3) { const v = Math.random(); g.fillStyle = `rgba(${150 + v * 45 | 0},${132 + v * 38 | 0},${72 + v * 28 | 0},.6)`; g.fillRect(0, y, w, 2); }
  for (let x = 14; x < w; x += 26) { g.fillStyle = 'rgba(95,78,38,.16)'; g.fillRect(x, 0, 2, h); }
  for (let i = 0; i < 4000; i++) { g.fillStyle = Math.random() < .5 ? `rgba(255,240,190,${rnd(0, .12)})` : `rgba(90,75,40,${rnd(0, .12)})`; g.fillRect(rnd(0, w), rnd(0, h), rnd(6, 26), 1); }
  const hw = 18;
  for (const x0 of [0, w - hw]) {
    g.fillStyle = '#34482a'; g.fillRect(x0, 0, hw, h);
    g.strokeStyle = 'rgba(150,180,110,.35)'; g.lineWidth = 1;
    for (let y = 0; y < h; y += 10) { g.beginPath(); g.moveTo(x0 + 3, y); g.lineTo(x0 + hw / 2, y + 5); g.lineTo(x0 + hw - 3, y); g.stroke(); }
  }
});
const tatamiMat = new THREE.MeshStandardMaterial({ map: tatamiTex, roughness: 0.82 });
const matGeo = new THREE.PlaneGeometry(3.95, 7.9);
const mats = [];
for (const x of [-5.925, -1.975, 1.975, 5.925]) mats.push([x, -3.95, 0]);
for (const x of [-3.95, 3.95]) mats.push([x, 1.975, 1]);
for (const x of [-7.9, 0, 7.9]) mats.push([x, 5.925, 1]);
for (const x of [-3.95, 3.95]) mats.push([x, -9.875, 1]);
for (const [x, z, rot] of mats) {
  const m = new THREE.Mesh(matGeo, tatamiMat);
  m.rotation.x = -Math.PI / 2; if (rot) m.rotation.z = Math.PI / 2;
  m.position.set(x, 0, z); m.receiveShadow = true; room.add(m);
}
const plasterTex = canvasTex(256, 256, (g, w, h) => {
  g.fillStyle = '#e4d6b4'; g.fillRect(0, 0, w, h);
  for (let i = 0; i < 9000; i++) { g.fillStyle = Math.random() < .5 ? `rgba(255,250,235,${rnd(0, .25)})` : `rgba(150,125,85,${rnd(0, .18)})`; g.fillRect(rnd(0, w), rnd(0, h), rnd(1, 3), rnd(1, 3)); }
});
plasterTex.repeat.set(4, 2);
const plaster = new THREE.MeshStandardMaterial({ map: plasterTex, roughness: 0.95 });
const pillarMat = new THREE.MeshStandardMaterial({ map: woodTexture('#9a6a3c', '60,35,15'), roughness: 0.6 });
const shojiTex = canvasTex(256, 512, (g, w, h) => {
  g.fillStyle = '#f3ecdc'; g.fillRect(0, 0, w, h);
  for (let i = 0; i < 2000; i++) { g.fillStyle = `rgba(210,195,165,${rnd(0, .15)})`; g.fillRect(rnd(0, w), rnd(0, h), rnd(1, 8), 1); }
  g.fillStyle = '#8f6a44';
  for (let x = 0; x <= w; x += w / 4) g.fillRect(x - 3, 0, 6, h);
  for (let y = 0; y <= h; y += h / 8) g.fillRect(0, y - 3, w, 6);
  g.fillRect(0, 0, w, 10); g.fillRect(0, h - 10, w, 10); g.fillRect(0, 0, 10, h); g.fillRect(w - 10, 0, 10, h);
});
const shojiMat = new THREE.MeshStandardMaterial({ map: shojiTex, emissiveMap: shojiTex, emissive: new THREE.Color('#fff4dc'), emissiveIntensity: 0.42, roughness: 0.9 });
const fusumaTex = canvasTex(256, 512, (g, w, h) => {
  const gr = g.createLinearGradient(0, 0, 0, h); gr.addColorStop(0, '#d9ccad'); gr.addColorStop(1, '#cbbd9b');
  g.fillStyle = gr; g.fillRect(0, 0, w, h);
  g.strokeStyle = 'rgba(140,120,80,.25)';
  for (let i = 0; i < 30; i++) { g.beginPath(); g.arc(rnd(0, w), rnd(0, h), rnd(10, 40), 0, TAU); g.stroke(); }
  g.fillStyle = '#3a2a1c'; g.fillRect(0, 0, w, 8); g.fillRect(0, h - 8, w, 8); g.fillRect(0, 0, 8, h); g.fillRect(w - 8, 0, 8, h);
  g.fillStyle = '#5a4630'; g.beginPath(); g.ellipse(w - 34, h * .5, 9, 14, 0, 0, TAU); g.fill();
});
const fusumaMat = new THREE.MeshStandardMaterial({ map: fusumaTex, roughness: 0.85 });
function rbox(w, h, d, mat, x, y, z, parent) {
  const m = new THREE.Mesh(new THREE.BoxGeometry(w, h, d), mat);
  m.position.set(x, y, z); m.castShadow = true; m.receiveShadow = true; parent.add(m); return m;
}
const RW = 7, RH = 8;
rbox(14.4, RH, 0.2, plaster, 0, RH / 2, -RW - 0.1, room);
rbox(14.4, RH, 0.2, plaster, 0, RH / 2, RW + 0.1, room);
rbox(0.2, RH, 14.4, plaster, -RW - 0.1, RH / 2, 0, room);
rbox(0.2, RH, 14.4, plaster, RW + 0.1, RH / 2, 0, room);
const ceilTex = woodTexture('#7a5634', '40,25,12', 256, 256, false); ceilTex.repeat.set(3, 3);
const ceil = new THREE.Mesh(new THREE.PlaneGeometry(14.4, 14.4), new THREE.MeshStandardMaterial({ map: ceilTex, roughness: .8 }));
ceil.rotation.x = Math.PI / 2; ceil.position.y = RH; room.add(ceil);
for (const [x, z] of [[-RW + .2, -RW + .2], [RW - .2, -RW + .2], [-RW + .2, RW - .2], [RW - .2, RW - .2], [-2.6, -RW + .2], [3.9, -RW + .2], [RW - .2, -1.5], [RW - .2, 3.6]]) rbox(.36, RH, .36, pillarMat, x, RH / 2, z, room);
rbox(14, .3, .2, pillarMat, 0, 5.75, -RW + .06, room);
rbox(.2, .3, 14, pillarMat, RW - .06, 5.75, 0, room);
for (let i = 0; i < 2; i++) { const s = new THREE.Mesh(new THREE.PlaneGeometry(3.15, 5.4), shojiMat); s.position.set(-0.85 + i * 3.15, 2.85, -RW + 0.02); room.add(s); }
for (let i = 0; i < 2; i++) { const s = new THREE.Mesh(new THREE.PlaneGeometry(2.5, 5.4), shojiMat); s.rotation.y = -Math.PI / 2; s.position.set(RW - 0.02, 2.85, -0.2 + i * 2.55); room.add(s); }
for (let i = 0; i < 4; i++) { const s = new THREE.Mesh(new THREE.PlaneGeometry(3.4, 5.6), fusumaMat); s.rotation.y = Math.PI / 2; s.position.set(-RW + 0.02, 2.95, -5.1 + i * 3.4); room.add(s); }
for (const [w, d, x, z] of [[14, .2, 0, -RW + .1], [14, .2, 0, RW - .1], [.2, 14, -RW + .1, 0], [.2, 14, RW - .1, 0]]) rbox(w, .22, d, pillarMat, x, .11, z, room);
const zabuMat = new THREE.MeshStandardMaterial({ color: '#1e3376', roughness: 0.88 });
const zabuton = new THREE.Mesh(new RoundedBoxGeometry(2.3, 0.34, 2.5, 4, 0.15), zabuMat);
zabuton.position.set(-2.9, 0.17, 1.9); zabuton.rotation.y = 0.25; zabuton.castShadow = true; zabuton.receiveShadow = true; room.add(zabuton);

room.traverse(o => { if (o.isMesh && o.material && 'envMapIntensity' in o.material) o.material.envMapIntensity = 0.35; });
const roomLights = new THREE.Group(); room.add(roomLights);
const hemiR = new THREE.HemisphereLight('#fff1dc', '#6b5838', 0.32); roomLights.add(hemiR);
const sunR = new THREE.DirectionalLight('#ffe6c2', 3.8);
sunR.position.set(6, 7, 3.5); sunR.castShadow = true;
sunR.shadow.mapSize.set(2048, 2048);
Object.assign(sunR.shadow.camera, { left: -4, right: 4, top: 4, bottom: -4, near: 1, far: 25 });
sunR.shadow.bias = -0.0004; sunR.shadow.normalBias = 0.02;
roomLights.add(sunR, sunR.target);
const rimR = new THREE.DirectionalLight('#cfdcff', 0.7); rimR.position.set(-5, 4, -6); roomLights.add(rimR);
const aura = new THREE.PointLight('#ffe066', 0, 8, 1.5); aura.position.set(0, 1.6, 1.5); roomLights.add(aura);

/* ================= 猫 ================= */
const cat = new THREE.Group(); room.add(cat);
const FUR = {
  body: { len: 0.05, scale: [230, 110], shells: 16 },
  neck: { len: 0.05, scale: [70, 100], shells: 14 },
  leg: { len: 0.028, scale: [70, 45], shells: 10 },
  paw: { len: 0.016, scale: [30, 40], shells: 6 },
  tail: { len: 0.075, scale: [130, 30], shells: 16 },
  head: { len: 0.03, scale: [95, 120], shells: 12 },
  ear: { len: 0.012, scale: [30, 24], shells: 5 }
};
const body = makePart(cat, 60, 34, bodyColor, FUR.body);
const neck = makePart(cat, 14, 20, neckColor, FUR.neck);
const tail = makePart(cat, 30, 14, tailColor, FUR.tail);
const legs = {
  RN: makePart(cat, 28, 18, legColor, FUR.leg), RF: makePart(cat, 28, 18, legColor, FUR.leg),
  FN: makePart(cat, 24, 18, legColor, FUR.leg), FF: makePart(cat, 24, 18, legColor, FUR.leg)
};
const paws = { RN: makePart(cat, 12, 14, pawColor, FUR.paw), RF: makePart(cat, 12, 14, pawColor, FUR.paw), FN: makePart(cat, 12, 14, pawColor, FUR.paw), FF: makePart(cat, 12, 14, pawColor, FUR.paw) };
for (const k in legs) legs[k].baseMat = legs[k].base.material;
const legChain = { RN: new Chain(5), RF: new Chain(5), FN: new Chain(4), FF: new Chain(4) };
const pawChain = { RN: new Chain(3), RF: new Chain(3), FN: new Chain(3), FF: new Chain(3) };
const neckChain = new Chain(3); neckChain.capA = .12; neckChain.capB = .12;
const tailChain = new Chain(8); tailChain.capA = .03; tailChain.capB = .04;
for (const k in pawChain) { pawChain[k].capA = .25; pawChain[k].capB = .3; }
for (const k in legChain) { legChain[k].capA = .08; legChain[k].capB = .04; }

/* 頭（形は固定） */
const headG = new THREE.Group(); cat.add(headG);
const head = makePart(headG, 38, 34, headColor, FUR.head);
head.tube.update((s, r) => {
  r.c.set(kin(HK, HX, s), kin(HK, HCY, s), 0);
  r.T.set(1, 0, 0); r.U.set(0, 1, 0); r.S.set(0, 0, 1);
  r.ru = Math.max(0, kin(HK, HRU, s)); r.rd = Math.max(0, kin(HK, HRD, s)); r.rs = Math.max(0, kin(HK, HRS, s));
});
const EYE = [new V3(0.108, 0.062, 0.145), new V3(0.108, 0.062, -0.145)];
{
  const pa = head.tube.posA.array, q = new V3();
  head.tube.setMask((u, v, i, j) => {
    const k = (i * (head.tube.segs + 1) + j) * 3; q.set(pa[k], pa[k + 1], pa[k + 2]);
    const d = Math.min(q.distanceTo(EYE[0]), q.distanceTo(EYE[1]));
    return smooth(0.05, 0.075, d) * (1 - smooth(0.9, 0.98, u) * 0.8);
  });
}
const irisTex = canvasTex(256, 128, (g, w, h) => {
  const gr = g.createRadialGradient(w / 2, h / 2, 2, w / 2, h / 2, 60);
  gr.addColorStop(0, '#5f5a18'); gr.addColorStop(0.25, '#c9bd52'); gr.addColorStop(0.7, '#d8c56a'); gr.addColorStop(0.92, '#8e7d2c'); gr.addColorStop(1, '#2b2412');
  g.fillStyle = gr; g.fillRect(0, 0, w, h);
  g.strokeStyle = 'rgba(80,70,20,.25)';
  for (let i = 0; i < 60; i++) { const a = i / 60 * TAU; g.beginPath(); g.moveTo(w / 2 + Math.cos(a) * 10, h / 2 + Math.sin(a) * 10); g.lineTo(w / 2 + Math.cos(a) * 55, h / 2 + Math.sin(a) * 55); g.stroke(); }
});
const eyeMat = new THREE.MeshPhysicalMaterial({ map: irisTex, roughness: 0.2, clearcoat: 1, clearcoatRoughness: 0.03, envMapIntensity: 1.2 });
const pupilMat = new THREE.MeshStandardMaterial({ color: '#050403', roughness: 0.3 });
const lidMat = new THREE.MeshStandardMaterial({ color: '#8a7357', roughness: 0.95 });
const slitMat = new THREE.MeshStandardMaterial({ color: '#1a120c', roughness: 0.6 });
const slitGeo = new THREE.TorusGeometry(0.032, 0.004, 6, 24, 1.9); slitGeo.rotateZ(-Math.PI / 2 - 0.95);
const eyeGeo = new THREE.SphereGeometry(0.05, 32, 20); eyeGeo.rotateY(-Math.PI / 2);
const pupilGeo = new THREE.SphereGeometry(0.0505, 24, 16, Math.PI * 0.5 - 0.11, 0.22, Math.PI * 0.32, Math.PI * 0.36);
const lidGeo = new THREE.SphereGeometry(0.054, 28, 12, 0, TAU, 0, Math.PI / 2);
const eyes = [], lids = [], pupils = [], slits = [];
for (let i = 0; i < 2; i++) {
  const s = i === 0 ? 1 : -1;
  const eg = new THREE.Group(); eg.position.copy(EYE[i]);
  eg.lookAt(new V3(0.108 + 0.75, 0.062 + 0.06, s * (0.145 + 0.62)));
  const eye = new THREE.Mesh(eyeGeo, eyeMat); eg.add(eye);
  const pupil = new THREE.Mesh(pupilGeo, pupilMat); eg.add(pupil);
  const lid = new THREE.Mesh(lidGeo, lidMat); eg.add(lid);
  const slit = new THREE.Mesh(slitGeo, slitMat); slit.position.z = 0.05; slit.visible = false; eg.add(slit); slits.push(slit);
  headG.add(eg); eyes.push(eg); lids.push(lid); pupils.push(pupil);
}
const nose = new THREE.Mesh(new THREE.SphereGeometry(0.03, 20, 12), new THREE.MeshStandardMaterial({ color: '#b97a72', roughness: 0.45 }));
nose.scale.set(0.9, 0.7, 1.1); nose.position.set(0.297, -0.04, 0); headG.add(nose);
{
  const pts = [];
  for (const s of [1, -1]) for (let k = 0; k < 6; k++) {
    const y0 = -0.065 + (k % 3) * 0.012, z0 = s * (0.07 + (k > 2 ? 0.01 : 0));
    const ang = (k % 3) * 0.12 - 0.06, len = 0.34 + (k % 3) * 0.04;
    let px = 0.24, py = y0, pz = z0;
    for (let q = 1; q <= 6; q++) {
      const t = q / 6;
      const nx = 0.24 + len * t * 0.45, ny = y0 + (ang - 0.08 * t) * len * t, nz = z0 + s * len * t * 0.88;
      pts.push(px, py, pz, nx, ny, nz); px = nx; py = ny; pz = nz;
    }
  }
  const wg = new THREE.BufferGeometry(); wg.setAttribute('position', new THREE.Float32BufferAttribute(pts, 3));
  headG.add(new THREE.LineSegments(wg, new THREE.LineBasicMaterial({ color: '#f5f1e9', transparent: true, opacity: 0.85 })));
}
function makeEar(sign, scale = 1) {
  const g = new THREE.Group();
  const ear = makePart(g, 14, 16, earColor, { len: FUR.ear.len * scale, scale: FUR.ear.scale, shells: FUR.ear.shells });
  const ch = new Chain(3); ch.capA = .05; ch.capB = .2;
  const dir = new V3(0.14, 1, sign * 0.36).normalize();
  ch.p[0].set(0, 0, 0); ch.p[1].copy(dir).multiplyScalar(0.135 * scale).add(new V3(-0.015 * scale, 0, 0)); ch.p[2].copy(dir).multiplyScalar(0.255 * scale);
  ch.ru = [0.07 * scale, 0.045 * scale, 0.005 * scale]; ch.rd = [0.035 * scale, 0.022 * scale, 0.003 * scale]; ch.rs = [0.105 * scale, 0.07 * scale, 0.008 * scale];
  ch.prep(); ear.tube.update((s, r) => ch.ring(s, r));
  return g;
}
const earN = makeEar(1), earF = makeEar(-1);
earN.position.set(-0.075, 0.205, 0.12); earF.position.set(-0.075, 0.205, -0.12);
headG.add(earN, earF);
const HS = 1.15; headG.scale.setScalar(HS);

/* 変形用パーツ */
const springs = { RN: new THREE.Mesh(springGeo, MAT.spring), RF: new THREE.Mesh(springGeo, MAT.spring) };
for (const k in springs) { springs[k].visible = false; springs[k].castShadow = true; cat.add(springs[k]); }
const catWheels = { RN: makeWheel(0.22, 0.14), RF: makeWheel(0.22, 0.14), FN: makeWheel(0.22, 0.14), FF: makeWheel(0.22, 0.14) };
for (const k in catWheels) { catWheels[k].visible = false; cat.add(catWheels[k]); }
const plankTex = woodTexture('#a8703e', '70,40,18', 512, 64, false);
const plankMat = new THREE.MeshStandardMaterial({ map: plankTex, roughness: 0.7 });
const postMat = new THREE.MeshStandardMaterial({ color: '#8e1a1a', roughness: 0.4, metalness: 0.3 });
const bodyFrame = new THREE.Group(); cat.add(bodyFrame);
const planks = [];
const unitBox = new THREE.BoxGeometry(1, 1, 1);
for (const [y, z] of [[1.2, 0.1], [1.2, -0.1], [0.85, 0.25], [0.85, -0.25], [0.42, 0.26], [0.42, -0.26], [0.0, 0.25], [0.0, -0.25]]) {
  const m = new THREE.Mesh(unitBox, plankMat); m.castShadow = true; m.userData = { y, z }; bodyFrame.add(m); planks.push(m);
}
const posts = [];
for (let i = 0; i < 12; i++) { const m = new THREE.Mesh(unitBox, postMat); m.castShadow = true; m.userData = { i }; bodyFrame.add(m); posts.push(m); }

/* ================= ブラジルの国道 ================= */
const outdoor = new THREE.Group(); outdoor.visible = false; scene.add(outdoor);
const sky = new Sky(); sky.scale.setScalar(2000); outdoor.add(sky);
const sunDir = new V3().setFromSphericalCoords(1, THREE.MathUtils.degToRad(58), THREE.MathUtils.degToRad(35));
function setSky(s) {
  const u = s.material.uniforms;
  u.turbidity.value = 4.5; u.rayleigh.value = 1.3; u.mieCoefficient.value = 0.004; u.mieDirectionalG.value = 0.82;
  u.sunPosition.value.copy(sunDir);
}
setSky(sky);
let skyEnv = null;
function makeSkyEnv() {
  const es = new THREE.Scene(); const s2 = new Sky(); s2.scale.setScalar(100); setSky(s2); es.add(s2);
  skyEnv = pmrem.fromScene(es, 0, 0.1, 400).texture;
}
const grassTex = canvasTex(256, 256, (g, w, h) => {
  g.fillStyle = '#5d8a38'; g.fillRect(0, 0, w, h);
  for (let i = 0; i < 9000; i++) { const v = Math.random(); g.fillStyle = `rgba(${60 + v * 70 | 0},${100 + v * 70 | 0},${30 + v * 30 | 0},${rnd(.2, .6)})`; g.fillRect(rnd(0, w), rnd(0, h), 1, rnd(2, 5)); }
});
grassTex.repeat.set(140, 140);
const ground = new THREE.Mesh(new THREE.PlaneGeometry(700, 700), new THREE.MeshStandardMaterial({ map: grassTex, roughness: 1 }));
ground.rotation.x = -Math.PI / 2; ground.receiveShadow = true; outdoor.add(ground);
const dirtTex = canvasTex(256, 64, (g, w, h) => {
  g.fillStyle = '#93492a'; g.fillRect(0, 0, w, h);
  for (let i = 0; i < 3000; i++) { g.fillStyle = Math.random() < .5 ? `rgba(180,100,60,${rnd(0, .4)})` : `rgba(90,40,20,${rnd(0, .4)})`; g.fillRect(rnd(0, w), rnd(0, h), rnd(1, 3), rnd(1, 3)); }
});
dirtTex.repeat.set(120, 1);
for (const z of [-3.1, 3.1]) { const d = new THREE.Mesh(new THREE.PlaneGeometry(700, 1.6), new THREE.MeshStandardMaterial({ map: dirtTex, roughness: 1 })); d.rotation.x = -Math.PI / 2; d.position.set(0, 0.005, z); d.receiveShadow = true; outdoor.add(d); }
const roadTex = canvasTex(512, 256, (g, w, h) => {
  g.fillStyle = '#3c3d40'; g.fillRect(0, 0, w, h);
  for (let i = 0; i < 16000; i++) { const v = Math.random(); g.fillStyle = `rgba(${v * 120 + 40 | 0},${v * 120 + 40 | 0},${v * 120 + 44 | 0},${rnd(.15, .5)})`; g.fillRect(rnd(0, w), rnd(0, h), rnd(1, 2.5), rnd(1, 2.5)); }
  g.fillStyle = '#e8e4d8'; g.fillRect(0, h * .05, w, 6); g.fillRect(0, h * .95 - 6, w, 6);
  g.fillStyle = '#e3b80f'; g.fillRect(0, h * .5 - 9, w, 5); g.fillRect(0, h * .5 + 4, w, 5);
  g.strokeStyle = 'rgba(20,20,20,.35)'; g.lineWidth = 1;
  for (let i = 0; i < 6; i++) { g.beginPath(); let x = rnd(0, w), y = rnd(0, h); g.moveTo(x, y); for (let k = 0; k < 6; k++) { x += rnd(-12, 12); y += rnd(-8, 8); g.lineTo(x, y); } g.stroke(); }
});
roadTex.repeat.set(140, 1);
const road = new THREE.Mesh(new THREE.PlaneGeometry(700, 4.6), new THREE.MeshStandardMaterial({ map: roadTex, roughness: 0.88 }));
road.rotation.x = -Math.PI / 2; road.position.y = 0.01; road.receiveShadow = true; outdoor.add(road);
const hillMat = new THREE.MeshStandardMaterial({ color: '#4d8a44', roughness: 1 });
for (const [x, z, sx, sy, sz] of [[-120, -180, 140, 26, 70], [60, -220, 160, 38, 80], [220, -170, 120, 22, 60], [-260, -120, 120, 30, 70], [0, 230, 200, 30, 60]]) {
  const h = new THREE.Mesh(new THREE.SphereGeometry(1, 32, 16, 0, TAU, 0, Math.PI / 2), hillMat); h.scale.set(sx, sy, sz); h.position.set(x, -1, z); outdoor.add(h);
}
const leafTex = canvasTex(256, 64, (g, w, h) => {
  g.clearRect(0, 0, w, h);
  g.strokeStyle = '#3f6a26'; g.lineWidth = 3; g.beginPath(); g.moveTo(0, h / 2); g.lineTo(w, h / 2); g.stroke();
  for (let x = 4; x < w; x += 5) {
    const L = (h / 2) * Math.sin(Math.PI * x / w) * .95 + 4;
    for (const s of [-1, 1]) { g.strokeStyle = `rgb(${50 + Math.random() * 30 | 0},${100 + Math.random() * 50 | 0},${35 + Math.random() * 20 | 0})`; g.lineWidth = 2.4; g.beginPath(); g.moveTo(x, h / 2); g.lineTo(x + 7, h / 2 + s * L); g.stroke(); }
  }
});
leafTex.wrapS = leafTex.wrapT = THREE.ClampToEdgeWrapping;
const leafMat = new THREE.MeshStandardMaterial({ map: leafTex, alphaTest: 0.5, side: THREE.DoubleSide, roughness: 0.8 });
const barkTex = canvasTex(64, 256, (g, w, h) => { g.fillStyle = '#7d6346'; g.fillRect(0, 0, w, h); for (let y = 0; y < h; y += 9) { g.fillStyle = 'rgba(50,35,20,.5)'; g.fillRect(0, y, w, 3); g.fillStyle = 'rgba(170,145,110,.4)'; g.fillRect(0, y + 4, w, 2); } });
barkTex.repeat.set(2, 6);
const barkMat = new THREE.MeshStandardMaterial({ map: barkTex, roughness: 0.95 });
function palm(x, z, s, lean) {
  const g = new THREE.Group();
  const curve = new THREE.CatmullRomCurve3([new V3(0, 0, 0), new V3(lean * .3, 3, 0), new V3(lean, 6, 0), new V3(lean * 1.4, 8.5, 0)]);
  const trunk = new THREE.Mesh(new THREE.TubeGeometry(curve, 30, 0.28, 10), barkMat); trunk.castShadow = true; g.add(trunk);
  const top = curve.getPoint(1);
  for (let i = 0; i < 11; i++) {
    const a = i / 11 * TAU + rnd(-.2, .2), len = rnd(4, 5.2), droop = rnd(.9, 1.4);
    const pos = [], uv = [], idx = [];
    const N = 12;
    for (let k = 0; k <= N; k++) {
      const t = k / N, d = t * len;
      const cx = top.x + Math.cos(a) * d, cz = Math.sin(a) * d, cy = top.y + d * 0.55 - droop * d * d * 0.16;
      const wdt = 0.8 * Math.sin(Math.PI * Math.min(1, t * 1.05)) + 0.05;
      const px = -Math.sin(a) * wdt, pz = Math.cos(a) * wdt;
      pos.push(cx - px, cy, cz - pz, cx + px, cy, cz + pz); uv.push(t, 0, t, 1);
      if (k < N) { const b = k * 2; idx.push(b, b + 1, b + 2, b + 1, b + 3, b + 2); }
    }
    const fg = new THREE.BufferGeometry(); fg.setAttribute('position', new THREE.Float32BufferAttribute(pos, 3)); fg.setAttribute('uv', new THREE.Float32BufferAttribute(uv, 2)); fg.setIndex(idx); fg.computeVertexNormals();
    const fr = new THREE.Mesh(fg, leafMat); fr.castShadow = true; g.add(fr);
  }
  g.position.set(x, 0, z); g.scale.setScalar(s); outdoor.add(g);
}
palm(-11, -9, 1, 0.9); palm(13, -12, 1.1, -0.7); palm(4, -17, 0.9, 0.4); palm(-22, -15, 1.2, 0.6); palm(26, -6, 1, -0.5);
{
  const signTex = canvasTex(256, 128, (g, w, h) => {
    g.fillStyle = '#0b6b38'; g.fillRect(0, 0, w, h); g.strokeStyle = '#fff'; g.lineWidth = 6; g.strokeRect(8, 8, w - 16, h - 16);
    g.fillStyle = '#fff'; g.font = 'bold 54px sans-serif'; g.textAlign = 'center'; g.textBaseline = 'middle'; g.fillText('BR-116', w / 2, h / 2 + 2);
  });
  const sg = new THREE.Group();
  const plate = new THREE.Mesh(new THREE.BoxGeometry(2.4, 1.2, 0.05), [MAT.darkMetal, MAT.darkMetal, MAT.darkMetal, MAT.darkMetal, new THREE.MeshStandardMaterial({ map: signTex, roughness: .5 }), MAT.darkMetal]);
  plate.position.y = 2.4; sg.add(plate);
  for (const x of [-0.8, 0.8]) { const p = new THREE.Mesh(new THREE.CylinderGeometry(0.05, 0.05, 2.4, 8), MAT.darkMetal); p.position.set(x, 1.2, -0.05); sg.add(p); }
  sg.traverse(o => { if (o.isMesh) o.castShadow = true; });
  sg.position.set(-6.5, 0, -4.6); sg.rotation.y = 0.3; outdoor.add(sg);
}
const outLights = new THREE.Group(); outdoor.add(outLights);
const hemiO = new THREE.HemisphereLight('#cfe8ff', '#5c7a3c', 0.5); outLights.add(hemiO);
const sunO = new THREE.DirectionalLight('#fff0d8', 4.2);
sunO.position.copy(sunDir).multiplyScalar(30); sunO.castShadow = true;
sunO.shadow.mapSize.set(2048, 2048);
Object.assign(sunO.shadow.camera, { left: -6, right: 6, top: 6, bottom: -6, near: 1, far: 80 });
sunO.shadow.bias = -0.0004; sunO.shadow.normalBias = 0.03;
outLights.add(sunO, sunO.target);

/* ================= トラック ================= */
const truck = (() => {
  const paint = new THREE.MeshPhysicalMaterial({ color: '#9b0f17', metalness: 0.35, roughness: 0.3, clearcoat: 1, clearcoatRoughness: 0.05 });
  const glass = new THREE.MeshPhysicalMaterial({ color: '#0c1216', metalness: 0.2, roughness: 0.04, clearcoat: 1, envMapIntensity: 1.6 });
  const grille = new THREE.MeshStandardMaterial({ color: '#1d1e21', metalness: 0.5, roughness: 0.4 });
  const head = new THREE.MeshStandardMaterial({ color: '#ffffff', emissive: '#fff6dc', emissiveIntensity: 1.2, roughness: 0.1 });
  const amber = new THREE.MeshStandardMaterial({ color: '#ffb000', emissive: '#ff9a00', emissiveIntensity: 1.2, roughness: 0.2 });
  const tailL = new THREE.MeshStandardMaterial({ color: '#c00000', emissive: '#ff1010', emissiveIntensity: 1.0, roughness: 0.2 });
  const woodT = woodTexture('#9c6534', '60,32,12', 512, 64, false); woodT.repeat.set(2, 1);
  const wood = new THREE.MeshStandardMaterial({ map: woodT, roughness: 0.65 });
  const floor = new THREE.MeshStandardMaterial({ color: '#3a2c22', roughness: 0.8 });
  const seam = new THREE.MeshStandardMaterial({ color: '#2a0507', roughness: 0.6 });
  const textTex = canvasTex(512, 64, (g, w, h) => { g.clearRect(0, 0, w, h); g.fillStyle = '#ffffff'; g.font = 'italic bold 44px sans-serif'; g.textAlign = 'center'; g.textBaseline = 'middle'; g.fillText('NEKO ARQUEADO', w / 2, h / 2 + 2); });

  const root = new THREE.Group(), bodyG = new THREE.Group(); root.add(bodyG);
  const box = (w, h, d, m, x, y, z, p = bodyG) => { const o = new THREE.Mesh(new THREE.BoxGeometry(w, h, d), m); o.position.set(x, y, z); o.castShadow = true; o.receiveShadow = true; p.add(o); return o; };
  const cyl = (rt, rb, h, m, x, y, z, axis, p = bodyG, seg = 24) => { const o = new THREE.Mesh(new THREE.CylinderGeometry(rt, rb, h, seg), m); if (axis === 'x') o.rotation.z = Math.PI / 2; if (axis === 'z') o.rotation.x = Math.PI / 2; o.position.set(x, y, z); o.castShadow = true; o.receiveShadow = true; p.add(o); return o; };

  const cab = new THREE.Mesh(new RoundedBoxGeometry(2.0, 2.25, 2.45, 5, 0.16), paint); cab.position.set(3.2, 2.175, 0); cab.castShadow = true; cab.receiveShadow = true; bodyG.add(cab);
  box(2.03, 0.32, 2.48, MAT.plastic, 3.2, 1.14, 0);
  const ws = box(0.04, 0.95, 2.15, glass, 4.2, 2.72, 0); ws.rotation.z = 0.1;
  const txt = new THREE.Mesh(new THREE.PlaneGeometry(1.9, 0.24), new THREE.MeshBasicMaterial({ map: textTex, transparent: true }));
  txt.rotation.y = Math.PI / 2; txt.position.set(4.215, 3.15, 0); bodyG.add(txt);
  for (const s of [-1, 1]) {
    box(0.85, 0.72, 0.03, glass, 3.72, 2.62, s * 1.226);
    box(0.03, 1.55, 0.02, seam, 3.22, 2.05, s * 1.228);
    box(0.03, 1.55, 0.02, seam, 4.12, 2.05, s * 1.228);
    box(0.2, 0.04, 0.05, MAT.chrome, 3.4, 2.08, s * 1.245);
    box(0.5, 0.06, 0.26, MAT.plastic, 3.55, 0.74, s * 1.24);
    box(0.5, 0.06, 0.26, MAT.plastic, 3.55, 0.44, s * 1.24);
    cyl(0.02, 0.02, 0.5, MAT.chrome, 3.98, 2.6, s * 1.45, 'z');
    box(0.08, 0.55, 0.24, MAT.plastic, 3.98, 2.5, s * 1.72);
    box(0.06, 0.5, 0.2, glass, 4.03, 2.5, s * 1.72);
    cyl(0.06, 0.09, 0.6, MAT.chrome, 2.95, 3.4, s * 0.38, 'x');
    const fe = new THREE.Mesh(new THREE.CylinderGeometry(0.64, 0.64, 0.42, 28, 1, true, -Math.PI / 2, Math.PI), new THREE.MeshStandardMaterial({ color: '#141416', roughness: .6, side: THREE.DoubleSide }));
    fe.rotation.x = -Math.PI / 2; fe.position.set(3.1, 0.55, s * 1.05); bodyG.add(fe);
    box(0.05, 0.2, 0.5, head, 4.4, 0.82, s * 0.82);
    box(0.05, 0.11, 0.2, amber, 4.4, 0.82, s * 1.12);
  }
  box(0.04, 0.64, 1.72, grille, 4.21, 1.6, 0);
  for (let i = 0; i < 5; i++) box(0.03, 0.035, 1.68, MAT.chrome, 4.235, 1.36 + i * 0.12, 0);
  box(0.3, 0.42, 2.5, MAT.plastic, 4.25, 0.8, 0);
  box(0.05, 0.06, 2.5, MAT.chrome, 4.41, 1.0, 0);
  const vis = box(0.45, 0.07, 2.42, paint, 4.28, 3.33, 0); vis.rotation.z = -0.18;
  for (let i = -2; i <= 2; i++) box(0.06, 0.05, 0.12, amber, 4.48, 3.33, i * 0.45);
  for (const s of [-1, 1]) box(2.9, 0.28, 0.1, MAT.frame, 2.75, 0.95, s * 0.5);
  const TB = 0.2586;
  const rear = new THREE.Group(); rear.position.set(1.4, 0.95, 0); rear.rotation.z = -Math.atan(TB); bodyG.add(rear);
  for (const s of [-1, 1]) box(5.9, 0.28, 0.1, MAT.frame, -2.95, 0, s * 0.5, rear);
  for (let i = 0; i < 6; i++) box(0.08, 0.2, 1.0, MAT.frame, -0.3 - i * 1.05, 0, 0, rear);
  box(6.1, 0.12, 2.5, floor, -2.85, 0.22, 0, rear);
  for (const s of [-1, 1]) {
    for (let k = 0; k < 3; k++) box(6.1, 0.3, 0.06, wood, -2.85, 0.45 + k * 0.32, s * 1.22, rear);
    for (let x = 0.15; x > -5.9; x -= 0.76) box(0.08, 1.06, 0.09, paint, x, 0.76, s * 1.255, rear);
    box(6.1, 0.07, 0.1, paint, -2.85, 1.3, s * 1.255, rear);
  }
  box(0.1, 1.7, 2.5, paint, 0.2, 1.05, 0, rear);
  for (let k = 0; k < 3; k++) box(0.06, 0.3, 2.44, wood, -5.88, 0.45 + k * 0.32, 0, rear);
  for (const s of [-1, 1]) box(0.05, 0.12, 0.35, tailL, -5.93, 0.2, s * 0.95, rear);
  const yr = x => 0.95 + (1.4 - x) * TB;
  const wheels = [];
  const addWheel = (x, z, w) => { const wh = makeWheel(0.52, w); wh.position.set(x, 0.52, z); root.add(wh); wheels.push(wh); };
  for (const s of [-1, 1]) addWheel(3.1, s * 1.05, 0.34);
  for (const x of [-1.65, -2.85]) {
    for (const s of [-1, 1]) { addWheel(x, s * 0.86, 0.3); addWheel(x, s * 1.18, 0.3); }
    cyl(0.07, 0.07, 2.2, MAT.frame, x, 0.52, 0, 'z', root);
    for (const s of [-1, 1]) {
      const top = yr(x) - 0.14, len = top - 0.62;
      cyl(0.09, 0.09, len * 0.55, MAT.frame, x, top - len * 0.275, s * 0.5);
      cyl(0.045, 0.045, len * 0.6, MAT.chrome, x, 0.62 + len * 0.3, s * 0.5);
      const sp = new THREE.Mesh(springGeo, MAT.spring); sp.position.set(x, 0.62, s * 0.5); sp.scale.set(1.6, len, 1.6); sp.castShadow = true; bodyG.add(sp);
      for (let k = 0; k < 4; k++) box(1.0 - k * 0.18, 0.035, 0.09, MAT.frame, x, 0.6 + k * 0.04, s * 0.5, root);
    }
  }
  for (const s of [-1, 1]) {
    const top = yr(-3.45) - 0.1;
    box(0.03, top - 0.12, 0.62, MAT.rubber, -3.45, 0.12 + (top - 0.12) / 2, s * 1.02);
    box(0.04, 0.06, 0.64, MAT.chrome, -3.45, top - 0.03, s * 1.02);
    box(0.04, 0.05, 0.64, MAT.chrome, -3.45, 0.14, s * 1.02);
    cyl(0.31, 0.31, 1.4, MAT.chrome, 0.55, 0.74, s * 0.93, 'x');
  }
  cyl(0.07, 0.07, 2.6, MAT.chrome, 2.05, 2.35, 1.0);
  const e1 = makeEar(1, 3.2), e2 = makeEar(-1, 3.2);
  e1.position.set(3.0, 3.28, 0.7); e2.position.set(3.0, 3.28, -0.7); bodyG.add(e1, e2);
  const tg = new THREE.Group(); rear.add(tg);
  const tp = makePart(tg, 36, 14, tailColor, { len: 0.16, scale: [130, 30], shells: 16 });
  const tc = new Chain(7); tc.capA = .03; tc.capB = .04;
  [[-5.7, 1.1, 0], [-6.2, 1.6, 0], [-6.55, 2.4, 0.05], [-6.5, 3.2, 0.1], [-6.0, 3.65, 0.12], [-5.55, 3.45, 0.1], [-5.6, 3.05, 0.05]].forEach((q, i) => tc.p[i].set(q[0], q[1], q[2]));
  tc.ru = tc.rd = tc.rs = [0.2, 0.19, 0.17, 0.15, 0.13, 0.11, 0.09];
  tc.prep(); tp.tube.update((s, r) => tc.ring(s, r));
  root.scale.setScalar(0.42);
  root.position.set(-0.1, 0, 0.75);
  return { root, bodyG, wheels, head, tailL };
})();
outdoor.add(truck.root);

/* 紙吹雪 */
const CONF = ['#009c3b', '#ffdf00', '#002776', '#ffffff', '#e0262b'];
const confMesh = new THREE.InstancedMesh(new THREE.PlaneGeometry(0.07, 0.04), new THREE.MeshStandardMaterial({ side: THREE.DoubleSide, roughness: 0.6 }), 160);
confMesh.frustumCulled = false; confMesh.visible = false; outdoor.add(confMesh);
const confs = [];
for (let i = 0; i < 160; i++) { confMesh.setColorAt(i, new THREE.Color(CONF[i % 5])); confs.push({ p: new V3(), v: new V3(), r: new THREE.Euler(), w: new V3(), alive: false }); }
confMesh.instanceColor.needsUpdate = true;
function confetti() {
  confMesh.visible = true;
  for (const c of confs) {
    c.p.set(rnd(-1.4, 1.4), rnd(1.6, 2.2), rnd(0.2, 1.2));
    c.v.set(rnd(-2, 2), rnd(2, 5), rnd(-1.5, 1.5));
    c.w.set(rnd(-9, 9), rnd(-9, 9), rnd(-9, 9)); c.alive = true;
  }
}

/* ================= 視点 ================= */
const VIEW = {
  room: { pos: new V3(1.0, 1.5, 4.15), target: new V3(0.12, 0.75, 0), min: 2.0, max: 5.6 },
  out: { pos: new V3(3.7, 1.75, 5.3), target: new V3(0, 0.72, 0.6), min: 2.4, max: 14 }
};
let viewMode = 'room';
let camTween = null;
function setView(mode, animate) {
  viewMode = mode;
  const v = VIEW[mode];
  controls.minDistance = v.min; controls.maxDistance = v.max;
  controls.maxPolarAngle = mode === 'room' ? 1.5 : 1.47;
  if (animate) camTween = { t0: performance.now(), p0: camera.position.clone(), q0: controls.target.clone(), p1: v.pos.clone(), q1: v.target.clone() };
  else { camera.position.copy(v.pos); controls.target.copy(v.target); }
}
function useScene(mode) {
  const out = mode === 'out';
  room.visible = !out; outdoor.visible = out;
  if (out && !skyEnv) makeSkyEnv();
  scene.environment = out ? skyEnv : roomEnv;
  scene.background = out ? null : new THREE.Color('#2b2219');
  scene.fog = out ? new THREE.Fog('#cfe2ef', 70, 320) : null;
  renderer.toneMappingExposure = out ? 0.6 : 0.9;
}

/* ================= 猫の姿勢 ================= */
const B = { cx: 0, cy: 0, co: 1, si: 0, a: 1, h: 0.34 };
const W = (lx, ly, o = new V3()) => o.set(B.cx + lx * B.co - ly * B.si, B.cy + lx * B.si + ly * B.co, 0);
function bodyRing(s, r) {
  const xl = lerp(-B.a, B.a, s);
  const top = kin(KU, TOPK, s) * B.h, bot = kin(KU, BOTK, s) * B.h;
  const env = Math.pow(Math.max(0, 1 - Math.pow(Math.abs(2 * s - 1), 4.5)), 0.5);
  const yc = (top + bot) / 2, half = (top - bot) / 2 * env;
  r.c.set(B.cx + xl * B.co - yc * B.si, B.cy + xl * B.si + yc * B.co, 0);
  r.T.set(B.co, B.si, 0); r.U.set(-B.si, B.co, 0); r.S.set(0, 0, 1);
  r.ru = half; r.rd = half; r.rs = kin(KU, WIDK, s) * env;
}
const geo = { butt: new V3(), head: new V3(), body: [new V3(), new V3()], angle: 0 };
const tmpA = new V3(), tmpB = new V3(), up = new V3(0, 1, 0), qtmp = new THREE.Quaternion();
let eyeMode = 'open', eyeUntil = 0, bump = 0, tailKick = 0;

function hindLeg(ch, hip, ank, e, z, s) {
  const vx = ank.x - hip.x, vy = ank.y - hip.y, len = Math.hypot(vx, vy) || 1;
  const fx = -vy / len, fy = vx / len;
  const bk = 0.15 * (1 - e) + 0.03, bh = 0.13 * (1 - e) + 0.02;
  ch.p[0].set(hip.x - 0.02, hip.y + 0.12, z);
  ch.p[1].set(hip.x, hip.y, z);
  ch.p[2].set(hip.x + vx * .36 + fx * bk, hip.y + vy * .36 + fy * bk, z);
  ch.p[3].set(hip.x + vx * .68 - fx * bh, hip.y + vy * .68 - fy * bh, z);
  ch.p[4].set(ank.x, ank.y, z);
  ch.ru = [0.12 * s, 0.17 * s, 0.1 * s, 0.065 * s, 0.058 * s];
  ch.rd = [0.13 * s, 0.22 * s, 0.11 * s, 0.07 * s, 0.06 * s];
  ch.rs = [0.11 * s, 0.155 * s, 0.085 * s, 0.056 * s, 0.05 * s];
  ch.prep();
}
function foreLeg(ch, sh, px, e, w, z, s) {
  const ex = sh.x + lerp(-0.04, 0.10, e), ey = Math.max(sh.y - lerp(0.30, 0.18, e), 0.12);
  const wx = lerp(px - lerp(0.06, 0.16, e), px - 0.06, w), wy = lerp(0.08, 0.22, w);
  ch.p[0].set(sh.x - 0.02, sh.y + 0.12, z); ch.p[1].set(sh.x, sh.y, z); ch.p[2].set(ex, ey, z); ch.p[3].set(wx, wy, z);
  ch.ru = [0.09 * s, 0.13 * s, 0.085 * s, 0.062 * s]; ch.rd = [0.09 * s, 0.13 * s, 0.09 * s, 0.062 * s]; ch.rs = [0.08 * s, 0.11 * s, 0.075 * s, 0.055 * s];
  ch.prep();
  return ch.p[3];
}
function pawAt(ch, x, z, k) {
  ch.p[0].set(x - 0.09, 0.05, z); ch.p[1].set(x + 0.01, 0.055, z); ch.p[2].set(x + 0.12, 0.04, z);
  ch.ru = [0.05 * k, 0.05 * k, 0.04 * k]; ch.rd = [0.03 * k, 0.03 * k, 0.025 * k]; ch.rs = [0.05 * k, 0.058 * k, 0.05 * k];
  ch.prep();
}
function setMetal(part, m) {
  part.baseMat.metalness = m; part.baseMat.roughness = lerp(0.92, 0.16, m);
  const g = lerp(0.58, 1, m); part.baseMat.color.setRGB(g, g, g);
  part.fm.userData.u.furFade.value = m * 1.15;
  part.shells.visible = m < 0.9;
}

function poseCat(t, time) {
  const e = ease(t);
  const w = clamp((t - 0.55) / 0.15), metal = clamp((t - 0.5) / 0.22), woodK = clamp((t - 0.72) / 0.22);
  const Hx = -0.76 - 0.06 * e, Hy = 0.66 + 1.28 * e + bump * 0.07;
  const Sx = 0.76, Sy = 0.70 - 0.32 * e;
  const L = Math.hypot(Sx - Hx, Sy - Hy), ang = Math.atan2(Sy - Hy, Sx - Hx);
  B.cx = (Hx + Sx) / 2; B.cy = (Hy + Sy) / 2; B.co = Math.cos(ang); B.si = Math.sin(ang); B.a = L / 2 + 0.18;
  const a = B.a, h = B.h;
  body.tube.update(bodyRing);

  /* 脚 */
  const Hj = W(-.58 * a, -.36 * h), Sj = W(.62 * a, -.25 * h);
  const endY = lerp(0.08, 0.22, w);
  const An = new V3(Hj.x + 0.06 + 0.06 * e, endY, 0);
  hindLeg(legChain.RN, Hj, An, e, 0.13, 1);
  hindLeg(legChain.RF, new V3(Hj.x - 0.05, Hj.y, 0), new V3(An.x - 0.1, endY, 0), e, -0.13, 1);
  const pfx = Sj.x + lerp(0.16, 0.64, e);
  const wN = foreLeg(legChain.FN, Sj, pfx, e, w, 0.11, 1).clone();
  const wF = foreLeg(legChain.FF, new V3(Sj.x - 0.04, Sj.y, 0), pfx - 0.1, e, w, -0.11, 1).clone();
  for (const k in legs) { legs[k].tube.update((s, r) => legChain[k].ring(s, r)); setMetal(legs[k], metal); }
  const pk = Math.max(0.001, 1 - w);
  pawAt(pawChain.RN, An.x + 0.04, 0.13, pk); pawAt(pawChain.RF, An.x - 0.06, -0.13, pk);
  pawAt(pawChain.FN, pfx, 0.11, pk); pawAt(pawChain.FF, pfx - 0.1, -0.11, pk);
  for (const k in paws) { paws[k].tube.update((s, r) => pawChain[k].ring(s, r)); paws[k].base.visible = paws[k].shells.visible = w < 0.98; }
  const wpos = { RN: [An.x, 0.13], RF: [An.x - 0.1, -0.13], FN: [wN.x, 0.11], FF: [wF.x, -0.11] };
  for (const k in catWheels) {
    const wh = catWheels[k]; wh.visible = w > 0.02;
    if (wh.visible) { wh.position.set(wpos[k][0], 0.22 * w, wpos[k][1]); wh.scale.setScalar(w); }
  }
  for (const k of ['RN', 'RF']) {
    const sp = springs[k], ch = legChain[k];
    sp.visible = metal > 0.02;
    if (sp.visible) {
      tmpA.copy(ch.p[1]); tmpB.copy(ch.p[4]).sub(tmpA); const len = tmpB.length();
      sp.position.copy(tmpA); qtmp.setFromUnitVectors(up, tmpB.normalize()); sp.quaternion.copy(qtmp);
      sp.scale.set(metal * 1.4, len, metal * 1.4);
    }
  }

  /* 荷台化 */
  bodyFrame.position.set(B.cx, B.cy, 0); bodyFrame.rotation.z = ang;
  bodyFrame.visible = woodK > 0.01;
  if (bodyFrame.visible) {
    for (const p of planks) { p.scale.set(a * 1.7, 0.06 * woodK, 0.05 * woodK); p.position.set(0, p.userData.y * h, p.userData.z * (0.7 + 0.3 * woodK)); }
    posts.forEach((p, i) => { const side = i % 2 ? 1 : -1, j = Math.floor(i / 2); p.scale.set(0.05 * woodK, h * 1.5 * woodK, 0.05 * woodK); p.position.set(-a * 0.8 + j * (a * 1.6 / 5), h * 0.5, side * 0.27); });
  }

  /* 首と頭 */
  const hx = Sx + 0.38 + 0.08 * e, hy = Math.max(Sy + 0.38 - 0.46 * clamp(t * 1.4), 0.22);
  const tilt = -(16 * e - 2 * bump) * Math.PI / 180;
  headG.position.set(hx, hy, 0); headG.rotation.z = tilt;
  W(.52 * a, .38 * h, neckChain.p[0]);
  neckChain.p[2].set(hx - HS * (0.14 * Math.cos(tilt) - 0.02 * Math.sin(tilt)), hy - HS * (0.14 * Math.sin(tilt) + 0.02 * Math.cos(tilt)), 0);
  neckChain.p[1].set((neckChain.p[0].x + neckChain.p[2].x) / 2, (neckChain.p[0].y + neckChain.p[2].y) / 2 + 0.03, 0);
  neckChain.ru = [0.17, 0.15, 0.14]; neckChain.rd = [0.15, 0.15, 0.14]; neckChain.rs = [0.15, 0.13, 0.13];
  neckChain.prep(); neck.tube.update((s, r) => neckChain.ring(s, r));

  /* しっぽ */
  const base = W(-.9 * a, .72 * h);
  const wag = 0.04 * Math.sin(time * 5) + tailKick * 0.09 * Math.sin(time * 28);
  const q1 = new V3(base.x - 0.26 - 0.3 * e, base.y + 0.4 - 0.12 * e, 0);
  const q2 = new V3(base.x - 0.12 - 0.48 * e + wag, base.y + 0.84 - 0.52 * e, wag * 0.8);
  const q3 = new V3(base.x + 0.18 - 0.92 * e + wag * 1.4, base.y + 0.98 - 0.7 * e, wag * 1.5);
  for (let i = 0; i < 8; i++) {
    const k = i / 7, u = 1 - k;
    tailChain.p[i].set(
      u * u * u * base.x + 3 * u * u * k * q1.x + 3 * u * k * k * q2.x + k * k * k * q3.x,
      u * u * u * base.y + 3 * u * u * k * q1.y + 3 * u * k * k * q2.y + k * k * k * q3.y,
      3 * u * k * k * q2.z + k * k * k * q3.z);
    tailChain.ru[i] = tailChain.rd[i] = tailChain.rs[i] = lerp(0.085, 0.042, k);
  }
  tailChain.prep(); tail.tube.update((s, r) => tailChain.ring(s, r));

  /* 表情 */
  const closed = eyeMode === 'closed' || (eyeMode === 'open' && t > 0.3);
  const angry = eyeMode === 'angry';
  for (const l of lids) l.rotation.x = closed ? 1.5 : -0.45;
  for (const sl of slits) sl.visible = closed;
  for (const p of pupils) p.scale.set(angry ? 2.6 : 1, 1, 1);
  earN.rotation.z = earF.rotation.z = angry ? 0.75 : 0;
  earN.rotation.x = angry ? -0.4 : 0; earF.rotation.x = angry ? 0.4 : 0;

  aura.intensity = 4 * t * t;
  W(-.6 * a, .45 * h, geo.butt);
  geo.head.set(hx + 0.05, hy + 0.05, 0);
  W(0, 0, geo.body[0]); W(.5 * a, 0, geo.body[1]);
  geo.angle = Math.max(0, -ang * 180 / Math.PI);
}

/* ================= 音 ================= */
let actx = null, master = null, noise = null, muted = false;
function audioUnlock() {
  if (!actx) {
    const AC = window.AudioContext || window.webkitAudioContext;
    if (!AC) return;
    try { actx = new AC(); } catch (e) { return; }
    master = actx.createGain(); master.gain.value = 0.55; master.connect(actx.destination);
    noise = actx.createBuffer(1, actx.sampleRate, actx.sampleRate);
    const d = noise.getChannelData(0);
    for (let i = 0; i < d.length; i++) d[i] = Math.random() * 2 - 1;
  }
  if (actx.state === 'suspended') actx.resume().catch(() => {});
}
const ok = () => actx && !muted;
function env(g, t, peak, a, d) { g.gain.setValueAtTime(0.0001, t); g.gain.exponentialRampToValueAtTime(peak, t + a); g.gain.exponentialRampToValueAtTime(0.0001, t + a + d); }
function noiseSrc() { const s = actx.createBufferSource(); s.buffer = noise; return s; }
function sfxSlap() {
  if (!ok()) return; const t = actx.currentTime;
  const s = noiseSrc(), bp = actx.createBiquadFilter(), g = actx.createGain();
  bp.type = 'bandpass'; bp.frequency.value = 900 + Math.random() * 700; bp.Q.value = 1.4;
  env(g, t, 0.8, 0.004, 0.08);
  s.connect(bp).connect(g).connect(master); s.start(t, Math.random() * 0.5); s.stop(t + 0.12);
  const o = actx.createOscillator(), g2 = actx.createGain();
  o.type = 'sine'; o.frequency.setValueAtTime(190, t); o.frequency.exponentialRampToValueAtTime(70, t + 0.09);
  env(g2, t, 0.6, 0.004, 0.1); o.connect(g2).connect(master); o.start(t); o.stop(t + 0.15);
}
function sfxMeow(p = 1) {
  if (!ok()) return; const t = actx.currentTime;
  const o = actx.createOscillator(), bp = actx.createBiquadFilter(), g = actx.createGain();
  o.type = 'sawtooth';
  o.frequency.setValueAtTime(430 * p, t); o.frequency.linearRampToValueAtTime(780 * p, t + 0.16); o.frequency.linearRampToValueAtTime(520 * p, t + 0.45);
  bp.type = 'bandpass'; bp.Q.value = 3; bp.frequency.setValueAtTime(900, t); bp.frequency.linearRampToValueAtTime(1800, t + 0.16); bp.frequency.linearRampToValueAtTime(800, t + 0.45);
  g.gain.setValueAtTime(0.0001, t); g.gain.exponentialRampToValueAtTime(0.55, t + 0.05); g.gain.setValueAtTime(0.55, t + 0.3); g.gain.exponentialRampToValueAtTime(0.0001, t + 0.5);
  o.connect(bp).connect(g).connect(master); o.start(t); o.stop(t + 0.55);
}
function sfxHiss(dur = 0.5) {
  if (!ok()) return; const t = actx.currentTime;
  const s = noiseSrc(), hp = actx.createBiquadFilter(), g = actx.createGain();
  hp.type = 'highpass'; hp.frequency.value = 2500;
  g.gain.setValueAtTime(0.0001, t); g.gain.exponentialRampToValueAtTime(0.35, t + 0.03); g.gain.exponentialRampToValueAtTime(0.0001, t + dur);
  s.connect(hp).connect(g).connect(master); s.start(t); s.stop(t + dur + 0.05);
}
function sfxPop() {
  if (!ok()) return; const t = actx.currentTime;
  const o = actx.createOscillator(), g = actx.createGain();
  o.type = 'triangle'; o.frequency.setValueAtTime(500, t); o.frequency.exponentialRampToValueAtTime(1400, t + 0.12);
  env(g, t, 0.4, 0.005, 0.14); o.connect(g).connect(master); o.start(t); o.stop(t + 0.2);
}
function sfxRise() {
  if (!ok()) return; const t = actx.currentTime;
  const o = actx.createOscillator(), g = actx.createGain();
  o.type = 'square'; o.frequency.setValueAtTime(160, t); o.frequency.exponentialRampToValueAtTime(1400, t + 1.3);
  g.gain.setValueAtTime(0.0001, t); g.gain.exponentialRampToValueAtTime(0.16, t + 0.1); g.gain.setValueAtTime(0.16, t + 1.2); g.gain.exponentialRampToValueAtTime(0.0001, t + 1.35);
  o.connect(g).connect(master); o.start(t); o.stop(t + 1.4);
}
function sfxBoom() {
  if (!ok()) return; const t = actx.currentTime;
  const s = noiseSrc(), lp = actx.createBiquadFilter(), g = actx.createGain();
  lp.type = 'lowpass'; lp.frequency.setValueAtTime(900, t); lp.frequency.exponentialRampToValueAtTime(120, t + 0.9);
  env(g, t, 1, 0.01, 0.9); s.connect(lp).connect(g).connect(master); s.start(t); s.stop(t + 1);
  const o = actx.createOscillator(), g2 = actx.createGain();
  o.type = 'sine'; o.frequency.setValueAtTime(110, t); o.frequency.exponentialRampToValueAtTime(32, t + 0.7);
  env(g2, t, 0.9, 0.01, 0.75); o.connect(g2).connect(master); o.start(t); o.stop(t + 0.85);
}
function sfxHorn(dur = 1) {
  if (!ok()) return; const t = actx.currentTime;
  const g = actx.createGain(), lp = actx.createBiquadFilter();
  lp.type = 'lowpass'; lp.frequency.value = 2200;
  g.gain.setValueAtTime(0.0001, t); g.gain.exponentialRampToValueAtTime(0.3, t + 0.04); g.gain.setValueAtTime(0.3, t + dur - 0.08); g.gain.exponentialRampToValueAtTime(0.0001, t + dur);
  lp.connect(g).connect(master);
  [233, 294, 349].forEach(fq => { const o = actx.createOscillator(); o.type = 'sawtooth'; o.frequency.value = fq; o.detune.value = Math.random() * 10 - 5; o.connect(lp); o.start(t); o.stop(t + dur + 0.02); });
}
function sfxEngine() {
  if (!ok()) return; const t = actx.currentTime;
  const o = actx.createOscillator(), lp = actx.createBiquadFilter(), g = actx.createGain();
  o.type = 'sawtooth'; o.frequency.setValueAtTime(50, t); o.frequency.linearRampToValueAtTime(120, t + 0.8); o.frequency.linearRampToValueAtTime(70, t + 1.6);
  lp.type = 'lowpass'; lp.frequency.value = 500;
  g.gain.setValueAtTime(0.0001, t); g.gain.exponentialRampToValueAtTime(0.35, t + 0.1); g.gain.setValueAtTime(0.35, t + 1.2); g.gain.exponentialRampToValueAtTime(0.0001, t + 1.7);
  o.connect(lp).connect(g).connect(master); o.start(t); o.stop(t + 1.8);
}
function buzz(p) { try { if (navigator.vibrate) navigator.vibrate(p); } catch (e) {} }

/* ================= ゲーム進行 ================= */
const el = {};
['msg', 'fill', 'pct', 'angle', 'taps', 'time', 'hint', 'result', 'title', 'mute', 'startBtn', 'hornBtn', 'driveBtn', 'retryBtn', 'viewBtn', 'rTime', 'rTaps', 'rHead', 'rKick', 'rRank', 'rBest', 'pops', 'flash'].forEach(id => { el[id] = $(id); });
const STAGES = [
  { at: 0.00 }, { at: 0.08, sfx: 'meow' }, { at: 0.20 }, { at: 0.33, sfx: 'meow' }, { at: 0.46 },
  { at: 0.56, sfx: 'pop' }, { at: 0.67, sfx: 'hiss' }, { at: 0.78 }, { at: 0.89, sfx: 'meow2' }, { at: 0.96 }
].map((st, i) => ({ ...st, key: 'stage' + i }));
const pickOne = key => { const a = T(key); return a[Math.floor(Math.random() * a.length)]; };
let state = 'title', level = 0, disp = 0, taps = 0, headTaps = 0, kicks = 0;
let startTime = 0, endTime = 0, lastTap = -1e9, recent = [], maxStage = 0, droppingShown = false;
let shake = 0, flash = 0, transStart = 0, swapped = false, truckEnter = 0, drive = null, truckX = 0;
let ready = false, wantStart = false;

let lastMsg = { key: 'stage0', kind: '' };
function setMsg(key, kind, quiet) {
  lastMsg = { key, kind: kind || '' };
  el.msg.className = ''; void el.msg.offsetWidth;
  el.msg.className = (quiet ? '' : 'go') + (kind ? ' ' + kind : '');
  el.msg.textContent = T(key);
}
function stageSfx(k) {
  if (k === 'meow') sfxMeow(1 + Math.random() * 0.15);
  else if (k === 'meow2') sfxMeow(0.8);
  else if (k === 'pop') sfxPop();
  else if (k === 'hiss') sfxHiss(0.8);
}
const pops = [];
const projV = new V3();
function popup(world, text, color, size) {
  const d = document.createElement('span');
  d.className = 'pop'; d.textContent = text; d.style.color = color; d.style.fontSize = size + 'px';
  el.pops.appendChild(d);
  pops.push({ node: d, w: world.clone(), born: performance.now(), rot: rnd(-12, 12) });
}
function hitButt(p, now) {
  if (state === 'ready') { state = 'playing'; startTime = now; }
  recent.push(now); recent = recent.filter(x => now - x < 1000);
  if (recent.length >= 12) {
    recent = []; kicks++; level = Math.max(0, level - 0.07); shake = Math.max(shake, 0.08);
    eyeMode = 'angry'; eyeUntil = now + 900;
    popup(p, T('kickPop'), '#e0262b', 26); setMsg('kickMsg', 'bad');
    sfxHiss(0.35); buzz([30, 40, 30]);
    return;
  }
  taps++;
  level = Math.min(1, level + 0.022 * (1 - 0.35 * level));
  lastTap = now; droppingShown = false; bump = 1; tailKick = 1;
  if (eyeMode !== 'angry') { eyeMode = 'closed'; eyeUntil = now + 220; }
  popup(p, pickOne('slaps'), '#2b2418', rnd(19, 25));
  sfxSlap(); buzz(8);
  if (level >= 1) beginTransform(now);
}
function hitHead(p, now) {
  headTaps++; level = Math.max(0, level - 0.03);
  eyeMode = 'angry'; eyeUntil = now + 800;
  const msgs = T('head'), idx = Math.floor(Math.random() * msgs.length);
  popup(p, msgs[idx], '#e0262b', 19);
  if (idx === 2) sfxHiss(0.4); else sfxMeow(1.25);
  buzz(20);
}
function honk(p) {
  sfxHorn(0.7); buzz(30); popup(p, T('honkPop'), '#007a2f', 24);
  truckEnter = performance.now();
  truck.head.emissiveIntensity = 4;
}
function startDrive() {
  if (drive || state !== 'done') return;
  drive = performance.now();
  sfxHorn(0.45); setTimeout(sfxEngine, 150);
  popup(new V3(1.2, 1.8, 0.7), T('drivePop'), '#2b2418', 26);
}
function beginTransform(now) {
  state = 'transform'; transStart = now; endTime = now; swapped = false;
  setMsg('transform', 'big'); sfxRise();
}
function doSwap(now) {
  flash = 1; shake = 0.12;
  useScene('out'); setView('out', false);
  camera.position.set(VIEW.out.pos.x * 0.55, 1.4, VIEW.out.pos.z * 0.55);
  setView('out', true);
  truckEnter = now;
  sfxBoom(); setTimeout(() => sfxHorn(1.2), 300);
  confetti();
  setMsg('done', 'big');
  buzz([60, 50, 120]);
}
function rankFor(secs) {
  let r = T(secs < 10 ? 'rank1' : secs < 16 ? 'rank2' : secs < 28 ? 'rank3' : 'rank4');
  if (headTaps >= 5) r += T('rankHead'); else if (kicks >= 3) r += T('rankKick');
  return r;
}
let resultData = null;
function renderResult() {
  if (!resultData) return;
  const d = resultData;
  el.rTime.textContent = T('secs', I18N.num(d.secs, 2));
  el.rTaps.textContent = T('count', taps); el.rHead.textContent = T('count', headTaps); el.rKick.textContent = T('count', kicks);
  el.rRank.textContent = rankFor(d.secs);
  el.rBest.textContent = d.newBest ? (d.prev > 0 ? T('newBest', I18N.num(d.prev, 2)) : T('firstClear')) : T('bestIs', I18N.num(d.prev, 2));
}
function showResult() {
  const secs = (endTime - startTime) / 1000;
  let best = NaN;
  try { best = parseFloat(localStorage.getItem('ketsuage-best')); } catch (e) {}
  const newBest = !(best > 0) || secs < best;
  if (newBest) { try { localStorage.setItem('ketsuage-best', String(secs)); } catch (e) {} }
  resultData = { secs, newBest, prev: best };
  renderResult();
  el.result.classList.remove('hidden'); el.hint.classList.add('hidden');
  setMsg('tapTruck');
  setTimeout(() => el.result.scrollIntoView({ behavior: calm ? 'auto' : 'smooth', block: 'nearest' }), 60);
}
function reset() {
  level = 0; disp = 0; taps = 0; headTaps = 0; kicks = 0; startTime = 0; endTime = 0; lastTap = -1e9; recent = [];
  maxStage = 0; droppingShown = false; drive = null; truckX = 0; eyeMode = 'open';
  truck.root.position.x = -0.1; confMesh.visible = false;
  useScene('room'); setView('room', false);
  el.result.classList.add('hidden'); el.hint.classList.remove('hidden');
  setMsg('stage0'); resultData = null;
  state = 'ready';
}

/* ================= 入力 ================= */
const ray = new THREE.Raycaster(), ndc = new THREE.Vector2(), sph = new THREE.Sphere(), hitP = new V3();
const truckBox = new THREE.Box3();
let downs = new Map();
function rayFrom(cx, cy) {
  const r = canvas.getBoundingClientRect();
  ndc.set(((cx - r.left) / r.width) * 2 - 1, -((cy - r.top) / r.height) * 2 + 1);
  ray.setFromCamera(ndc, camera);
}
function tryHit(center, radius) {
  sph.set(center, radius);
  const p = ray.ray.intersectSphere(sph, new V3());
  return p ? { p, d: p.distanceTo(ray.ray.origin) } : null;
}
function handleTap(cx, cy) {
  audioUnlock();
  const now = performance.now();
  rayFrom(cx, cy);
  if (state === 'done') {
    truckBox.setFromObject(truck.root);
    const p = ray.ray.intersectBox(truckBox, new V3());
    if (p && !drive) honk(p);
    return;
  }
  if (state !== 'ready' && state !== 'playing') return;
  const hb = tryHit(geo.butt, 0.5), hh = tryHit(geo.head, 0.3);
  const hs = tryHit(geo.body[0], 0.48) || tryHit(geo.body[1], 0.45);
  if (hh && (!hb || hh.d < hb.d)) { hitHead(hh.p, now); return; }
  if (hb) { hitButt(hb.p, now); return; }
  if (hs) { popup(hs.p, T('back'), '#2b2418', 16); return; }
  const fp = ray.ray.intersectPlane(new THREE.Plane(new V3(0, 1, 0), 0), new V3()) || geo.body[0].clone();
  popup(fp, T('miss'), '#7a6f5e', 17);
}
canvas.addEventListener('pointerdown', e => { downs.set(e.pointerId, { x: e.clientX, y: e.clientY, t: performance.now(), multi: downs.size > 0 }); if (downs.size > 1) for (const d of downs.values()) d.multi = true; });
canvas.addEventListener('pointerup', e => {
  const d = downs.get(e.pointerId); downs.delete(e.pointerId);
  if (!d || d.multi) return;
  if (Math.hypot(e.clientX - d.x, e.clientY - d.y) < 10 && performance.now() - d.t < 400) handleTap(e.clientX, e.clientY);
});
canvas.addEventListener('pointercancel', e => downs.delete(e.pointerId));
document.addEventListener('keydown', e => {
  if ((e.key === ' ' || e.key === 'Enter') && (state === 'ready' || state === 'playing') && el.title.classList.contains('hidden') && e.target === document.body) {
    e.preventDefault(); audioUnlock(); hitButt(geo.butt, performance.now());
  }
});

/* ================= ループ ================= */
let last = performance.now(), frameCount = 0, slowAcc = 0;
function resize() {
  const w = stageEl.clientWidth, h = stageEl.clientHeight;
  if (!w || !h) return;
  renderer.setSize(w, h, false); camera.aspect = w / h; camera.updateProjectionMatrix();
}
const ro = new ResizeObserver(resize); ro.observe(stageEl);
const shakeOff = new V3();
function frame(now) {
  const dt = Math.min(0.05, (now - last) / 1000); last = now;
  const time = now / 1000;
  if (state === 'playing' && now - lastTap > 700) {
    level = Math.max(0, level - 0.10 * dt);
    if (!droppingShown && level > 0.05 && now - lastTap > 1200) { droppingShown = true; setMsg('dropping', 'bad'); }
  }
  if (state === 'transform' || state === 'done') disp = 1; else disp += (level - disp) * Math.min(1, dt * 10);
  bump = Math.max(0, bump - dt * 6); tailKick = Math.max(0, tailKick - dt * 2.5);
  if (eyeMode !== 'open' && now > eyeUntil) eyeMode = 'open';
  if (state === 'playing') {
    for (let i = STAGES.length - 1; i > maxStage; i--) {
      if (disp >= STAGES[i].at) { maxStage = i; setMsg(STAGES[i].key); stageSfx(STAGES[i].sfx); break; }
    }
  }
  if (state === 'transform') {
    const k = (now - transStart) / 1000;
    if (k < 1.3) { shake = Math.max(shake, 0.02 + k * 0.05); aura.intensity = 4 + Math.abs(Math.sin(k * 18)) * 30; }
    else if (!swapped) { swapped = true; doSwap(now); }
    if (k > 3.3) { state = 'done'; showResult(); }
  }
  if (room.visible) { poseCat(disp, time); if (state === 'transform') aura.intensity = 4 + Math.abs(Math.sin(time * 18)) * 30; }
  if (outdoor.visible) updateTruck(now, dt);
  updateHud(now);

  if (camTween) {
    const k = clamp((now - camTween.t0) / 1300), q = ease(k);
    camera.position.lerpVectors(camTween.p0, camTween.p1, q); controls.target.lerpVectors(camTween.q0, camTween.q1, q);
    if (k >= 1) camTween = null;
  }
  controls.update();
  shake = Math.max(0, shake - dt * 0.2);
  if (shake > 0.002 && !calm) { shakeOff.set(rnd(-1, 1), rnd(-1, 1), rnd(-1, 1)).multiplyScalar(shake); camera.position.add(shakeOff); }
  else shakeOff.set(0, 0, 0);
  renderer.render(scene, camera);
  camera.position.sub(shakeOff);
  flash = Math.max(0, flash - dt * 1.4); el.flash.style.opacity = flash.toFixed(2);
  updatePops(now);

  frameCount++;
  if (frameCount > 20 && frameCount < 140) { slowAcc += dt; if (frameCount === 139 && slowAcc / 119 > 0.03 && dpr > 1.2) { dpr = Math.max(1, dpr * 0.7); renderer.setPixelRatio(dpr); resize(); } }
  if (!TEST) requestAnimationFrame(frame);
}
function updateTruck(now, dt) {
  let s = 1;
  const ke = (now - truckEnter) / 1000;
  if (ke < 1 && !calm) s = 1 + 0.06 * Math.sin(ke * 14) * (1 - ke);
  truck.bodyG.position.y = ke < 1.2 && !calm ? Math.sin(ke * 12) * 0.08 * (1.2 - ke) : 0;
  truck.root.scale.setScalar(0.42 * s);
  truck.head.emissiveIntensity = Math.max(1.2, truck.head.emissiveIntensity - dt * 6);
  let dx = -0.1;
  if (drive) {
    const p = (now - drive) / 3200;
    if (p >= 1) drive = null;
    else if (p < 0.42) dx = -0.1 + ((p / 0.42) ** 2) * 40;
    else if (p < 0.58) dx = 40;
    else { const q = (p - 0.58) / 0.42; dx = -40 + (1 - (1 - q) ** 2) * 39.9; }
  }
  const moved = dx - truckX;
  if (Math.abs(moved) < 10) for (const w of truck.wheels) w.userData.spin.rotation.z -= moved / (w.userData.r * 0.42);
  truckX = dx; truck.root.position.x = dx;
  if (confMesh.visible) {
    const m = new THREE.Matrix4(), q = new THREE.Quaternion(), one = new V3(1, 1, 1);
    let any = false;
    confs.forEach((c, i) => {
      if (!c.alive) { m.makeScale(0, 0, 0); confMesh.setMatrixAt(i, m); return; }
      c.v.y -= 6 * dt; c.v.multiplyScalar(1 - 0.8 * dt); c.p.addScaledVector(c.v, dt);
      c.r.x += c.w.x * dt; c.r.y += c.w.y * dt; c.r.z += c.w.z * dt;
      if (c.p.y < 0.01) { c.p.y = 0.01; c.v.set(0, 0, 0); c.w.set(0, 0, 0); }
      q.setFromEuler(c.r); m.compose(c.p, q, one); confMesh.setMatrixAt(i, m); any = true;
    });
    confMesh.instanceMatrix.needsUpdate = true;
    if (!any) confMesh.visible = false;
  }
}
function updateHud(now) {
  const pct = Math.round((state === 'transform' || state === 'done' ? 1 : level) * 100);
  el.pct.textContent = pct + '%'; el.fill.style.width = pct + '%';
  el.fill.style.background = pct < 50 ? mixHex('#8a9a5b', '#ffdf00', pct / 50) : mixHex('#ffdf00', '#009c3b', (pct - 50) / 50);
  el.angle.textContent = Math.round(geo.angle) + '°';
  el.taps.textContent = taps;
  const ms = state === 'playing' ? now - startTime : (state === 'transform' || state === 'done') ? endTime - startTime : 0;
  el.time.textContent = I18N.num(ms / 1000, 1);
}
function mixHex(a, b, t) { return '#' + new THREE.Color(a).lerp(new THREE.Color(b), clamp(t)).getHexString(); }
function updatePops(now) {
  const r = stageEl.getBoundingClientRect();
  for (let i = pops.length - 1; i >= 0; i--) {
    const p = pops[i], k = (now - p.born) / 750;
    if (k >= 1) { p.node.remove(); pops.splice(i, 1); continue; }
    projV.copy(p.w).project(camera);
    const x = (projV.x + 1) / 2 * r.width, y = (1 - projV.y) / 2 * r.height - k * 40;
    const sc = k < 0.15 ? 0.6 + k / 0.15 * 0.6 : 1.2 - (k - 0.15) * 0.25;
    p.node.style.transform = `translate(${x.toFixed(1)}px,${y.toFixed(1)}px) translate(-50%,-50%) rotate(${p.rot.toFixed(1)}deg) scale(${sc.toFixed(2)})`;
    p.node.style.opacity = k > 0.6 ? ((1 - k) / 0.4).toFixed(2) : '1';
  }
}

/* ================= ボタン ================= */
function setMuted(m) { muted = m; el.mute.textContent = T(muted ? 'soundOff' : 'soundOn'); el.mute.setAttribute('aria-pressed', String(muted)); }
I18N.onChange(() => { setMuted(muted); setMsg(lastMsg.key, lastMsg.kind, true); renderResult(); });
el.mute.addEventListener('click', () => { audioUnlock(); setMuted(!muted); });
el.startBtn.addEventListener('click', () => { audioUnlock(); el.title.classList.add('hidden'); if (ready) { reset(); sfxMeow(); } else wantStart = true; });
el.hornBtn.addEventListener('click', () => { audioUnlock(); honk(new V3(1.6, 1.6, 0.7)); });
el.driveBtn.addEventListener('click', () => { audioUnlock(); startDrive(); });
el.retryBtn.addEventListener('click', () => { audioUnlock(); reset(); window.scrollTo({ top: 0, behavior: calm ? 'auto' : 'smooth' }); });
el.viewBtn.addEventListener('click', () => setView(viewMode, true));

/* ================= 起動 ================= */
useScene('room'); setView('room', false); resize();
poseCat(0, 0);
const hot = window.claude && window.claude.hot;
if (hot && hot.snapshot) hot.snapshot(() => ({ s: state === 'ready' || state === 'playing' ? 'play' : state === 'title' ? 'title' : 'done', level, taps, headTaps, kicks, muted, el: state === 'playing' ? performance.now() - startTime : 0 }));
function boot(d) {
  d = d || {};
  ready = true;
  loadingEl.remove();
  setMuted(muted);
  if (d.muted) setMuted(true);
  if (d.s === 'play') {
    el.title.classList.add('hidden'); reset();
    level = disp = clamp(+d.level || 0); taps = d.taps | 0; headTaps = d.headTaps | 0; kicks = d.kicks | 0;
    for (let i = 0; i < STAGES.length; i++) if (level >= STAGES[i].at) maxStage = i;
    if (d.el > 0) { state = 'playing'; startTime = performance.now() - d.el; lastTap = performance.now(); }
  } else if (wantStart) { reset(); }
  if (!TEST) requestAnimationFrame(frame);
}
if (TEST) {
  window.__game = {
    show(t, opts = {}) {
      state = opts.state || 'ready'; level = disp = t; eyeMode = opts.eye || 'open';
      if (opts.out) { useScene('out'); setView('out', false); camTween = null; confMesh.visible = false; truckEnter = -1e9; }
      else { useScene('room'); setView('room', false); }
      if (opts.cam) { camera.position.set(...opts.cam); }
      if (opts.target) { controls.target.set(...opts.target); }
      last = performance.now(); frame(performance.now());
    }
  };
}
if (hot && hot.ready) hot.ready(boot); else boot(hot && hot.data ? hot.data : {});
