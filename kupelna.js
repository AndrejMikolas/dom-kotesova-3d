// Kúpeľňa 1.07 – variant L v2 s murovanou priečkou pri sprche (webový model, dec 2026).
// Tvary prvkov sú prevzaté z náhľadu variantov (kupelna/kupelna3d.js), rozmery platia podľa kótovanej 2D schémy L v2.
// Miestne osi v metroch: x = od obývačky k chodbe, z = od okna k chodbe 1.05, y = výška; roh pri okne a obývačke = [6,21; 0; -7,55].
// Pôvodná kúpeľňa z Blendera sa odstráni, zostáva z nej len dlažba (pod patchworkom).
// Povrchy podľa finálneho návrhu L v2 z 27. 12. 2026: biely obklad 120 × 60 po strop, patchwork na podlahe, v sprche a v páse pri žľabe.
import * as THREE from 'three';
import { RoundedBoxGeometry } from 'three/addons/geometries/RoundedBoxGeometry.js';
import { mergeGeometries } from 'three/addons/utils/BufferGeometryUtils.js';

const ORIGIN = [6.21, .003, -7.55];
const W = 3.265, D = 3.235, H = 2.566;                        // svetlý rozmer a strop SDK
export const SILL = .905;                                      // horná hrana dosky = parapet okna nad hotovou podlahou
const WIN = {x0: .09, x1: .94, h: 2.3}, DOOR = {z0: 1.33, z1: 2.195, h: 2.05};

const ITEMS = [
  {t: 'counter', p: [[0, 0], [1.985, 0], [1.985, .65], [.48, .65], [.48, 2.05], [0, 2.05]], open: 1, noside: 1},
  {t: 'mach', r: [.74, .04, 1.34, .64], dry: 1},
  {t: 'mach', r: [1.36, .04, 1.96, .64]},
  {t: 'tall', r: [1.185, 0, 1.985, .3], h: 2.3},
  {t: 'robot', r: [.02, 0, .4, .475]},
  {t: 'sink', r: [.1, 1.1, .43, 2]},
  {t: 'mirror', g: [.03, 1.05, .03, 2.05], led: 1},
  {t: 'shower', r: [2.095, 0, 3.265, 1]},
  {t: 'wall', r: [1.985, 0, 2.095, 1]},
  {t: 'glass', g: [2.765, 1, 3.265, 1]},
  {t: 'slide', g: [2.095, 1, 2.765, 1]},
  {t: 'tub', r: [0, 2.535, 1.6, 3.235], tap: 'mid'},
  {t: 'basket', r: [1.75, 2.635, 2.11, 3.235], ikea: 1},
  {t: 'pred', r: [3.065, 2.35, 3.265, 3.235]},
  {t: 'wc', r: [2.515, 2.61, 3.065, 2.97]},
  {t: 'rad', r: [1.8, 3.155, 2.3, 3.235]},
  {t: 'bin', r: [0, 2.125, .16, 2.365], y: .42},
  {t: 'hanger', r: [0, 2.18, .42, 2.31], y: 1.3},
];

/* ---------- textúry ---------- */
function rnd(s) {return () => (s = s * 16807 % 2147483647) / 2147483647}
export function canvasTex(w, h, draw) {
  const c = document.createElement('canvas'); c.width = w; c.height = h; draw(c.getContext('2d'), w, h);
  const t = new THREE.CanvasTexture(c); t.colorSpace = THREE.SRGBColorSpace; t.wrapS = t.wrapT = THREE.RepeatWrapping; t.anisotropy = 8; return t;
}
// dubový efekt, vlákna pozdĺž osi u; 1 m × 1 m
const oakTex = () => canvasTex(1024, 1024, (g, w, h) => {
  const r = rnd(11); g.fillStyle = '#cfb48f'; g.fillRect(0, 0, w, h);
  for (let i = 0; i < 26; i++) {g.fillStyle = `rgba(${r() < .5 ? '160,118,72' : '238,214,176'},${.05 + r() * .09})`; g.fillRect(0, r() * h, w, 10 + r() * 60)}
  for (let i = 0; i < 620; i++) {
    const y = r() * h, amp = r() * 5, ph = r() * 6, f = 1 + Math.floor(r() * 2);
    g.strokeStyle = r() < .62 ? `rgba(120,82,44,${.05 + r() * .13})` : `rgba(250,230,196,${.06 + r() * .12})`; g.lineWidth = .5 + r() * 1.7;
    g.beginPath(); for (let x = 0; x <= w; x += 32) {const yy = y + Math.sin(x / w * Math.PI * 2 * f + ph) * amp; x ? g.lineTo(x, yy) : g.moveTo(x, yy)} g.stroke();
  }
});
// prútený výplet: tyčky zvislo, prúty striedavo pred a za nimi; 1 opakovanie = 12 cm
const weaveTex = () => canvasTex(512, 512, (g, w, h) => {
  const r = rnd(23), nx = 6, ny = 12, cw = w / nx, ch = h / ny; g.fillStyle = '#7d5f38'; g.fillRect(0, 0, w, h);
  for (let j = 0; j < ny; j++) for (let i = 0; i < nx; i++) {
    const front = (i + j) % 2, x = i * cw, y = j * ch, q = g.createLinearGradient(0, y, 0, y + ch), k = r() * 14 - 7, c = (a, b, d) => `rgb(${a + k},${b + k},${d + k})`;
    q.addColorStop(0, c(150, 116, 70)); q.addColorStop(.45, front ? c(218, 186, 134) : c(190, 154, 102)); q.addColorStop(1, c(134, 101, 58));
    g.fillStyle = q; g.fillRect(x - (front ? 4 : -4), y + 2, cw + (front ? 8 : -8), ch - 4);
  }
});

