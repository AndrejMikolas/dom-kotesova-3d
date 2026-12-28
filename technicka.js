// Technická miestnosť 1.02 – rozloženie schválené 23. 12. 2026 (webový model).
// Zdroj polôh: 2D pôdorys domu (podorys-2d/layers/vybavenie-tm.json, elektro.json). Miestne osi = súradnice 2D pôdorysu v metroch:
// x = doprava, z = nadol na výkrese (od chodby k ulici), y = výška nad čistou podlahou. Posun do modelu: [0,2; 0; -11,2].
// Rozmery zariadení sú typické, konkrétne výrobky ešte nie sú vybrané.
import * as THREE from 'three';
import { RoundedBoxGeometry } from 'three/addons/geometries/RoundedBoxGeometry.js';
import { canvasTex, rrect, loft, merged } from './kupelna.js';

const X0 = 7.99, X1 = 10.64, Z0 = 8.44, Z1 = 10.7, H = 2.568;    // svetlý rozmer po líc predsteny, strop SDK
const XP = 10.725;                                             // líc priečky za predstenou
const WIN = {a0: 8.49, a1: 9.09, y0: 1.55, y1: 2.3}, OUT = {a0: 9.39, a1: 10.49, y0: 0, y1: 2.3}, IN = {a0: 9.58, a1: 10.49, y0: 0, y1: 2.05};
const FR = 10.928;                                             // vnútorná hrana rámov okna a dverí v ostení

// Obklad 120 × 60 cm na ležato, škára na škáru, a dlažba 60 × 60 cm. Zvislé škáry stien k chodbe a von nadväzujú na škáry podlahy.
const TW = 1.2, TH = .6, TF = .6, JX = X1, JZ = 8.45;           // JX, JZ = začiatok celých dlaždíc: pri predstene a pri stene k chodbe

function rnd(s) {return () => (s = s * 16807 % 2147483647) / 2147483647}
// betónový vzhľad: nx × ny dlaždíc na jedno opakovanie, každá s iným odtieňom a kresbou
const stoneTex = (nx, ny, tw, th, base, joint, seed) => canvasTex(2048, Math.round(2048 * ny * th / (nx * tw)), (g, w, h) => {
  const r = rnd(seed), cw = w / nx, ch = h / ny, j = 2048 / (nx * tw) * .003;                         // škára 3 mm
  g.fillStyle = joint; g.fillRect(0, 0, w, h);
  for (let b = 0; b < ny; b++) for (let a = 0; a < nx; a++) {
    const x = a * cw + j / 2, y = b * ch + j / 2, ww = cw - j, hh = ch - j, k = r() * 10 - 5;
    g.save(); g.beginPath(); g.rect(x, y, ww, hh); g.clip();
    g.fillStyle = `rgb(${base.map(v => v + k).join()})`; g.fillRect(x, y, ww, hh);
    for (let i = 0; i < 70; i++) {
      const cx = x + r() * ww, cy = y + r() * hh, R = (.05 + r() * .28) * Math.max(ww, hh), q = g.createRadialGradient(cx, cy, 0, cx, cy, R), c = r() < .5 ? '255,255,255' : '40,44,48';
      q.addColorStop(0, `rgba(${c},${.012 + r() * .028})`); q.addColorStop(1, `rgba(${c},0)`); g.fillStyle = q; g.fillRect(x, y, ww, hh);
    }
    for (let i = 0; i < 260; i++) {g.fillStyle = `rgba(${r() < .5 ? '255,255,255' : '30,34,38'},${.03 + r() * .06})`; g.fillRect(x + r() * ww, y + r() * hh, 1 + r() * 2, 1 + r() * 2)}
    g.restore();
  }
});

