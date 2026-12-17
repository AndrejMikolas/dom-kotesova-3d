// Kuchyňa IKEA METOD + dvierka BODBYN (spodné, krémovo biele) a dubové horné/vysoké dvierka.
// Podľa pohľadov z IKEA plánovača (dec 2026). Rozmery v metroch, súradnice webového modelu.
// Miestnosť 1.10: západná stena x = 0.50, priečka k špajzi x = 4.51, uličná stena z = -0.50, sever z = -3.01.
// Vstup do špajze posunutý o 37 cm (otvor z -2.47 .. -1.77) a vedie cez vysokú skrinku vedľa chladničky.
import * as THREE from 'three';
import { mergeGeometries } from 'three/addons/utils/BufferGeometryUtils.js';

const X0 = 0.50, X1 = 4.51, ZS = -0.50, ZN = -3.01;
// behy linky: s = poloha zľava v pohľade z IKEA, d = hĺbka od steny
const RUNS = {
  A: { p: (s, d) => [X1 - s, ZS - d], top: 'x' },   // pod oknom pri ulici (drez, rúra)
  B: { p: (s, d) => [X0 + d, ZS - s], top: 'z' },   // západná stena s oknom
  C: { p: (s, d) => [X1 - d, ZN + s], top: 'z' },   // pri špajzi (chladnička, vstup do špajze)
};
const Y_PL = 0.08, Y_BT = 0.88, Y_WT = 0.92, Y_UP0 = 1.48, Y_UP1 = 2.48;
const DB = 0.58, DF = 0.60, DW = 0.635, DU = 0.36, DUF = 0.38;   // hĺbky: korpus, predná plocha, doska, horné
const G = 0.0015;                                                // polovica škáry medzi dvierkami

// ---------- textúry
export function canvasTex(w, h, draw){
  const c = document.createElement('canvas'); c.width = w; c.height = h; draw(c.getContext('2d'), w, h);
  const t = new THREE.CanvasTexture(c); t.colorSpace = THREE.SRGBColorSpace;
  t.wrapS = t.wrapT = THREE.RepeatWrapping; t.anisotropy = 8; return t;
}
export function rnd(seed){ let s = seed; return () => (s = (s * 16807) % 2147483647) / 2147483647; }
export function grain(g, x0, w, h, r, base, n){
  for (let i = 0; i < n; i++) {
    const x = x0 + r() * w, a = 0.04 + r() * 0.10, dark = r() < 0.6;
    g.strokeStyle = dark ? `rgba(90,55,25,${a})` : `rgba(255,235,200,${a})`; g.lineWidth = 0.5 + r() * 1.6;
    g.beginPath(); const amp = r() * 3, f = 1 + r() * 3, ph = r() * 6;
    for (let y = 0; y <= h; y += 16) { const xx = x + Math.sin(y / h * Math.PI * 2 * f + ph) * amp; y ? g.lineTo(xx, y) : g.moveTo(xx, y); }
    g.stroke();
  }
}
export const oakTex = canvasTex(512, 512, (g, w, h) => {      // 1 m × 1 m, svetlý dub (horné a vysoké dvierka)
  const r = rnd(7); g.fillStyle = '#e2b888'; g.fillRect(0, 0, w, h);
  for (let i = 0; i < 14; i++) { g.fillStyle = `rgba(${r() < 0.5 ? '150,95,45' : '245,205,150'},${0.06 + r() * 0.08})`; g.fillRect(r() * w, 0, 8 + r() * 40, h); }
  grain(g, 0, w, h, r, 0, 420);
});
const staveTex = canvasTex(1024, 1024, (g, w, h) => {  // 1 m × 1 m, dubová lamelová doska, lamely 41 mm
  const r = rnd(3), sw = w / 24.4;
  for (let i = 0; i < 25; i++) {
    let y = -r() * 600;
    while (y < h) {
      const len = 250 + r() * 650, k = (r() - 0.5) * 34;
      g.fillStyle = `rgb(${196 + k},${142 + k * 0.8},${84 + k * 0.6})`; g.fillRect(i * sw, y, sw, len);
      g.fillStyle = 'rgba(70,40,15,0.35)'; g.fillRect(i * sw, y, sw, 1.5);
      y += len;
    }
    g.fillStyle = 'rgba(70,40,15,0.25)'; g.fillRect(i * sw, 0, 1, h);
    grain(g, i * sw, sw, h, r, 0, 14);
  }
});
const hobTex = canvasTex(256, 256, (g, w, h) => {
  g.fillStyle = '#f1f1f0'; g.fillRect(0, 0, w, h);
  g.strokeStyle = '#b9b9b9'; g.lineWidth = 3;
  for (const [x, y, rr] of [[70, 75, 46], [70, 180, 38], [185, 75, 38], [185, 180, 46]]) { g.beginPath(); g.arc(x, y, rr, 0, Math.PI * 2); g.stroke(); }
  g.fillStyle = '#d33'; g.fillRect(110, 238, 36, 6);
});