// biely veľkoformát 120 × 60 cm na ležato, škára na škáru; 1 opakovanie = jedna dlaždica
const TW = 1.2, TH = .6;
const bigTex = () => canvasTex(2048, 1024, (g, w, h) => {g.fillStyle = '#bcc2c5'; g.fillRect(0, 0, w, h); g.fillStyle = '#fbfcfb'; g.fillRect(3, 3, w - 6, h - 6)});
// patchwork.jpg = 2 × 2 dlaždice 20 × 20 cm, spolu jeden motív 40 × 40 cm; PATCH_X = škára, na ktorú dosadá pás v sprche
const PATCH = .4, PATCH_X = 2.48;

/* ---------- geometria ---------- */
// zaoblený obdĺžnik so stredom v 0 ako zoznam bodov
export function rrect(w, d, r, n = 8) {
  const p = [], hw = w / 2, hd = d / 2; r = Math.min(r, hw, hd);
  for (const [cx, cy, a] of [[hw - r, hd - r, 0], [r - hw, hd - r, 1], [r - hw, r - hd, 2], [hw - r, r - hd, 3]])
    for (let i = 0; i <= n; i++) {const t = (a + i / n) * Math.PI / 2; p.push([cx + r * Math.cos(t), cy + r * Math.sin(t)])}
  return p;
}
// plášť cez prstence [{y, pts}], voliteľne uzavretý dnom / vrchom
export function loft(rings, capA, capB) {
  const n = rings[0].pts.length, pos = [], idx = [];
  for (const g of rings) for (const p of g.pts) pos.push(p[0], g.y, p[1]);
  for (let k = 0; k < rings.length - 1; k++) for (let i = 0; i < n; i++) {
    const a = k * n + i, b = k * n + (i + 1) % n, c = a + n, d = b + n; idx.push(a, c, b, b, c, d);
  }
  for (const [on, k, flip] of [[capA, 0, 0], [capB, rings.length - 1, 1]]) if (on) {
    const g = rings[k], s = pos.length / 3; let cx = 0, cz = 0; for (const p of g.pts) {pos.push(p[0], g.y, p[1]); cx += p[0] / n; cz += p[1] / n}
    pos.push(cx, g.y, cz); for (let i = 0; i < n; i++) flip ? idx.push(s + i, s + n, s + (i + 1) % n) : idx.push(s + i, s + (i + 1) % n, s + n);
  }
  const q = new THREE.BufferGeometry(); q.setAttribute('position', new THREE.Float32BufferAttribute(pos, 3)); q.setIndex(idx); q.computeVertexNormals(); return q;
}
// doska s otvorom (obrys, otvor), spodok na y
export function plate(outer, hole, y, t) {
  const s = new THREE.Shape(outer.map(p => new THREE.Vector2(p[0], -p[1])));
  if (hole) s.holes.push(new THREE.Path(hole.map(p => new THREE.Vector2(p[0], -p[1]))));
  const g = new THREE.ExtrudeGeometry(s, {depth: t, bevelEnabled: false}); g.rotateX(-Math.PI / 2); g.translate(0, y, 0); return g;
}

class Bath {
  constructor() {
    this.top = SILL; this.opt = {}; this.L = ITEMS;
    const S = o => new THREE.MeshStandardMaterial(o), oak = oakTex();
    const oakV = oak.clone(); oakV.rotation = Math.PI / 2; oakV.needsUpdate = true;
    const weave = weaveTex(); weave.repeat.set(1 / .12, 1 / .12);
    this.m = {
      weave: S({map: weave, roughness: .95}), oak: S({map: oak, roughness: .55}), oakV: S({map: oakV, roughness: .55}), oakIn: S({color: '#b89c74', roughness: .7}),
      wall: S({color: '#f3f1ec', roughness: .95}), ceil: S({color: '#fbfaf7', roughness: 1}),
      white: S({color: '#fbfbfa', roughness: .16}), white2: S({color: '#fbfbfa', roughness: .16, side: THREE.DoubleSide}), wicker2: S({color: '#c9ab7c', roughness: 1, side: THREE.DoubleSide}), matt: S({color: '#f4f4f2', roughness: .5}), black: S({color: '#1d1e20', roughness: .42, metalness: .35}),
      grey: S({color: '#8d9296', roughness: .4, metalness: .5}), dark: S({color: '#101316', roughness: .12}), frame: S({color: '#f5f5f3', roughness: .4}),
      towel: S({color: '#7f9186', roughness: 1}), towel2: S({color: '#e9e2d4', roughness: 1}), wicker: S({color: '#c9ab7c', roughness: 1}), teal: S({color: '#3f7f8c', roughness: .5}), sand: S({color: '#d9b36a', roughness: .6}),
      glass: S({color: '#dff0ee', transparent: true, opacity: .2, roughness: .04, side: THREE.DoubleSide, depthWrite: false}),
      frost: S({color: '#eef4f3', transparent: true, opacity: .72, roughness: .7, side: THREE.DoubleSide, depthWrite: false}),
      chrome: S({color: '#eef0f2', roughness: .2, metalness: .82, envMapIntensity: 2.6}), led: S({color: '#fffdf6', emissive: '#fff4e2', emissiveIntensity: 1.1}),
      edge: S({color: '#8fc3bd', roughness: .2, transparent: true, opacity: .8}),
      lamp: S({color: '#fffaf0', emissive: '#fff0dc', emissiveIntensity: 1.2}), mirror: S({color: '#c3cdd2', roughness: .12, metalness: .35}),
    };
    const m = this.m, t = bigTex(), tb = t.clone(); tb.repeat.set(1 / TW, 1 / TH); tb.needsUpdate = true;
    const pt = new THREE.TextureLoader().load('./patchwork.jpg'); pt.colorSpace = THREE.SRGBColorSpace; pt.wrapS = pt.wrapT = THREE.RepeatWrapping; pt.anisotropy = 16;
    m.tap = m.chrome; m.mint = S({color: '#b7ccb0', roughness: .5, side: THREE.DoubleSide});
    m.tile = S({map: t, roughness: .16}); m.tileBox = S({map: tb, roughness: .16}); m.patch = S({map: pt, roughness: .5});
    m.front = new THREE.MeshPhysicalMaterial({color: '#fcfcfb', roughness: .12, clearcoat: 1, clearcoatRoughness: .03, envMapIntensity: 1.5});   // čelá zásuviek
  }