class Tech {
  constructor() {
    const S = o => new THREE.MeshStandardMaterial(o);
    const wall = stoneTex(2, 4, TW, TH, [164, 165, 164], '#7d7f7f', 17), floor = stoneTex(4, 4, TF, TF, [126, 128, 128], '#5f6161', 29);
    wall.repeat.set(1 / (2 * TW), 1 / (4 * TH)); floor.repeat.set(1 / (4 * TF), 1 / (4 * TF));
    this.m = {
      wall: S({map: wall, roughness: .42, emissive: '#ffffff', emissiveMap: wall, emissiveIntensity: .1}), floor: S({map: floor, roughness: .55, emissive: '#ffffff', emissiveMap: floor, emissiveIntensity: .08}),
      white: S({color: '#f8f8f6', roughness: .2}), white2: S({color: '#f8f8f6', roughness: .2, side: THREE.DoubleSide}), matt: S({color: '#f1f1ee', roughness: .5}), frame: S({color: '#f5f5f3', roughness: .4}),
      light: S({color: '#d9dcdd', roughness: .45, metalness: .1}), black: S({color: '#1d1e20', roughness: .4, metalness: .3}), dark: S({color: '#101316', roughness: .12}), grey: S({color: '#8d9296', roughness: .4, metalness: .4}),
      steel: S({color: '#c9cdd0', roughness: .28, metalness: .75, envMapIntensity: 1.8}), steel2: S({color: '#b6babd', roughness: .32, metalness: .7, envMapIntensity: 1.6, side: THREE.DoubleSide}), brass: S({color: '#b99a55', roughness: .35, metalness: .7}),
      blue: S({color: '#2f62a3', roughness: .4}), red: S({color: '#b23a30', roughness: .45}), clear: S({color: '#5b8fc4', roughness: .1, transparent: true, opacity: .55, depthWrite: false}), smoke: S({color: '#22262a', roughness: .08, transparent: true, opacity: .72, depthWrite: false}),
      pvc: S({color: '#9aa0a3', roughness: .6}), insul: S({color: '#4b5054', roughness: .9}), lamp: S({color: '#fffaf0', emissive: '#fff0dc', emissiveIntensity: 1.2}), led: S({color: '#7fd6a0', emissive: '#4fd08a', emissiveIntensity: .9}),
    };
  }

  add(geo, mat, x = 0, y = 0, z = 0) {const o = new THREE.Mesh(geo, mat); o.position.set(x, y, z); this.cur.add(o); return o}

  box(x0, x1, y0, y1, z0, z1, mat, r = 0) {
    const w = x1 - x0, h = y1 - y0, d = z1 - z0;
    return this.add(r ? new RoundedBoxGeometry(w, h, d, 3, Math.min(r, w / 2.01, h / 2.01, d / 2.01)) : new THREE.BoxGeometry(w, h, d), mat, (x0 + x1) / 2, (y0 + y1) / 2, (z0 + z1) / 2);
  }

  // kváder s obkladom: škáry sú naviazané na miestnosť
  tiled(x0, x1, y0, y1, z0, z1) {
    const o = this.box(x0, x1, y0, y1, z0, z1, this.m.wall), p = o.geometry.attributes.position, n = o.geometry.attributes.normal, u = o.geometry.attributes.uv, c = o.position;
    for (let i = 0; i < p.count; i++) {const x = p.getX(i) + c.x - JX, y = p.getY(i) + c.y, z = p.getZ(i) + c.z - JZ; Math.abs(n.getX(i)) > .7 ? u.setXY(i, z, y) : Math.abs(n.getY(i)) > .7 ? u.setXY(i, x, z) : u.setXY(i, x, y)}
    return o;
  }

  floor(x0, x1, z0, z1) {
    const g = new THREE.PlaneGeometry(x1 - x0, z1 - z0), p = g.attributes.position, u = g.attributes.uv, cx = (x0 + x1) / 2, cz = (z0 + z1) / 2;
    for (let i = 0; i < p.count; i++) u.setXY(i, p.getX(i) + cx - JX, p.getY(i) - cz + JZ);
    this.add(g, this.m.floor, cx, .004, cz).rotation.x = -Math.PI / 2;
  }

  rod(a, b, r, mat, n = 16) {
    const A = new THREE.Vector3(...a), d = new THREE.Vector3(...b).sub(A), o = this.add(new THREE.CylinderGeometry(r, r, d.length(), n), mat);
    o.position.copy(A).addScaledVector(d, .5); o.quaternion.setFromUnitVectors(new THREE.Vector3(0, 1, 0), d.normalize()); return o;
  }
  pipe(pts, r, mat) {for (let i = 1; i < pts.length; i++) {this.rod(pts[i - 1], pts[i], r, mat); if (i > 1) this.add(new THREE.SphereGeometry(r, 14, 10), mat, ...pts[i - 1])}}