const M = {
  bodbyn: new THREE.MeshStandardMaterial({ name: 'K_bodbyn', color: '#ebe6d8', roughness: 0.55 }),
  korpus: new THREE.MeshStandardMaterial({ name: 'K_korpus', color: '#f3f2ee', roughness: 0.6 }),
  dub: new THREE.MeshStandardMaterial({ name: 'K_dub', map: oakTex, roughness: 0.55 }),
  doska: new THREE.MeshStandardMaterial({ name: 'K_doska', map: staveTex, roughness: 0.42 }),
  cierna: new THREE.MeshStandardMaterial({ name: 'K_uchytka', color: '#161616', roughness: 0.35, metalness: 0.6 }),
  sklo: new THREE.MeshStandardMaterial({ name: 'K_sklo', color: '#e4ecee', roughness: 0.05, transparent: true, opacity: 0.28, depthWrite: false, side: THREE.DoubleSide }),
  ruraSklo: new THREE.MeshStandardMaterial({ name: 'K_rura_sklo', color: '#121212', roughness: 0.12, metalness: 0.3 }),
  spotrebic: new THREE.MeshStandardMaterial({ name: 'K_spotrebic', color: '#f7f7f6', roughness: 0.3 }),
  keramika: new THREE.MeshStandardMaterial({ name: 'K_keramika', color: '#f8f8f6', roughness: 0.22 }),
  mriezka: new THREE.MeshStandardMaterial({ name: 'K_mriezka', color: '#6b6b6b', roughness: 0.5, metalness: 0.4 }),
  digestor: new THREE.MeshStandardMaterial({ name: 'K_digestor', color: '#d9d9d7', roughness: 0.35, metalness: 0.4 }),
  varna: new THREE.MeshStandardMaterial({ name: 'K_varna', map: hobTex, roughness: 0.15 }),
};

// ---------- geometria: kvádre v metroch s UV v metroch (textúra 1 m)
export function boxGeo(x0, x1, y0, y1, z0, z1, top){
  const P = [], N = [], U = [];
  const quad = (a, b, c, d, n, uv) => { for (const v of [a, b, c, a, c, d]) { P.push(...v); N.push(...n); U.push(...uv(v)); } };
  const xs = [x0, x1], ys = [y0, y1], zs = [z0, z1];
  const v = (i, j, k) => [xs[i], ys[j], zs[k]];
  const uvX = p => [p[2], p[1]], uvZ = p => [p[0], p[1]], uvY = top === 'x' ? p => [p[2], p[0]] : p => [p[0], p[2]];
  quad(v(1,0,1), v(1,0,0), v(1,1,0), v(1,1,1), [1,0,0], uvX);
  quad(v(0,0,0), v(0,0,1), v(0,1,1), v(0,1,0), [-1,0,0], uvX);
  quad(v(0,1,1), v(1,1,1), v(1,1,0), v(0,1,0), [0,1,0], uvY);
  quad(v(0,0,0), v(1,0,0), v(1,0,1), v(0,0,1), [0,-1,0], uvY);
  quad(v(0,0,1), v(1,0,1), v(1,1,1), v(0,1,1), [0,0,1], uvZ);
  quad(v(1,0,0), v(0,0,0), v(0,1,0), v(1,1,0), [0,0,-1], uvZ);
  const g = new THREE.BufferGeometry();
  g.setAttribute('position', new THREE.Float32BufferAttribute(P, 3));
  g.setAttribute('normal', new THREE.Float32BufferAttribute(N, 3));
  g.setAttribute('uv', new THREE.Float32BufferAttribute(U, 2));
  return g;
}