  add(geo, mat, x = 0, y = 0, z = 0, g = this.cur) {
    const m = new THREE.Mesh(geo, mat); m.position.set(x, y, z); m.castShadow = !mat.transparent; m.receiveShadow = true; g.add(m); return m;
  }

  box3(x0, x1, y0, y1, z0, z1, mat, r = 0) {
    const w = x1 - x0, h = y1 - y0, d = z1 - z0, g = r ? new RoundedBoxGeometry(w, h, d, 3, Math.min(r, w / 2.01, h / 2.01, d / 2.01)) : new THREE.BoxGeometry(w, h, d);
    if (mat.map) {
      const p = g.attributes.position, n = g.attributes.normal, u = g.attributes.uv;
      for (let i = 0; i < p.count; i++) {const X = p.getX(i) + x0 * 1.7, Y = p.getY(i) + y0 * 1.3, Z = p.getZ(i) + z0, a = Math.abs(n.getX(i)), b = Math.abs(n.getY(i)); a > .7 ? u.setXY(i, Z, Y) : b > .7 ? u.setXY(i, w > d ? X : Z, w > d ? Z : X) : u.setXY(i, X, Y)}
    }
    return this.add(g, mat, (x0 + x1) / 2, (y0 + y1) / 2, (z0 + z1) / 2);
  }

  rod(a, b, r, mat) {
    const A = new THREE.Vector3(...a), B = new THREE.Vector3(...b), d = B.clone().sub(A), m = this.add(new THREE.CylinderGeometry(r, r, d.length(), 14), mat);
    m.position.copy(A).addScaledVector(d, .5); m.quaternion.setFromUnitVectors(new THREE.Vector3(0, 1, 0), d.normalize()); return m;
  }

  // plocha s patchworkom; vzor je naviazaný na miestnosť, takže podlaha, sprcha a pás na stene majú spoločné škáry
  patchPlane(x0, x1, a0, a1, off, vert) {
    const g = new THREE.PlaneGeometry(x1 - x0, a1 - a0), u = g.attributes.uv, x = (x0 + x1) / 2, a = (a0 + a1) / 2;
    for (let i = 0; i < u.count; i++) u.setXY(i, (x0 - PATCH_X + u.getX(i) * (x1 - x0)) / PATCH, (vert ? a0 + u.getY(i) * (a1 - a0) : u.getY(i) * (a1 - a0) - a1) / PATCH);
    const o = vert ? this.add(g, this.m.patch, x, a, off) : this.add(g, this.m.patch, x, off, a); if (!vert) o.rotation.x = -Math.PI / 2; o.castShadow = false; return o;
  }

  // obklad na stene: wall N/S/E/W, a0..a1 pozdĺž steny od rohu (x alebo z), y0..y1 výška
  tilePlane(wall, a0, a1, y0, y1) {
    const g = new THREE.PlaneGeometry(a1 - a0, y1 - y0), u = g.attributes.uv, f = wall === 'S' || wall === 'W', a = (a0 + a1) / 2, y = (y0 + y1) / 2, e = .006;
    for (let i = 0; i < u.count; i++) u.setXY(i, (f ? -a1 : a0) / TW + u.getX(i) * (a1 - a0) / TW, (y0 + u.getY(i) * (y1 - y0)) / TH);
    const [x, z, q] = {N: [a, e, 0], S: [a, D - e, Math.PI], W: [e, a, Math.PI / 2], E: [W - e, a, -Math.PI / 2]}[wall], o = this.add(g, this.m.tile, x, y, z); o.rotation.y = q; o.castShadow = false; return o;
  }

  i_tub({r, tap}) {
    const m = this.m, w = r[2] - r[0], d = r[3] - r[1], x = (r[0] + r[2]) / 2, z = (r[1] + r[3]) / 2, h = .58;
    const out = rrect(w, d, .04), inn = (k, a) => rrect(w - .13 - k * 1.6, d - .13 - k, a);
    this.add(loft([{y: h, pts: out}, {y: 0, pts: out}].reverse().map(g => ({...g, pts: g.pts.slice().reverse()}))), m.white2, x, 0, z);
    this.add(plate(out, inn(0, .16), h - .001, .012), m.white, x, 0, z);
    this.add(loft([{y: h + .01, pts: inn(0, .16)}, {y: h - .06, pts: inn(.015, .155)}, {y: .24, pts: inn(.07, .14)}, {y: .15, pts: inn(.16, .1)}], false, true), m.white2, x, 0, z);
    this.add(new THREE.CylinderGeometry(.03, .03, .006, 24), m.tap, r[0] + .3, .156, z);
    // batéria a sprška pri stene k obývačke
    // miesto batérie: B(pozdĺž steny, od steny, výška)
    const B = tap === 'mid' ? (u, o, y) => [x + u, y, D - o] : (u, o, y) => [r[0] + o, y, z + u], M = m.tap;
    for (const u of [-.09, .09]) this.rod(B(u, 0, .82), B(u, .06, .82), .018, M);
    this.rod(B(-.13, .06, .82), B(.13, .06, .82), .024, M); this.rod(B(0, .06, .81), B(0, tap ? .21 : .2, .78), .014, M);
    this.rod(B(.2, .03, .82), B(.2, .05, 1), .011, M); this.rod(B(.2, .045, 1), B(.2, .075, 1), .035, M);
  }