  /* ---------- povrchy ---------- */
  surfaces() {
    const e = .006, t = [[X0, X1, Z0, Z1]];
    for (const q of t) this.floor(...q); this.floor(OUT.a0, OUT.a1, Z1, FR); this.floor(IN.a0, IN.a1, 8.19, Z0);
    this.tiled(X0, X0 + e, 0, H, Z0, Z1);                                                             // stena k zádveriu
    const row = (z0, z1, holes) => {let x = X0; for (const h of holes) {this.tiled(x, h.a0, 0, H, z0, z1); if (h.y0) this.tiled(h.a0, h.a1, 0, h.y0, z0, z1); this.tiled(h.a0, h.a1, h.y1, H, z0, z1); x = h.a1} this.tiled(x, X1, 0, H, z0, z1)};
    row(Z0, Z0 + .01 + e, [IN]); row(Z1 - e, Z1, [WIN, OUT]);
    for (const h of [WIN, OUT]) {                                                                     // ostenia okna a dverí
      this.tiled(h.a0, h.a0 + e, h.y0, h.y1, Z1 - e, FR); this.tiled(h.a1 - e, h.a1, h.y0, h.y1, Z1 - e, FR); this.tiled(h.a0, h.a1, h.y1 - e, h.y1, Z1 - e, FR); if (h.y0) this.tiled(h.a0, h.a1, h.y0, h.y0 + e, Z1 - e, FR);
    }
  }
  prewall() {this.tiled(X1, XP, 0, H, Z0, Z1)}                                                         // inštalačná predstena 90 mm

  /* ---------- zariadenia ---------- */
  wc() {
    const m = this.m, z = 8.87, xb = 8.19; this.tiled(X0, xb, 0, 1.12, 8.57, 9.17);
    const D = (l, b) => {const p = [], a = b / 2, s = l - a * 1.15; for (let i = 0; i <= 24; i++) {const t = i / 24 * Math.PI - Math.PI / 2; p.push([s + Math.cos(t) * a * 1.15, Math.sin(t) * a])} for (let i = 7; i >= 0; i--) p.push([s * i / 8, a]); for (let i = 0; i < 8; i++) p.push([s * i / 8, -a]); return p};
    this.add(loft([{y: .41, pts: D(.54, .36)}, {y: .34, pts: D(.53, .35)}, {y: .22, pts: D(.43, .29)}, {y: .12, pts: D(.3, .24)}], true, true), m.white2, xb, 0, z);
    this.add(loft([{y: .45, pts: D(.49, .345)}, {y: .413, pts: D(.49, .36)}], true, true), m.white2, xb, 0, z);
    this.box(xb, xb + .01, .92, 1.08, z - .12, z + .12, m.white, .003); for (const [a, b] of [[-.1, .01], [.025, .1]]) this.box(xb + .01, xb + .014, .94, 1.06, z + a, z + b, m.light, .002);
    // odvetranie vývodu TM3: rúra v obkladanom kryte s mriežkou pri privzdušňovacom ventile
    this.tiled(8.275, 8.425, 0, 1.6, Z0, 8.625); this.box(8.3, 8.4, 1.38, 1.52, 8.625, 8.629, m.white); for (let i = 0; i < 6; i++) this.box(8.307, 8.393, 1.395 + i * .02, 1.402 + i * .02, 8.629, 8.631, m.grey);
  }