export function buildKitchen(root, { solids, groups }){
  const buckets = new Map();                 // "meno|materiál" -> geometrie
  const add = (geo, mat, name = 'K_kuchyna') => {
    const k = name + '|' + mat; if (!buckets.has(k)) buckets.set(k, []); buckets.get(k).push(geo);
  };
  // kváder v súradniciach behu
  const box = (run, s0, s1, d0, d1, y0, y1, mat, name) => {
    const R = RUNS[run], a = R.p(s0, d0), b = R.p(s1, d1);
    add(boxGeo(Math.min(a[0], b[0]), Math.max(a[0], b[0]), y0, y1, Math.min(a[1], b[1]), Math.max(a[1], b[1]), R.top), mat, name);
  };
  // rámové dvierka: doska 16 mm + rám 5 mm (BODBYN / dubové shaker)
  const front = (run, s0, s1, y0, y1, mat, d = DF, name, rail = 0.06) => {
    s0 += G; s1 -= G; y0 += G; y1 -= G;
    box(run, s0, s1, d - 0.021, d - 0.005, y0, y1, mat, name);
    const h = y1 - y0, w = s1 - s0, r = Math.min(rail, h * 0.22, w * 0.22);
    if (h < 0.15) { box(run, s0, s1, d - 0.005, d, y0, y1, mat, name); return; }
    box(run, s0, s1, d - 0.005, d, y1 - r, y1, mat, name); box(run, s0, s1, d - 0.005, d, y0, y0 + r, mat, name);
    box(run, s0, s0 + r, d - 0.005, d, y0 + r, y1 - r, mat, name); box(run, s1 - r, s1, d - 0.005, d, y0 + r, y1 - r, mat, name);
  };
  // presklené dvierka 2 × 3 tabule
  const glassFront = (run, s0, s1, y0, y1, d = DUF) => {
    s0 += G; s1 -= G; y0 += G; y1 -= G; const r = 0.06, m = 0.025, dd = d - 0.021;
    box(run, s0, s1, dd, d, y1 - r, y1, 'dub'); box(run, s0, s1, dd, d, y0, y0 + r, 'dub');
    box(run, s0, s0 + r, dd, d, y0 + r, y1 - r, 'dub'); box(run, s1 - r, s1, dd, d, y0 + r, y1 - r, 'dub');
    const hs = (y1 - y0 - 2 * r - 2 * m) / 3;
    for (let i = 1; i < 3; i++) { const y = y0 + r + i * hs + (i - 1) * m; box(run, s0 + r, s1 - r, dd, d, y, y + m, 'dub'); }
    box(run, s0 + r, s1 - r, d - 0.013, d - 0.011, y0 + r, y1 - r, 'sklo');
  };
  // úchytky (čierne tyčky)
  const handleV = (run, s, y0, y1, d = DF, name) => {
    box(run, s - 0.006, s + 0.006, d, d + 0.03, y0, y1, 'cierna', name);
    box(run, s - 0.005, s + 0.005, d, d + 0.03, y0 - 0.005, y0 + 0.008, 'cierna', name);
  };
  const handleH = (run, s0, s1, y, d = DF, name) => box(run, s0, s1, d + 0.012, d + 0.026, y - 0.006, y + 0.006, 'cierna', name);
  const drawer = (run, s0, s1, y0, y1) => { front(run, s0, s1, y0, y1, 'bodbyn'); const c = (s0 + s1) / 2; handleH(run, c - 0.08, c + 0.08, y1 - 0.035); };
  const drawers = (run, s0, s1, hs) => { let y = Y_BT; for (const h of hs) { drawer(run, s0, s1, y - h, y); y -= h; } };
  const baseDoor = (run, s0, s1, hingeLeft = true) => {
    front(run, s0, s1, Y_PL, Y_BT, 'bodbyn');
    handleV(run, hingeLeft ? s1 - 0.035 : s0 + 0.035, Y_BT - 0.17, Y_BT - 0.05);
  };
  const upper = (run, s0, s1, y0 = Y_UP0, glass = false, handleSide = 'R') => {
    box(run, s0, s1, 0, DU, y0, Y_UP1, 'korpus');
    if (glass) glassFront(run, s0, s1, y0, Y_UP1); else front(run, s0, s1, y0, Y_UP1, 'dub', DUF);
    const hs = handleSide === 'R' ? s1 - 0.035 : s0 + 0.035;
    handleV(run, hs, y0 + 0.05, y0 + 0.19, DUF);
  };
  const plinth = (run, s0, s1, name) => box(run, s0, s1, DF - 0.07, DF - 0.052, 0, Y_PL, 'bodbyn', name);
  const worktop = (run, s0, s1, d0 = 0, d1 = DW) => box(run, s0, s1, d0, d1, Y_BT + 0.002, Y_WT, 'doska');

  // ===== beh A – uličná stena (pohľad 1, 4006 mm)
  box('A', 0, 0.875, 0, DB, Y_PL, Y_BT, 'korpus');              // rohová 88×88 (s behom C)
  baseDoor('A', 0.60, 0.875, true);
  box('A', 0.875, 1.475, 0, DB, Y_PL, Y_BT, 'korpus');          // rúra
  drawer('A', 0.875, 1.475, Y_PL, 0.28);
  box('A', 0.877, 1.473, DB, DF, 0.28, Y_BT - 0.002, 'spotrebic');
  box('A', 0.94, 1.41, DF, DF + 0.004, 0.37, 0.69, 'ruraSklo');
  box('A', 0.95, 1.40, DF, DF + 0.012, 0.735, 0.75, 'digestor');   // madlo rúry
  for (const s of [0.96, 1.39]) box('A', s - 0.018, s + 0.018, DF, DF + 0.02, 0.81, 0.846, 'digestor');
  box('A', 1.475, 2.075, 0, DB, Y_PL, Y_BT, 'korpus'); drawers('A', 1.475, 2.075, [0.10, 0.10, 0.20, 0.40]);
  box('A', 2.075, 2.675, 0, DB, Y_PL, Y_BT, 'korpus'); drawers('A', 2.075, 2.675, [0.20, 0.20, 0.40]);   // pod drezom
  box('A', 2.675, 2.731, 0.0, DF, Y_PL, Y_BT, 'bodbyn');        // lišta 56
  box('A', 2.731, 3.131, 0, DB, Y_PL, Y_BT, 'korpus'); drawers('A', 2.731, 3.131, [0.10, 0.10, 0.20, 0.40]);
  box('A', 3.131, 4.006, 0, DB, Y_PL, Y_BT, 'korpus');          // rohová (s behom B)
  baseDoor('A', 3.131, 3.406, false);
  plinth('A', DF - 0.06, 4.006 - DF + 0.06);
  // doska s otvorom pre drez (drez 555 × 460, 120 mm od steny)
  const S0 = 2.10, S1 = 2.655, D0 = 0.12, D1 = 0.58;
  worktop('A', 0, S0); worktop('A', S1, 4.006); worktop('A', S0, S1, 0, D0); worktop('A', S0, S1, D1, DW);
  const yb = 0.72, t = 0.014;
  box('A', S0, S1, D0, D1, yb, yb + t, 'keramika');
  box('A', S0, S0 + t, D0, D1, yb, Y_WT + 0.012, 'keramika'); box('A', S1 - t, S1, D0, D1, yb, Y_WT + 0.012, 'keramika');
  box('A', S0, S1, D0, D0 + t, yb, Y_WT + 0.012, 'keramika'); box('A', S0, S1, D1 - t, D1, yb, Y_WT + 0.012, 'keramika');
  box('A', S0 - 0.012, S1 + 0.012, D0 - 0.012, D1 + 0.012, Y_WT, Y_WT + 0.012, 'keramika', 'K_drez_okraj');
  box('A', 2.36, 2.40, 0.33, 0.37, yb + t, yb + t + 0.004, 'digestor');   // výpusť
  // varná doska nad rúrou
  {
    const a = RUNS.A.p(0.90, 0.06), b = RUNS.A.p(1.45, 0.57);
    const g = new THREE.PlaneGeometry(Math.abs(a[0] - b[0]), Math.abs(a[1] - b[1])); g.rotateX(-Math.PI / 2);
    g.translate((a[0] + b[0]) / 2, Y_WT + 0.004, (a[1] + b[1]) / 2);
    add(g, 'varna');
    box('A', 0.90, 1.45, 0.06, 0.57, Y_WT, Y_WT + 0.0035, 'spotrebic');
  }
  // horné skrinky A (výška 1000, aj 200 mm skrinky)
  box('A', 0, 0.675, 0, DU, Y_UP0, Y_UP1, 'korpus');
  front('A', 0.375, 0.675, Y_UP0, Y_UP1, 'dub', DUF); handleV('A', 0.64, Y_UP0 + 0.05, Y_UP0 + 0.19, DUF);
  upper('A', 0.675, 0.875); upper('A', 0.875, 1.475); upper('A', 1.475, 1.675);
  box('A', 0.877, 1.473, 0, 0.30, Y_UP0 - 0.036, Y_UP0, 'digestor');   // výsuvný digestor pod skrinkou
  upper('A', 2.931, 3.331);
  box('A', 3.331, 4.006, 0, DU, Y_UP0, Y_UP1, 'korpus');
  front('A', 3.331, 3.631, Y_UP0, Y_UP1, 'dub', DUF); handleV('A', 3.596, Y_UP0 + 0.05, Y_UP0 + 0.19, DUF);

  // batéria (čierna, vysoký výtok)
  {
    const P = (s, d, y) => { const q = RUNS.A.p(s, d); return new THREE.Vector3(q[0], y, q[1]); };
    const sc = 2.38, d = 0.075;
    const curve = new THREE.CatmullRomCurve3([P(sc, d, Y_WT + 0.05), P(sc, d, Y_WT + 0.33), P(sc, d + 0.03, Y_WT + 0.40), P(sc, d + 0.11, Y_WT + 0.42), P(sc, d + 0.19, Y_WT + 0.38), P(sc, d + 0.21, Y_WT + 0.28)]);
    add(new THREE.TubeGeometry(curve, 40, 0.012, 10, false), 'cierna');
    const base = new THREE.CylinderGeometry(0.025, 0.027, 0.06, 20); const b = P(sc, d, Y_WT + 0.03); base.translate(b.x, b.y, b.z); add(base, 'cierna');
    const lever = new THREE.CylinderGeometry(0.006, 0.006, 0.09, 10); const l = P(sc - 0.03, d, Y_WT + 0.09); lever.translate(l.x, l.y + 0.02, l.z); add(lever, 'cierna');
    const sp = new THREE.CylinderGeometry(0.016, 0.016, 0.07, 14); const q = P(sc, d + 0.21, Y_WT + 0.25); sp.translate(q.x, q.y, q.z); add(sp, 'cierna');
  }

  // ===== beh B – západná stena s oknom (pohľad 2, 2500 mm)
  box('B', 0, 0.875, 0, DB, Y_PL, Y_BT, 'korpus');
  baseDoor('B', 0.60, 0.875, true);
  for (const [s0, s1] of [[0.875, 1.475], [1.475, 2.075], [2.075, 2.475]]) {
    box('B', s0, s1, 0, DB, Y_PL, Y_BT, 'korpus'); drawers('B', s0, s1, [0.40, 0.40]);
  }
  box('B', 2.475, 2.482, 0, DF, Y_PL, Y_BT, 'bodbyn');
  box('B', 2.482, 2.50, 0, DF, 0, Y_BT, 'bodbyn');              // krycí panel na konci
  plinth('B', DF - 0.06, 2.482);
  worktop('B', DW, 2.50);
  box('B', 0, 0.675, 0, DU, Y_UP0, Y_UP1, 'korpus');
  front('B', 0.375, 0.675, Y_UP0, Y_UP1, 'dub', DUF); handleV('B', 0.64, Y_UP0 + 0.05, Y_UP0 + 0.19, DUF);
  upper('B', 0.675, 0.875);
  for (const s0 of [0.875, 1.475]) {                             // 2 × 600 presklené dvojdvierka
    box('B', s0, s0 + 0.6, 0, DU, Y_UP0, Y_UP1, 'korpus');
    glassFront('B', s0, s0 + 0.3, Y_UP0, Y_UP1); glassFront('B', s0 + 0.3, s0 + 0.6, Y_UP0, Y_UP1);
    handleV('B', s0 + 0.27, Y_UP0 + 0.05, Y_UP0 + 0.19, DUF); handleV('B', s0 + 0.33, Y_UP0 + 0.05, Y_UP0 + 0.19, DUF);
  }
  upper('B', 2.075, 2.475);
  box('B', 2.475, 2.50, 0, DUF, Y_UP0, Y_UP1, 'korpus');

  // ===== beh C – pri špajzi (pohľad 3, 2500 mm)
  box('C', 0.006, 0.024, 0, DF + 0.02, 0, Y_UP1, 'dub');      // krycí panel do obývačky
  // vysoká skrinka s chladničkou
  box('C', 0.025, 0.622, 0, DB, Y_PL, Y_UP1, 'korpus');
  front('C', 0.025, 0.622, Y_PL, 2.08, 'dub', DF, undefined, 0.07);
  front('C', 0.025, 0.622, 2.08, Y_UP1, 'dub');
  handleH('C', 0.46, 0.585, 1.08); handleH('C', 0.25, 0.40, 2.12);
  box('C', 0.04, 0.60, DF - 0.07, DF - 0.05, 0.005, 0.075, 'mriezka');   // vetracia mriežka
  box('C', 0.024, 0.04, DF - 0.07, DF - 0.052, 0, Y_PL, 'bodbyn'); box('C', 0.60, 0.625, DF - 0.07, DF - 0.052, 0, Y_PL, 'bodbyn');
  // vysoká skrinka = vstup do špajze: len boky a horná skrinka, bez chrbta a dna
  box('C', 0.625, 0.643, 0, DB, 0, Y_UP1, 'korpus'); box('C', 1.204, 1.222, 0, DB, 0, Y_UP1, 'korpus');
  box('C', 0.643, 1.204, 0, DB, 2.06, Y_UP1, 'korpus');
  front('C', 0.625, 1.222, 2.08, Y_UP1, 'dub'); handleH('C', 0.85, 1.00, 2.12);
  const SP = 'K_spajza_dvere';
  front('C', 0.625, 1.222, Y_PL, 2.08, 'dub', DF, SP, 0.07);
  handleV('C', 1.187, 0.90, 1.16, DF, SP);
  plinth('C', 0.627, 1.220, SP);                                // sokel sa otvára s dvierkami
  // spodné skrinky C
  box('C', 1.222, 1.622, 0, DB, Y_PL, Y_BT, 'korpus'); drawers('C', 1.222, 1.622, [0.40, 0.40]);
  box('C', 1.622, 2.497, 0, DB, Y_PL, Y_BT, 'korpus');
  baseDoor('C', 1.622, 1.897, true);
  plinth('C', 1.222, 2.497 - DF + 0.06);
  worktop('C', 1.222, 2.497 - DW);
  // horné C: 600 mm (výška 600) s otvorenou nikou pod ňou, rohová 675
  box('C', 1.222, 1.822, 0, DU, 1.88, Y_UP1, 'korpus');
  front('C', 1.222, 1.822, 1.88, Y_UP1, 'dub', DUF); handleV('C', 1.787, 1.93, 2.07, DUF);
  box('C', 1.222, 1.240, 0, DU, Y_UP0, 1.88, 'korpus'); box('C', 1.804, 1.822, 0, DU, Y_UP0, 1.88, 'korpus');
  box('C', 1.222, 1.822, 0, DU, Y_UP0, Y_UP0 + 0.018, 'korpus'); box('C', 1.24, 1.804, 0, 0.01, Y_UP0, 1.88, 'korpus');
  box('C', 1.822, 2.497, 0, DU, Y_UP0, Y_UP1, 'korpus');
  front('C', 1.822, 2.122, Y_UP0, Y_UP1, 'dub', DUF); handleV('C', 2.087, Y_UP0 + 0.05, Y_UP0 + 0.19, DUF);

  // ---------- zlúčiť do meshov
  const out = [];
  for (const [k, geos] of buckets) {
    const [name, mat] = k.split('|');
    const g = mergeGeometries(geos.map(x => x.index ? x.toNonIndexed() : x).map(x => { if (!x.attributes.uv) x.setAttribute('uv', new THREE.Float32BufferAttribute(new Float32Array(x.attributes.position.count * 2), 2)); return x; }), false);
    const m = new THREE.Mesh(g, M[mat]); m.name = name + '_' + mat;
    const glass = M[mat].transparent; m.castShadow = !glass; m.receiveShadow = true;
    out.push(m);
  }
  const grp = new THREE.Group(); grp.name = 'Kuchyna_IKEA';
  for (const m of out) grp.add(m);
  root.add(grp);
  for (const m of out) { groups.Kuchyna?.push(m); if (!M[m.name.split('_').pop()]?.transparent) solids.push(m); }

  movePantryOpening(root, solids, groups);
}