  i_shower({r}) {
    const m = this.m, d = r[3] - r[1], c = (r[0] + r[2]) / 2;
    this.patchPlane(c - .2, c + .2, 0, H, .009, true);           // pás patchworku pri žľabe, obklad stien a podlaha sú vo fixtures()
    this.box3(r[0] + .12, r[2] - .12, .003, .008, r[1] + .05, r[1] + .11, m.black);
    // dažďová hlavica, tyč a batéria na murovanej stene k chodbe
    const z = r[1] + d * .48, x = W - .012;
    this.rod([x, 1.1, z], [x - .055, 1.1, z], .016, m.tap); this.rod([x - .055, 1.1, z - .14], [x - .055, 1.1, z + .14], .022, m.tap);
    this.rod([x - .055, 1.1, z], [x - .055, 2.18, z], .011, m.tap); this.rod([x - .055, 2.18, z], [x - .43, 2.18, z], .011, m.tap); this.rod([x - .43, 2.18, z], [x - .43, 2.13, z], .012, m.tap);
    this.add(new THREE.CylinderGeometry(.125, .125, .012, 40), m.tap, x - .43, 2.125, z);
    this.rod([x - .055, 1.62, z], [x - .1, 1.66, z + .01], .012, m.tap); this.rod([x - .1, 1.5, z + .01], [x - .115, 1.69, z + .01], .013, m.tap); this.rod([x - .1, 1.7, z + .01], [x - .135, 1.69, z + .01], .05, m.tap);
  }

  i_glass({g}, sh) {
    const m = this.m, h = 2, v = Math.abs(g[0] - g[2]) < .01, t = .005, side = v && sh && Math.abs(g[0] - sh.r[0]) < .02;
    if (v) this.box3(g[0] - t, g[0] + t, .01, h, g[1], g[3], side ? m.frost : m.glass); else this.box3(g[0], g[2], .01, h, g[1] - t, g[1] + t, m.glass);
    const p = .012, y1 = h + .012;
    if (v) {this.box3(g[0] - p, g[0] + p, 0, .02, g[1], g[3], m.chrome); this.box3(g[0] - p, g[0] + p, 0, h, g[1], g[1] + .02, m.chrome); this.box3(g[0] - .006, g[0] + .006, .02, h, g[3] - .006, g[3], m.edge)}
    else {this.box3(g[0], g[2], 0, .02, g[1] - p, g[1] + p, m.chrome); this.box3(g[2] - .02, g[2], 0, h, g[1] - p, g[1] + p, m.chrome); this.box3(g[0], g[0] + .006, .02, h, g[1] - .006, g[1] + .006, m.edge);
      if (sh) this.rod([sh.r[0], y1, g[1]], [g[2], y1, g[1]], .012, m.chrome)}                                                    // stabilizačná tyč nad vstupom
  }

  i_slide({g}) {
    const m = this.m, w = (g[2] - g[0] + .04) / 2, h = 1.97, op = this.opt.slide;
    for (const [x, z] of [[g[0], g[1] - .05], [g[2] + .01 - w, g[1] - .025]]) {
      const a = op ? W - .02 - w : x; this.box3(a, a + w, .015, h, z - .003, z + .003, m.glass); for (const e of [a, a + w - .005]) this.box3(e, e + .005, .015, h, z - .003, z + .003, m.edge);
    }
    const a = op ? W - .02 - w : g[0]; this.rod([a + .05, .95, g[1] - .068], [a + .05, 1.2, g[1] - .068], .008, m.chrome);
    this.box3(g[0], W, 1.97, 2.012, g[1] - .062, g[1] + .008, m.chrome); this.box3(g[0], g[2], 0, .012, g[1] - .062, g[1] + .008, m.chrome);
  }

  i_wall({r}) {
    const q = this.box3(r[0], r[2], 0, H, r[1], r[3], this.m.tileBox).geometry.attributes.uv; for (let i = 0; i < q.count; i++) q.setY(i, q.getY(i) + H / 2);   // škáry v rovine so stenami
    const g = new THREE.PlaneGeometry(r[3] - r[1], H), u = g.attributes.uv; for (let i = 0; i < u.count; i++) u.setXY(i, u.getX(i) * (r[3] - r[1]) / TW, u.getY(i) * H / TH);
    this.add(g, this.m.tile, r[2] + .003, H / 2, (r[1] + r[3]) / 2).rotation.y = Math.PI / 2;
  }

  i_mirror({g, led}) {
    const m = this.m, z0 = g[1], z1 = g[3], y0 = 1.2, y1 = 1.9, d = .15;
    this.box3(0, d - .004, y0, y1, z0, z1, m.matt, .003);
    this.add(new THREE.PlaneGeometry(z1 - z0 - .006, y1 - y0 - .006), m.mirror, d, (y0 + y1) / 2, (z0 + z1) / 2).rotation.y = Math.PI / 2;
    this.box3(d - .003, d + .0015, y0, y1, (z0 + z1) / 2 - .001, (z0 + z1) / 2 + .001, m.black);
    if (led) {
      for (const [a, b, c, e] of [[y1 - .035, y1 - .015, z0 + .015, z1 - .015], [y0 + .015, y0 + .035, z0 + .015, z1 - .015], [y0 + .035, y1 - .035, z0 + .015, z0 + .035], [y0 + .035, y1 - .035, z1 - .035, z1 - .015]]) this.box3(d, d + .003, a, b, c, e, m.led).castShadow = false;
      this.box3(.03, d - .02, y0 - .004, y0, z0 + .03, z1 - .03, m.led).castShadow = false;
    }
  }