  sink() {
    const m = this.m, [x0, x1, z0, z1] = [8.9, 9.5, 8.456, 8.95], x = (x0 + x1) / 2, z = (z0 + z1) / 2 + .02, R = (w, d, r) => rrect(w, d, r);
    this.box(x0, x1, .86, 1.02, z0, z0 + .012, m.steel);                                               // zadný lem
    this.add(loft([{y: .9, pts: R(.6, .494, .02)}, {y: .9, pts: R(.5, .37, .05)}, {y: .72, pts: R(.47, .34, .06)}, {y: .7, pts: R(.4, .28, .06)}], false, true), m.steel2, x, 0, (z0 + z1) / 2);
    this.add(loft([{y: .69, pts: R(.51, .38, .05)}, {y: .87, pts: R(.51, .38, .05)}], true, false), m.steel2, x, 0, (z0 + z1) / 2);
    for (const [a, b, c, d] of [[x0, x1, z1 - .012, z1], [x0, x0 + .012, z0, z1], [x1 - .012, x1, z0, z1]]) this.box(a, b, .85, .9, c, d, m.steel);
    this.add(new THREE.CylinderGeometry(.04, .04, .004, 24), m.grey, x, .703, (z0 + z1) / 2);
    for (const a of [x0 + .02, x1 - .02]) {this.box(a - .012, a + .012, .6, .85, z0, z0 + .02, m.steel); this.rod([a, .62, z0 + .01], [a, .85, z1 - .06], .009, m.steel)}
    // nástenná batéria, sifón a odpad po stene k vývodu TM3
    for (const s of [-.075, .075]) this.rod([x + s, 1.12, z0], [x + s, 1.12, z0 + .06], .02, m.steel); this.rod([x - .1, 1.12, z0 + .06], [x + .1, 1.12, z0 + .06], .022, m.steel); this.pipe([[x, 1.12, z0 + .06], [x, 1.2, z0 + .08], [x, 1.2, z0 + .24], [x, 1.16, z0 + .25]], .011, m.steel); this.rod([x, 1.14, z0 + .06], [x, 1.15, z0 + .15], .008, m.steel);
    this.pipe([[x, .7, z], [x, .56, z], [x, .53, z - .06], [x, .53, z0 + .035], [8.43, .5, z0 + .035]], .024, m.white);
    // rozdeľovač studenej a teplej vody pod umývadlom
    for (const [y, n, c] of [[.37, 5, m.red], [.17, 8, m.blue]]) {
      this.rod([8.915, y, z0 + .05], [9.485, y, z0 + .05], .017, m.brass);
      for (let i = 0; i < n; i++) {const a = 8.96 + i * .48 / (n - 1); this.rod([a, y, z0 + .05], [a, y - .05, z0 + .05], .009, m.brass); this.rod([a, y, z0 + .065], [a, y, z0 + .085], .014, c); this.rod([a, y - .05, z0 + .05 - (y > .3 ? .02 : 0)], [a, 0, z0 + .05 - (y > .3 ? .02 : 0)], .0085, m.white)}
    }
  }

  heatPump() {
    const m = this.m, [x0, x1, z0, z1] = [7.998, 8.59, 9.5, 10.1]; this.box(x0, x1 - .02, .03, 1.8, z0, z1, m.matt, .012); this.box(x0 + .03, x1 - .05, 0, .03, z0 + .03, z1 - .03, m.black);
    this.box(x1 - .021, x1, .05, 1.22, z0 + .002, z1 - .002, m.white, .008); this.box(x1 - .021, x1, 1.225, 1.795, z0 + .002, z1 - .002, m.white, .008);
    this.box(x1 - .002, x1 + .003, 1.4, 1.54, 9.7, 9.9, m.dark, .002); this.box(x1 + .003, x1 + .004, 1.43, 1.436, 9.73, 9.79, m.led);
  }

  // úpravňa: filtračná nádoba s riadiacou hlavou a soľná nádoba
  softener() {
    const m = this.m, z = 10.5; this.rod([8.69, .04, z], [8.69, 1.05, z], .125, m.light, 40); this.add(new THREE.SphereGeometry(.125, 32, 12, 0, Math.PI * 2, 0, Math.PI / 2).scale(1, .6, 1), m.light, 8.69, 1.05, z); this.rod([8.69, 0, z], [8.69, .05, z], .135, m.black, 40);
    this.box(8.6, 8.78, 1.12, 1.3, 10.39, 10.6, m.black, .02); this.box(8.63, 8.75, 1.19, 1.26, 10.386, 10.39, m.led);
    this.box(8.85, 9.23, 0, .82, 10.32, 10.68, m.light, .04); this.box(8.845, 9.235, .82, .87, 10.315, 10.685, m.black, .015); this.pipe([[8.78, 1.17, 10.5], [8.82, 1.17, 10.5], [8.82, .7, 10.5], [8.86, .7, 10.5]], .006, m.black);
  }