// otvor do špajze: z PD (z -2.10 .. -1.40) posunúť o 37 cm k chladničke (z -2.47 .. -1.77)
function movePantryOpening(root, solids, groups){
  const all = []; root.traverse(o => { if (o.isMesh) all.push(o); });
  const old = all.filter(o => /^(Priecka_kuchyna_sklad_[ab]|Nadprazie_dvere_1\.?09)/.test(o.name));
  if (!old.length) { console.warn('Priečka kuchyňa/špajza sa nenašla'); return; }
  const mat = old.find(o => o.name.startsWith('Priecka'))?.material || old[0].material;
  const lint = old.find(o => o.name.startsWith('Nadprazie'))?.material || mat;
  for (const o of old) {
    o.visible = false; o.userData.noPick = true;
    let i = solids.indexOf(o); if (i >= 0) solids.splice(i, 1);
    for (const k in groups) { i = groups[k].indexOf(o); if (i >= 0) groups[k].splice(i, 1); }
  }
  const xa = 4.51, xb = 4.63, Z0 = -2.47, Z1 = -1.77;
  const parts = [[boxGeo(xa, xb, 0, 2.60, Z1, -0.50), mat, 'Priecka_kuchyna_sklad_a_nova'],
                 [boxGeo(xa, xb, 0, 2.60, -2.76, Z0), mat, 'Priecka_kuchyna_sklad_b_nova'],
                 [boxGeo(xa, xb, 2.05, 2.60, Z0, Z1), lint, 'Nadprazie_spajza_nove']];
  for (const [g, m, n] of parts) {
    const o = new THREE.Mesh(g, m); o.name = n; o.castShadow = o.receiveShadow = true;
    root.add(o); solids.push(o); groups.Interier_priecky?.push(o);
  }
}