  i_counter({p, open, noside}) {
    const m = this.m, X1 = p[1][0], dn = p[2][1], dw = p[3][0], Z1 = p[4][1], top = this.top, t = .035, u = top - t, b0 = .36, zs = 1.05, f = dw - .02;
    this.box3(0, X1, u, top, 0, dn, m.oak);
    // rameno k umývadlu s výrezom, kresba dreva pozdĺž ramena
    const g = plate([[0, dn], [dw, dn], [dw, Z1], [0, Z1]].reverse(), rrect(.33, .9, .05).map(q => [q[0] + .265, q[1] + 1.55]), u, t), P = g.attributes.position, U = g.attributes.uv;
    for (let i = 0; i < P.count; i++) U.setXY(i, P.getZ(i), P.getX(i) + P.getY(i)); this.add(g, m.oak);
    // korpus: roh a dvierka až po dosku, pod umývadlom nižší kvôli mise
    if (open) {
      this.box3(0, f, b0, b0 + .02, 0, zs, m.oak); this.box3(0, f, b0 + .02, u, zs - .018, zs, m.oakV); this.box3(0, .008, b0 + .02, u, .008, zs - .018, m.oakV); this.box3(0, f, b0 + .02, u, .001, .009, m.oakV);
      const y = b0 + .02; for (let k = 0; k < 3; k++) this.box3(.1, .38, y + k * .05, y + .047 + k * .05, .68, .98, k % 2 ? m.towel : m.towel2, .02);
      this.box3(.1, .4, y, y + .24, .3, .6, m.wicker, .012); this.box3(.06, .36, y, y + .2, .03, .26, m.wicker, .012);
    } else this.box3(0, f - .018, b0, u, 0, zs, m.oak);
    this.box3(0, f - .018, b0, u - .1, zs, Z1, m.oak); this.box3(0, f - .018, u - .1, u, Z1 - .018, Z1, m.oak);
    const grip = .028, hh = (u - b0) / 2; this.box3(f - .032, f - .027, u - .06, u, open ? zs : dn, Z1 - .018, m.oakIn);
    if (!open) this.box3(f - .016, f, b0, u - grip, dn + .012, zs - .0015, m.oak, .002);
    for (let k = 0; k < 2; k++) this.box3(f - .016, f, b0 + k * hh + .0015, b0 + (k + 1) * hh - grip, zs + .0015, Z1, m.front, .002);
    // bočnice pri sušičke a pri sprche
    if (!noside) {this.box3(.7, .72, 0, u, .002, dn - .01, m.oakV); this.box3(X1 - .02, X1, 0, u, .002, dn - .01, m.oakV)}
    this.box3(1.0, 1.16, top, top + .045, .36, .56, m.towel, .018); this.box3(1.0, 1.16, top + .045, top + .09, .36, .56, m.towel2, .018);
  }

  i_sink({r}) {
    const m = this.m, X = (r[0] + r[2]) / 2, Z = (r[1] + r[3]) / 2, w = r[2] - r[0], d = r[3] - r[1], top = this.top, inn = (k, a) => rrect(w - .024 - k, d - .024 - k * 1.3, a);
    this.add(plate(rrect(w + .02, d + .02, .055), inn(0, .045), top - .004, .012), m.white, X, 0, Z);
    this.add(loft([{y: top + .008, pts: inn(0, .045)}, {y: top - .02, pts: inn(.004, .045)}, {y: top - .1, pts: inn(.05, .04)}, {y: top - .118, pts: inn(.1, .03)}], false, true), m.white2, X, 0, Z);
    this.add(new THREE.CylinderGeometry(.03, .03, .006, 24), m.grey, X, top - .115, Z);
    for (const f of [.25, .75]) {const z = r[1] + d * f, x = .055; this.rod([x, top, z], [x, top + .15, z], .018, m.tap); this.rod([x, top + .13, z], [x + .15, top + .115, z], .012, m.tap); this.rod([x, top + .15, z], [x - .004, top + .163, z], .016, m.tap); this.rod([x, top + .163, z], [x + .07, top + .178, z], .006, m.tap)}
    this.rod([.055, top, Z], [.055, top + .13, Z], .028, m.sand); this.rod([.055, top + .13, Z], [.055, top + .16, Z], .007, m.tap); this.rod([.055, top + .16, Z], [.095, top + .16, Z], .007, m.tap);
  }

  i_hanger({r, y}) {
    const m = this.m, zc = (r[1] + r[3]) / 2, M = m.chrome; this.box3(0, .012, y - .035, y + .035, r[1] - .025, r[3] + .025, M, .005);
    for (const [z, t] of [[r[1], m.towel], [r[3], m.towel2]]) {
      this.rod([.01, y, z], [r[2], y, z], .009, M); this.rod([r[2] - .006, y, z], [r[2] + .006, y, z], .013, M);
      for (const s of [-1, 1]) this.box3(.09, .37, y - (s < 0 ? .5 : .42), y + .012, z + (s < 0 ? -.019 : .009), z + (s < 0 ? -.009 : .019), t, .004); this.box3(.09, .37, y + .009, y + .018, z - .019, z + .019, t, .004);
    }
  }

  // nástenný odpadkový kôš s vekom, oválny a rebrovaný (IKEA KINNASJÖ)
  i_bin({r, y}) {
    const m = this.m, a = (r[2] - r[0]) / 2 - .004, b = (r[3] - r[1]) / 2, x = r[0] + .008 + a, z = (r[1] + r[3]) / 2;
    const oval = (k, rib) => Array.from({length: 192}, (_, i) => {const t = i / 192 * Math.PI * 2, f = k - (rib && i % 4 < 2 ? .02 : 0); return [Math.cos(t) * a * f, Math.sin(t) * b * f]});
    this.add(loft([{y: .132, pts: oval(.97, 1)}, {y: 0, pts: oval(.86, 1)}], true, true), m.mint, x, y, z);
    this.add(loft([{y: .15, pts: oval(.97)}, {y: .144, pts: oval(1)}, {y: .132, pts: oval(1)}], true, true), m.mint, x, y, z);
    this.box3(0, .02, y + .06, y + .12, z - .04, z + .04, m.mint, .004);
  }