  water() {
    const m = this.m, x = 8.19, z = 10.38, e = (a, b) => new THREE.SphereGeometry(.18, 40, 12, 0, Math.PI * 2, a, b).scale(1, .5, 1);
    this.rod([x, 1.54, z], [x, 1.91, z], .18, m.blue, 40); this.add(e(0, Math.PI / 2), m.blue, x, 1.91, z); this.add(e(Math.PI / 2, Math.PI / 2), m.blue, x, 1.54, z); this.rod([x, 1.7, z], [x, 1.706, z], .182, m.dark, 40);
    for (const y of [1.6, 1.86]) this.box(X0, 8.03, y - .02, y + .02, z - .12, z + .12, m.steel);
    // filter a UV lampa na obvodovej stene, prívod z chráničky CH1
    for (const a of [8.1, 8.25]) {this.rod([a, 1.02, 10.62], [a, 1.28, 10.62], .055, m.clear, 32); this.rod([a, 1.05, 10.62], [a, 1.26, 10.62], .03, m.white); this.rod([a, 1.28, 10.62], [a, 1.36, 10.62], .062, m.blue, 32)}
    this.rod([8.06, 1.32, 10.62], [8.36, 1.32, 10.62], .016, m.brass); this.rod([8.05, .88, 10.63], [8.43, .88, 10.63], .036, m.steel, 28); for (const a of [8.05, 8.43]) this.rod([a - .012, .88, 10.63], [a + .012, .88, 10.63], .041, m.black, 28);
    this.pipe([[8.36, 0, 10.65], [8.36, 1.32, 10.65]], .016, m.blue); this.pipe([[8.19, 1.45, z], [8.19, 1.4, z], [8.19, 1.4, 10.62], [8.19, 1.32, 10.62]], .012, m.steel); this.pipe([[8.43, .88, 10.63], [8.5, .88, 10.63], [8.5, 1.17, 10.63], [8.62, 1.17, 10.58]], .014, m.steel);
    this.box(X0, 8.05, .65, .76, 10.4, 10.48, m.black, .006); this.box(8.05, 8.054, .69, .73, 10.415, 10.465, m.led);                   // tlakový spínač
    this.add(new THREE.CylinderGeometry(.045, .02, .07, 24, 1, true), m.white2, 8.64, .4, 10.22); this.pipe([[8.64, .37, 10.22], [8.64, 0, 10.22]], .02, m.white);     // lievik L1
  }

  ventilation() {
    const m = this.m; this.box(7.998, 8.71, 1.75, 2.55, 8.456, 8.95, m.white, .012); this.box(8.03, 8.68, 1.78, 2.2, 8.95, 8.956, m.matt, .002); this.box(8.3, 8.42, 2.3, 2.35, 8.95, 8.954, m.dark, .001);
    for (const [x, z] of [[8.1, 8.85], [8.54, 8.85], [8.32, 8.84], [8.32, 8.6]]) this.rod([x, 2.55, z], [x, H, z], .08, m.insul, 28);
    this.pipe([[8.5, 1.75, 8.49], [8.5, .53, 8.49]], .013, m.white);                                    // kondenzát do odpadu umývadla
    this.rod([9.2, H - .02, 8.95], [9.2, H, 8.95], .085, m.white, 40); this.rod([9.2, H - .03, 8.95], [9.2, H - .02, 8.95], .055, m.matt, 40);         // odvodná výustka O5
  }