  machine(x, z0, y, dry) {
    const m = this.m, a = x - .299, b = x + .299, z1 = z0 + .59;
    this.box3(a, b, y, y + .845, z0, z1, m.matt, .008); this.box3(a + .004, b - .004, y + .715, y + .835, z1, z1 + .005, m.white);
    this.add(new THREE.TorusGeometry(.17, .022, 16, 48), dry ? m.matt : m.grey, x, y + .39, z1 + .008); this.add(new THREE.SphereGeometry(.16, 32, 16, 0, Math.PI * 2, 0, Math.PI / 2).scale(1, .22, 1).rotateX(Math.PI / 2), m.dark, x, y + .39, z1 + .002);
    this.rod([x, y + .775, z1 + .003], [x, y + .775, z1 + .028], .028, m.grey); this.box3(x + .09, x + .22, y + .75, y + .8, z1 + .004, z1 + .007, m.dark);
    if (!dry) this.box3(a + .02, a + .2, y + .735, y + .82, z1 + .004, z1 + .009, m.matt);
  }

  i_mach({r, dry}) {this.machine((r[0] + r[2]) / 2, r[1], .005, dry)}

  i_tall({r, doors, h = 2}) {
    const m = this.m, [x0, z0, x1, z1] = r, y0 = this.top, y1 = h, t = .018, zf = doors ? z1 - .018 : z1;
    this.box3(x0, x0 + t, y0, y1, z0, zf, m.oakV); this.box3(x1 - t, x1, y0, y1, z0, zf, m.oakV); this.box3(x0, x1, y1 - t, y1, z0, zf, m.oak); this.box3(x0 + t, x1 - t, y0, y1 - t, z0 + .001, z0 + .009, m.oakV);
    const n = h > 2.1 ? 4 : 3, Y = [y0]; for (let k = 1; k < n; k++) {const y = y0 + k * (y1 - y0) / n; this.box3(x0 + t, x1 - t, y - t, y, z0 + .009, zf - .004, m.oak); Y.push(y)}
    if (doors) {const c = (x0 + x1) / 2; for (const [a, b, s] of [[x0, c - .0015, -1], [c + .0015, x1, 1]]) {this.box3(a, b, y0 + .003, y1, z1 - .016, z1, m.oakV, .002); this.box3(c + s * .03 - .005, c + s * .03 + .005, y0 + .08, y0 + .26, z1, z1 + .018, m.black, .002)}}
    else {
      const bottle = (x, y, h, mat, w = .08) => {this.box3(x - w / 2, x + w / 2, y, y + h * .8, z0 + .1, z0 + .2, mat, .015); this.rod([x, y + h * .78, z0 + .15], [x, y + h, z0 + .15], .017, m.white)};
      bottle(x0 + .09, Y[0], .28, m.teal, .1); bottle(x0 + .2, Y[0], .25, m.sand); bottle(x0 + .3, Y[0], .28, m.white2, .09); this.box3(x0 + .39, x0 + .57, Y[0], Y[0] + .2, z0 + .05, z0 + .23, m.teal, .006);
      this.box3(x0 + .04, x0 + .3, Y[1], Y[1] + .2, z0 + .02, z0 + .27, m.wicker, .012); this.box3(x0 + .33, x0 + .59, Y[1], Y[1] + .2, z0 + .02, z0 + .27, m.wicker, .012);
      if (x1 - x0 > .75) {this.box3(x0 + .61, x0 + .77, Y[0], Y[0] + .16, z0 + .05, z0 + .25, m.towel2, .02); this.box3(x0 + .62, x0 + .77, Y[1], Y[1] + .14, z0 + .04, z0 + .25, m.towel, .02); this.box3(x0 + .6, x0 + .76, Y[2], Y[2] + .17, z0 + .04, z0 + .25, m.wicker, .012); if (Y[3]) this.box3(x0 + .62, x0 + .77, Y[3], Y[3] + .18, z0 + .04, z0 + .25, m.towel2, .02)}
      for (let k = 0; k < 4; k++) this.box3(x0 + .05, x0 + .32, Y[2] + k * .045, Y[2] + .042 + k * .045, z0 + .03, z0 + .26, k % 2 ? m.towel : m.towel2, .018); bottle(x0 + .42, Y[2], .24, m.white2); bottle(x0 + .52, Y[2], .22, m.teal);
      if (Y[3]) for (const a of [.04, .33]) this.box3(x0 + a, x0 + a + .26, Y[3], Y[3] + .22, z0 + .02, z0 + .27, m.wicker, .012);
    }
  }

  i_rad({r, y}) {
    const m = this.m, w = r[2] - r[0], d = r[3] - r[1], low = r[0] < .05 && r[1] < .3, y0 = y ? y[0] : low ? .85 : .8, y1 = y ? y[1] : low ? 1.85 : 2;
    const hor = w > d, n = Math.round((y1 - y0) / .075), P = hor ? (s, y) => [r[0] + .02 + s * (w - .04), y, D - .06] : (s, y) => [.06, y, r[1] + .02 + s * (d - .04)];
    for (const s of [0, 1]) this.rod(P(s, y0), P(s, y1), .014, m.white);
    for (let k = 0; k <= n; k++) if (k % 5 !== 4) this.rod(P(0, y0 + .03 + k * (y1 - y0 - .06) / n), P(1, y0 + .03 + k * (y1 - y0 - .06) / n), .009, m.white);
    for (const s of [0, 1]) for (const y of [y0 + .12, y1 - .12]) {const a = P(s, y); this.rod(a, hor ? [a[0], y, D] : [0, y, a[2]], .008, m.white)}
    const a = P(.16, 0), b = P(.84, 0), yt = y0 + (y1 - y0) * (y ? .8 : .62); hor ? this.box3(a[0], b[0], yt - .45, yt, D - .088, D - .074, m.towel, .006) : this.box3(.074, .088, yt - .34, yt, a[2], b[2], m.towel2, .006);
  }

  i_pred({r}) {
    this.box3(r[0], r[2], 0, 1.2, r[1], r[3], this.m.tileBox); this.box3(r[0] - .012, r[2], 1.2, 1.22, r[1] - .01, r[3], this.m.oak);
  }

  i_wc({r}) {
    const m = this.m, L = r[2] - r[0], w = r[3] - r[1], z = (r[1] + r[3]) / 2, xb = r[2];
    // obrys misy: rovný pri stene, vpredu oblúk
    const D2 = (l, b) => {const p = [], a = b / 2, s = l - a * 1.15; for (let i = 0; i <= 24; i++) {const t = Math.PI / 2 + i / 24 * Math.PI; p.push([-s + Math.cos(t) * a * 1.15, Math.sin(t) * a])} for (let i = 1; i < 8; i++) p.push([-s + s * i / 8, -a]); p.push([0, -a]); p.push([0, a]); for (let i = 7; i > 0; i--) p.push([-s + s * i / 8, a]); return p};
    this.add(loft([{y: .41, pts: D2(L, w)}, {y: .34, pts: D2(L - .01, w - .01)}, {y: .22, pts: D2(L - .11, w - .07)}, {y: .12, pts: D2(L - .24, w - .12)}], true, true), m.white2, xb, 0, z);
    this.add(loft([{y: .45, pts: D2(L - .05, w - .015)}, {y: .413, pts: D2(L - .05, w)}], true, true), m.white2, xb, 0, z);
    this.box3(xb - .008, xb, .92, 1.08, z - .12, z + .12, m.black, .003); for (const s of [-1, 1]) this.box3(xb - .012, xb, .94, 1.06, z + (s < 0 ? -.1 : .015), z + (s < 0 ? 0 : .1), m.grey, .003);
  }

  i_robot({r}) {
    const m = this.m, x = (r[0] + r[2]) / 2, z1 = r[3], h = .3;
    this.box3(r[0], r[2], .11, h, r[1], z1 - .02, m.black, .02); this.box3(r[0], r[2], 0, .13, r[1], r[1] + .16, m.black, .01);
    for (const [a, b] of [[r[0], r[0] + .014], [r[2] - .014, r[2]]]) this.box3(a, b, 0, .13, r[1], z1 - .05, m.black); this.box3(r[0], r[2], 0, .012, r[1], z1, m.grey, .005);
    this.add(new THREE.CylinderGeometry(.172, .175, .075, 48), m.matt, x, .055, z1 - .1); this.add(new THREE.CylinderGeometry(.05, .05, .004, 32), m.grey, x, .095, z1 - .1 + .06);
  }

  i_basket({r, ikea}) {
    if (ikea) {                                                  // IKEA NATTGIBBA 60 × 36 × 61, vŕbový výplet, veko, dve priehradky
      const m = this.m, [x0, z0, x1, z1] = r;
      for (const x of [x0 + .04, x1 - .04]) for (const z of [z0 + .04, z1 - .04]) this.rod([x, 0, z], [x, .025, z], .014, m.black);
      this.box3(x0 + .006, x1 - .006, .02, .565, z0 + .006, z1 - .006, m.weave, .02); this.box3(x0 + .012, x1 - .012, .565, .573, z0 + .012, z1 - .012, m.towel2);
      this.box3(x0, x1, .573, .61, z0, z1, m.weave, .014);
      return;
    }
    const m = this.m, w = r[2] - r[0], d = r[3] - r[1], h = .55, P = k => rrect(w - k, d - k, .06), x = (r[0] + r[2]) / 2, z = (r[1] + r[3]) / 2;
    this.add(loft([{y: h, pts: P(0)}, {y: 0, pts: P(.05)}], true, true), m.wicker2, x, 0, z);
    this.box3(r[0] + .004, r[2] - .004, h, h + .02, r[1] + .004, r[3] - .004, m.oak, .009);
  }

  // patchwork na podlahe, obklad stien po strop, stropné svietidlá (jeden vypínač), zásuvky a vypínače podľa 2D nákresu
  fixtures() {
    const m = this.m; this.patchPlane(0, W, 0, D, .0015);
    for (const q of [['N', 0, WIN.x0, 0, H], ['N', WIN.x0, WIN.x1, 0, SILL], ['N', WIN.x0, WIN.x1, WIN.h, H], ['N', WIN.x1, W, 0, H], ['S', 0, W, 0, H], ['W', 0, D, 0, H], ['E', 0, DOOR.z0, 0, H], ['E', DOOR.z0, DOOR.z1, DOOR.h, H], ['E', DOOR.z1, D, 0, H]]) this.tilePlane(...q);
    for (const [x, z, r] of [[1.69, 1.62, .15], [2.61, .5, .06]]) {
      this.add(new THREE.CylinderGeometry(r, r, .03, 40), m.matt, x, H - .015, z);
      this.add(new THREE.CircleGeometry(r * .9, 40), m.lamp, x, H - .031, z).rotation.x = Math.PI / 2;
    }
    const n = .071, w = .0405;
    const front = (x, y, k) => {this.box3(x - w - (k - 1) * n / 2, x + w + (k - 1) * n / 2, y - w, y + w, 0, .01, m.matt, .003); for (let i = 0; i < k; i++) this.rod([x + (i - (k - 1) / 2) * n, y, .0095], [x + (i - (k - 1) / 2) * n, y, .0112], .02, m.oakIn)};
    front(.6, .7, 3);                                          // trojrámik: práčka, sušička, stanica vysávača
    this.box3(0, .01, 1.2 - w, 1.2 + w, .808 - w, .95 + w, m.matt, .003);                        // dvojzásuvka a vypínač zrkadla
    this.box3(W - .01, W, 1.35 - w, 1.35 + w, 2.415 - w, 2.486 + w, m.matt, .003);               // hlavný vypínač a tlačidlo žalúzie
    this.box3(2.255 - .04, 2.255 + .04, .26, .34, D - .045, D, m.grey, .006);                    // IP44 zásuvka rebríka vedľa koša
  }
}