  electrics() {
    const m = this.m;
    for (const [z0, z1, y0] of [[8.5, 9.1, 1.1], [9.15, 9.75, 1.6]]) {                                  // RH a RS, povrchové skrine na predstene
      this.box(10.492, 10.64, y0, 2.1, z0, z1, m.matt, .004); this.box(10.488, 10.493, y0 + .025, 2.075, z0 + .025, z1 - .025, m.white, .002); this.box(10.482, 10.488, 1.8, 1.88, z1 - .07, z1 - .05, m.black, .002);
    }
    this.box(9.84, 10.44, 2.1, 2.5, 8.456, 8.88, m.black, .004); this.box(9.86, 10.42, 2.12, 2.48, 8.888, 8.9, m.smoke); for (const [y, c] of [[2.16, m.grey], [2.25, m.light], [2.34, m.grey]]) this.box(9.89, 10.39, y, y + .044, 8.86, 8.884, c);
    for (let i = 0; i < 12; i++) this.box(9.92 + i * .035, 9.93 + i * .035, 2.27, 2.274, 8.884, 8.886, m.led);
    // prístroje: k = počet rámikov, wall L ľavá / P predstena / H k chodbe / D obvodová
    const plate = (wall, a, y, k, dark) => {const w = .0405 + (k - 1) * .0355, t = .01, b = (p, q, y0, y1, d0, d1, c) => wall === 'L' ? this.box(X0 + .006 + d0, X0 + .006 + d1, y0, y1, p, q, c, .002) : wall === 'P' ? this.box(X1 - d1, X1 - d0, y0, y1, p, q, c, .002) : wall === 'H' ? this.box(p, q, y0, y1, 8.456 + d0, 8.456 + d1, c, .002) : this.box(p, q, y0, y1, Z1 - .006 - d1, Z1 - .006 - d0, c, .002);
      b(a - w, a + w, y - .0405, y + .0405, 0, t, m.white); for (let i = 0; i < k; i++) {const c = a + (i - (k - 1) / 2) * .071; b(c - .021, c + .021, y - .021, y + .021, t, t + .002, dark ? m.light : m.matt)}};
    plate('L', 9.371, 1.2, 3, 1); plate('L', 9.135, 2.3, 2, 1); plate('L', 10.5, .8, 1, 1); plate('L', 9.9, 1.95, 1, 1); plate('P', 9.5025, .3, 2, 1); plate('H', 9.53, 1.2, 1); plate('D', 9.3, 1.2, 1);
    this.box(8.93, 9.23, 1.4, 1.5, 10.664, 10.694, m.light, .004); this.box(9.24, 9.36, 2.39, 2.51, 8.456, 8.46, m.white, .003);                 // EP svorkovnica, krabica RK2
    this.rod([9.39, H - .035, 9.59], [9.39, H, 9.59], .17, m.matt, 40); this.rod([9.39, H - .037, 9.59], [9.39, H - .034, 9.59], .155, m.lamp, 40);
  }

  drain() {const m = this.m, x = 9.1, z = 9.615; this.box(x - .075, x + .075, .003, .006, z - .075, z + .075, m.steel); for (let i = -3; i <= 3; i++) this.box(x - .055, x + .055, .006, .0065, z + i * .016 - .003, z + i * .016 + .003, m.black)}

  doorFrame() {
    const m = this.m, {a0, a1, y1} = IN, z0 = 8.18, z1 = 8.465; for (const [a, b] of [[a0, a0 + .045], [a1 - .045, a1]]) this.box(a, b, 0, y1, z0, z1, m.frame);
    this.box(a0, a1, y1 - .035, y1, z0, z1, m.frame);
  }
  doorLeaf() {
    const m = this.m, a = IN.a0 + .048, b = IN.a1 - .048, z = 8.184; this.box(a, b, .006, IN.y1 - .038, z, z + .04, m.frame, .004);
    for (const s of [-1, 1]) {const q = s < 0 ? z - .045 : z + .085; this.rod([b - .07, 1.02, z + .02 + s * .02], [b - .07, 1.02, q], .009, m.black); this.rod([b - .065, 1.02, q], [b - .19, 1.02, q], .009, m.black)}
  }
}

// vonkajšie dvere: podľa PD aj 2D pôdorysu sú pánty bližšie k izbe 1.03, madlo preto patrí na opačný okraj krídla
function mirrorHandle(root) {
  root.updateMatrixWorld(true);
  root.traverse(o => {
    if (!o.isMesh || !o.name.startsWith('S_technicka_madlo')) return;
    const c = new THREE.Box3().setFromObject(o).getCenter(new THREE.Vector3()), p = o.getWorldPosition(new THREE.Vector3()); p.x += 2 * 10.14 - 2 * c.x; o.parent.worldToLocal(p); o.position.copy(p);
  });
}

export function buildTechRoom(root, { solids, groups }) {
  const T = new Tech(), make = (...fns) => {const g = T.cur = new THREE.Group(); for (const f of fns) T[f](); return merged(g)};
  const holder = new THREE.Group(); holder.name = 'Technicka_miestnost'; holder.position.set(.2, 0, -11.2); root.add(holder);
  const put = (list, layer, name) => {for (const o of list) {o.name = name; holder.add(o); groups[layer].push(o); if (!o.material.transparent) solids.push(o)}};
  put(make('surfaces', 'prewall', 'drain'), 'Technicka', 'TM_povrchy');
  put(make('wc', 'sink', 'heatPump', 'softener', 'water', 'ventilation', 'electrics'), 'Technicka', 'TM_vybavenie');
  put(make('doorFrame'), 'Interier_priecky', 'TM_zarubna');
  put(make('doorLeaf'), 'Interier_priecky', 'TM_dvere_chodba');
  mirrorHandle(root);
}