// siete spojí podľa materiálu, aby kúpeľňa pridala len pár vykresľovacích volaní
export function merged(src) {
  const by = new Map(); src.updateMatrixWorld(true);
  src.traverse(o => {
    if (!o.isMesh) return;
    let g = o.geometry.index ? o.geometry.toNonIndexed() : o.geometry.clone(); g.applyMatrix4(o.matrixWorld);
    if (!g.attributes.uv) g.setAttribute('uv', new THREE.Float32BufferAttribute(new Float32Array(g.attributes.position.count * 2), 2));
    by.has(o.material) ? by.get(o.material).push(g) : by.set(o.material, [g]); o.geometry.dispose();
  });
  return [...by].map(([mat, gs]) => {const m = new THREE.Mesh(mergeGeometries(gs), mat); m.castShadow = !mat.transparent; m.receiveShadow = true; return m});
}

// okno od parapetu: spodné časti rámu a krídla sa posunú hore, vrch ostane pod nadpražím
function raiseWindow(root) {
  const v = new THREE.Vector3(), list = []; root.updateMatrixWorld(true);
  root.traverse(o => {if (o.isMesh && o.name.startsWith('T_dvere_')) list.push(o)});
  for (const o of list) {
    const g = o.geometry.clone(), p = g.attributes.position, a = new Float32Array(p.count * 3), inv = o.matrixWorld.clone().invert();
    for (let i = 0; i < p.count; i++) {v.fromBufferAttribute(p, i).applyMatrix4(o.matrixWorld); if (v.y < 1.1) v.y += SILL; v.applyMatrix4(inv).toArray(a, i * 3)}
    g.setAttribute('position', new THREE.BufferAttribute(a, 3)); g.computeBoundingBox(); g.computeBoundingSphere(); o.geometry = g;
  }
}

export function buildBathroom(root, { solids, groups }) {
  const drop = a => {for (let i = a.length - 1; i >= 0; i--) if (old.has(a[i])) a.splice(i, 1)};
  const old = new Set(groups.Interier_kupelna.filter(o => !o.name.startsWith('Kupelna_dlazba')));
  drop(groups.Interier_kupelna); drop(solids); for (const o of old) o.removeFromParent();

  const mat = {}; root.traverse(o => {if (o.isMesh) for (const m of [].concat(o.material)) mat[m.name] ||= m});
  const B = new Bath(), make = fn => {const g = B.cur = new THREE.Group(); fn(); return merged(g)};
  const holder = new THREE.Group(); holder.name = 'Kupelna_L_v2'; holder.position.fromArray(ORIGIN); root.add(holder);
  const put = (list, layer, name) => {for (const m of list) {m.name = name; holder.add(m); if (layer) groups[layer].push(m); if (!m.material.transparent) solids.push(m)}};

  put(make(() => {const sh = ITEMS.find(i => i.t === 'shower'); for (const it of ITEMS) if (it.t !== 'wall') B['i_' + it.t](it, sh); B.fixtures()}), 'Interier_kupelna', 'Kupelna_vybavenie');
  put(make(() => B.i_wall(ITEMS.find(i => i.t === 'wall'))), 'Interier_priecky', 'Kupelna_priecka_sprcha');

  // domurovka pod oknom: patrí k domu, preto nie je vo vypínateľnej vrstve
  raiseWindow(root);
  const inner = mat['Omietka interier biela'] || B.m.wall, outer = mat['Omietka biela'] || B.m.wall;
  put(make(() => {
    const {x0, x1} = WIN, u = SILL - .035;
    B.box3(x0, x1, -.003, u, -.3, 0, inner); 
    B.box3(x0, x1, -.003, .297, -.5, -.3, mat['Sokel antracit'] || outer); B.box3(x0, x1, .297, u, -.5, -.3, mat['Drevo oblozenie smrekovec'] || outer);   // sokel a obklad ako vedľa okna
    B.box3(x0, x1, u, SILL, -.23, .001, B.m.oak);              // doska pokračuje do ostenia ako parapet
    B.box3(x0, x1, u, SILL, -.33, -.23, B.m.black);            // podkladový profil pod rámom
    B.box3(x0 - .01, x1 + .01, u, u + .012, -.535, -.33, mat['Antracit RAL7016'] || B.m.black);   // vonkajší parapet
  }), null, 'Kupelna_parapet');

  // zárubňa a krídlo dverí 80, otvárané dovnútra, pánty bližšie k oknu
  put(make(() => {
    const m = B.m, {z0, z1, h} = DOOR;
    for (const [a, b] of [[z0, z0 + .035], [z1 - .035, z1]]) B.box3(W - .008, W + .126, 0, h, a, b, m.frame);
    B.box3(W - .008, W + .126, h - .035, h, z0, z1, m.frame);
  }), 'Interier_priecky', 'Kupelna_zarubna');
  put(make(() => {
    const m = B.m, a = DOOR.z0 + .037, b = DOOR.z1 - .037;
    B.box3(W, W + .04, .005, DOOR.h - .038, a, b, m.frame, .004);
    for (const s of [-1, 1]) {const x = s < 0 ? W - .045 : W + .085; B.rod([s < 0 ? W : W + .04, 1.02, b - .07], [x, 1.02, b - .07], .009, m.black); B.rod([x, 1.02, b - .065], [x, 1.02, b - .19], .009, m.black)}
  }), 'Interier_priecky', 'Kupelna_dvere');
}
