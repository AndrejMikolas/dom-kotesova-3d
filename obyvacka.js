// Obývačka a jedáleň (miestnosť 1.11): L-gauč, polica-knižnica, konferenčný stolík, TV stena,
// jedálenský stôl 200 × 90 pre 6 osôb, biele steny a strop, vinylová podlaha v drevodekore.
// Súradnice webového modelu: západná stena x = 0.50, stena ku kúpeľni x = 5.96, stena s HST z = -7.55.
// HST portál x 1.00 .. 4.00 (posuvné krídlo 1.0 .. 2.5, pevné 2.5 .. 4.0, stred pevného 3.22).
import * as THREE from 'three';
import { mergeGeometries } from 'three/addons/utils/BufferGeometryUtils.js';
import { boxGeo, canvasTex, rnd, grain, oakTex } from './kuchyna.js';

const XW = 0.50, XE = 5.96, ZN = -7.55;

// ---------- textúry
const vinylTex = canvasTex(1024, 1024, (g, w, h) => {   // 2 m × 2 m, lamely 200 × 1000 mm
  const r = rnd(11), cols = 10, cw = w / cols;
  for (let i = 0; i < cols; i++) {
    const o = r() * h / 2;
    for (const y0 of [o - h / 2, o, o + h / 2]) {
      const k = (r() - 0.5) * 26;
      g.fillStyle = `rgb(${203 + k},${164 + k * 0.85},${118 + k * 0.7})`; g.fillRect(i * cw, y0, cw, h / 2);
      g.fillStyle = 'rgba(80,50,25,0.45)'; g.fillRect(i * cw, y0, cw, 1.5);
    }
    g.fillStyle = 'rgba(80,50,25,0.35)'; g.fillRect(i * cw, 0, 1.2, h);
    grain(g, i * cw, cw, h, r, 0, 26);
  }
});
vinylTex.repeat.set(0.5, 0.5);
const fabricTex = canvasTex(256, 256, (g, w, h) => {
  const r = rnd(5); g.fillStyle = '#7f8ea3'; g.fillRect(0, 0, w, h);
  for (let i = 0; i < 2600; i++) { g.fillStyle = `rgba(${r() < 0.5 ? '255,255,255' : '0,0,20'},${0.05 + r() * 0.07})`; g.fillRect(r() * w, r() * h, 1 + r() * 2, 1); }
});
fabricTex.repeat.set(4, 4);

const M = {
  vinyl: new THREE.MeshStandardMaterial({ name: 'O_vinyl', map: vinylTex, roughness: 0.6 }),
  latka: new THREE.MeshStandardMaterial({ name: 'O_gauc_latka', color: '#3a5f8f', map: fabricTex, roughness: 0.92 }),
  latka2: new THREE.MeshStandardMaterial({ name: 'O_gauc_vankus', color: '#46699a', map: fabricTex, roughness: 0.92 }),
  dub: new THREE.MeshStandardMaterial({ name: 'O_dub', map: oakTex, roughness: 0.5 }),
  orech: new THREE.MeshStandardMaterial({ name: 'O_dub_tmavy', map: oakTex, color: '#a7825e', roughness: 0.5 }),
  cierna: new THREE.MeshStandardMaterial({ name: 'O_cierna', color: '#1b1b1b', roughness: 0.5, metalness: 0.4 }),
  filc: new THREE.MeshStandardMaterial({ name: 'O_filc', color: '#1e1f21', roughness: 0.95 }),
  obrazovka: new THREE.MeshStandardMaterial({ name: 'O_tv', color: '#050607', roughness: 0.08, metalness: 0.5 }),
  biela: new THREE.MeshStandardMaterial({ name: 'O_biela_mat', color: '#f1f0ec', roughness: 0.75 }),
  knihy: new THREE.MeshStandardMaterial({ name: 'O_knihy', vertexColors: true, roughness: 0.8 }),
  keramika: new THREE.MeshStandardMaterial({ name: 'O_keramika', color: '#d9d4ca', roughness: 0.4 }),
  rastlina: new THREE.MeshStandardMaterial({ name: 'O_rastlina', color: '#4f7a3a', roughness: 0.8 }),
  koberec: new THREE.MeshStandardMaterial({ name: 'O_koberec', color: '#cfc6b6', map: fabricTex, roughness: 1 }),
};

// kváder so zaoblenými hranami (vankúše, gauč)
function softBox(x0, x1, y0, y1, z0, z1, r = 0.04){
  const w = x1 - x0, h = y1 - y0, d = z1 - z0; r = Math.min(r, w / 2.2, h / 2.2, d / 2.2);
  const s = new THREE.Shape(), a = w / 2 - r, b = h / 2 - r;
  s.moveTo(-a, -b); s.lineTo(a, -b); s.lineTo(a, b); s.lineTo(-a, b); s.lineTo(-a, -b);
  const g = new THREE.ExtrudeGeometry(s, { depth: Math.max(0.001, d - 2 * r), bevelEnabled: true, bevelThickness: r, bevelSize: r, bevelSegments: 3, curveSegments: 4 });
  g.scale(1, 1, 1); g.translate((x0 + x1) / 2, (y0 + y1) / 2, z0 + r);
  g.computeVertexNormals(); return g;
}

export function buildLivingRoom(root, { solids, groups }){
  const buckets = new Map();
  const add = (geo, mat) => { if (!buckets.has(mat)) buckets.set(mat, []); buckets.get(mat).push(geo); };
  const box = (x0, x1, y0, y1, z0, z1, mat, top) => add(boxGeo(Math.min(x0, x1), Math.max(x0, x1), y0, y1, Math.min(z0, z1), Math.max(z0, z1), top), mat);
  const soft = (x0, x1, y0, y1, z0, z1, mat, r) => add(softBox(Math.min(x0, x1), Math.max(x0, x1), y0, y1, Math.min(z0, z1), Math.max(z0, z1), r), mat);

  // ===== podlaha: vinyl v drevodekore (kuchyňa + obývačka s jedálňou), lamely pozdĺž miestnosti
  box(XW, 4.51, 0, 0.004, -3.01, -0.50, 'vinyl');
  box(XW, XE, 0, 0.004, ZN, -3.01, 'vinyl');

  // ===== L-gauč: dlhá časť pri stene ku kúpeľni, kratšia pri HST (končí v polovici pevného krídla)
  const XS = 3.25, D = 0.95, ZEND = -4.55, BK = 0.22;
  const zf = ZN + D, xf = XE - D;                        // predná hrana sedadiel
  // nožičky (dub)
  for (const [x, z] of [[XS + 0.05, ZN + 0.05], [XS + 0.05, zf - 0.05], [XE - 0.05, ZN + 0.05], [XE - 0.05, ZEND - 0.05], [xf + 0.05, ZEND - 0.05], [xf + 0.05, zf - 0.05], [4.3, zf - 0.05], [xf + 0.05, -5.6]])
    box(x - 0.025, x + 0.025, 0, 0.10, z - 0.025, z + 0.025, 'dub');
  // korpus sedákov
  soft(XS, XE, 0.10, 0.40, ZN, zf, 'latka', 0.03);
  soft(xf, XE, 0.10, 0.40, zf - 0.05, ZEND, 'latka', 0.03);
  // operadlo pri stenách (štandardná výška 0.85)
  soft(XS, XE, 0.10, 0.85, ZN, ZN + BK, 'latka', 0.05);
  soft(XE - BK, XE, 0.10, 0.85, ZN, ZEND, 'latka', 0.05);
  // opierky na koncoch
  soft(XS, XS + 0.20, 0.10, 0.62, ZN, zf, 'latka', 0.05);
  soft(xf, XE, 0.10, 0.62, ZEND - 0.20, ZEND, 'latka', 0.05);
  // sedacie vankúše
  const yS0 = 0.40, yS1 = 0.52;
  const cx = [XS + 0.20, 4.08, 4.95, xf];               // pri HST: 2 vankúše + roh
  for (let i = 0; i < 2; i++) soft(cx[i] + 0.005, cx[i + 1] - 0.005, yS0, yS1, ZN + BK, zf + 0.02, 'latka2', 0.05);
  soft(xf - 0.06 + 0.005, XE - BK, yS0, yS1, ZN + BK, zf + 0.02, 'latka2', 0.05);   // rohový
  const cz = [zf, (zf + ZEND + 0.20) / 2, ZEND + 0.20];
  for (let i = 0; i < 2; i++) soft(xf - 0.02, XE - BK, yS0, yS1, cz[i] + 0.005, cz[i + 1] - 0.005, 'latka2', 0.05);
  // operadlové vankúše
  for (const [a, b] of [[XS + 0.20, 4.20], [4.20, 5.15], [5.15, XE - BK]]) soft(a + 0.01, b - 0.01, yS1, 0.84, ZN + BK - 0.01, ZN + BK + 0.18, 'latka2', 0.07);
  for (const [a, b] of [[ZN + BK + 0.18, -6.25], [-6.25, -5.40], [-5.40, ZEND + 0.20]]) soft(XE - BK - 0.18, XE - BK + 0.01, yS1, 0.84, a + 0.01, b - 0.01, 'latka2', 0.07);

  // ===== polica-knižnica nad gaučom na stene s HST (x 4.12 .. 5.88)
  {
    const x0 = 4.12, x1 = 5.88, z0 = ZN, z1 = ZN + 0.26, t = 0.025;
    const ys = [1.15, 1.47, 1.79, 2.11, 2.43];
    for (const y of ys) box(x0, x1, y - t, y, z0, z1, 'dub', 'x');
    box(x0, x0 + t, ys[0] - t, ys[4], z0, z1, 'dub'); box(x1 - t, x1, ys[0] - t, ys[4], z0, z1, 'dub');
    const div = [[4.70, 5.35], [4.45, 5.10, 5.62], [4.95], [4.58, 5.30]];   // striedané priečky
    const r = rnd(21), pal = [[0.55, 0.16, 0.14], [0.16, 0.25, 0.38], [0.85, 0.80, 0.68], [0.22, 0.36, 0.28], [0.12, 0.12, 0.13], [0.72, 0.52, 0.26], [0.92, 0.91, 0.88], [0.45, 0.47, 0.52]];
    const books = [];
    for (let row = 0; row < 4; row++) {
      const yb = ys[row], yt = ys[row + 1] - t, xs = [x0 + t, ...div[row], x1 - t];
      for (const xd of div[row]) box(xd - t / 2, xd + t / 2, yb, yt, z0, z1, 'dub');
      for (let c = 0; c < xs.length - 1; c++) {
        const a = xs[c] + (c ? t / 2 : 0), b = xs[c + 1] - (c < xs.length - 2 ? t / 2 : 0);
        const kind = (row * 3 + c) % 4;
        if (kind === 3) {                                   // váza / rastlinka
          const m = (a + b) / 2, vz = z0 + 0.13;
          const v = new THREE.CylinderGeometry(0.05, 0.065, 0.16, 18); v.translate(m, yb + 0.08, vz); add(v, 'keramika');
          const p = new THREE.IcosahedronGeometry(0.085, 1); p.scale(1, 0.8, 1); p.translate(m, yb + 0.22, vz); add(p, 'rastlina');
          continue;
        }
        let x = a + 0.02, end = a + (b - a) * (0.55 + r() * 0.35);
        while (x < end) {
          const w = 0.018 + r() * 0.025, hh = Math.min(yt - yb - 0.02, 0.17 + r() * 0.10), dd = 0.15 + r() * 0.06;
          const col = pal[Math.floor(r() * pal.length)];
          const g = boxGeo(x, x + w, yb, yb + hh, z0 + 0.02, z0 + 0.02 + dd);
          const n = g.attributes.position.count, cl = new Float32Array(n * 3);
          for (let i = 0; i < n; i++) cl.set(col, i * 3);
          g.setAttribute('color', new THREE.BufferAttribute(cl, 3)); books.push(g);
          x += w + 0.002;
        }
        if (kind === 1 && b - end > 0.12) {                // ležiaci stoh kníh
          let y = yb;
          for (let k = 0; k < 3; k++) {
            const hh = 0.025 + r() * 0.02, col = pal[Math.floor(r() * pal.length)];
            const g = boxGeo(end + 0.02, Math.min(b - 0.01, end + 0.24), y, y + hh, z0 + 0.03, z0 + 0.21);
            const n = g.attributes.position.count, cl = new Float32Array(n * 3); for (let i = 0; i < n; i++) cl.set(col, i * 3);
            g.setAttribute('color', new THREE.BufferAttribute(cl, 3)); books.push(g); y += hh;
          }
        }
      }
    }
    for (const g of books) add(g, 'knihy');
  }

  // ===== konferenčný stolík 90 × 90 s odkladacou policou
  {
    const cx = 4.20, cz = -5.75, s = 0.45;
    box(cx - s, cx + s, 0.36, 0.40, cz - s, cz + s, 'dub', 'z');
    box(cx - s + 0.04, cx + s - 0.04, 0.10, 0.125, cz - s + 0.04, cz + s - 0.04, 'dub', 'z');
    for (const [dx, dz] of [[-1, -1], [1, -1], [-1, 1], [1, 1]]) {
      const x = cx + dx * (s - 0.04), z = cz + dz * (s - 0.04);
      box(x - 0.025, x + 0.025, 0, 0.36, z - 0.025, z + 0.025, 'orech');
    }
    box(cx - 0.30, cx - 0.02, 0.125, 0.16, cz - 0.20, cz + 0.12, 'keramika');        // časopisy/kôš na polici
    box(cx + 0.05, cx + 0.33, 0.125, 0.15, cz - 0.10, cz + 0.20, 'orech');
    const bowl = new THREE.SphereGeometry(0.13, 24, 10, 0, Math.PI * 2, Math.PI / 2, Math.PI / 2); bowl.scale(1, 0.45, 1); bowl.translate(cx + 0.12, 0.46, cz + 0.08); add(bowl, 'keramika');
    // koberec pod stolíkom
    box(3.30, 4.95, 0.004, 0.012, -6.55, -4.75, 'koberec');
  }

  // ===== TV stena na západnej stene (medzi oknom a rohom s HST): dubové lamely na čiernom filci
  {
    const za = -7.42, zb = -5.30, zc = (za + zb) / 2;
    box(XW, XW + 0.012, 0.004, 2.60, za, zb, 'filc');
    for (let z = za + 0.006; z + 0.027 <= zb; z += 0.040) box(XW + 0.012, XW + 0.032, 0.004, 2.60, z, z + 0.027, 'dub');
    // TV 65" (1.45 × 0.83)
    box(XW + 0.045, XW + 0.075, 0.98, 1.81, zc - 0.725, zc + 0.725, 'obrazovka');
    box(XW + 0.032, XW + 0.045, 1.20, 1.60, zc - 0.20, zc + 0.20, 'cierna');           // držiak
    // závesná TV skrinka 180 × 40 × 40, dvierka bez úchytiek (tip-on), s medzerou nad podlahou
    const y0 = 0.28, y1 = 0.66, d = 0.40;
    box(XW + 0.032, XW + d - 0.02, y0, y1, zc - 0.90, zc + 0.90, 'biela');
    for (let i = 0; i < 3; i++) { const a = zc - 0.90 + i * 0.60; box(XW + d - 0.02, XW + d, y0 + 0.002, y1 - 0.002, a + 0.002, a + 0.598, 'biela'); }
    box(XW + 0.032, XW + d, y1, y1 + 0.022, zc - 0.905, zc + 0.905, 'dub', 'z');          // dubová vrchná doska
    box(XW + 0.06, XW + 0.30, y1 + 0.022, y1 + 0.05, zc + 0.35, zc + 0.62, 'cierna');       // soundbar/prehrávač
    const v = new THREE.CylinderGeometry(0.06, 0.05, 0.22, 18); v.translate(XW + 0.20, y1 + 0.13, zc - 0.65); add(v, 'keramika');
  }

  // ===== jedálenský stôl 200 × 90 (masív dub) + 6 drevených stoličiek, pred oknom na západnej stene
  {
    const x0 = 0.85, x1 = 2.85, z0 = -4.55, z1 = -3.65, H = 0.75;
    box(x0, x1, H - 0.04, H, z0, z1, 'dub', 'x');
    for (const [x, z] of [[x0 + 0.10, z0 + 0.08], [x1 - 0.10, z0 + 0.08], [x0 + 0.10, z1 - 0.08], [x1 - 0.10, z1 - 0.08]]) box(x - 0.04, x + 0.04, 0, H - 0.04, z - 0.04, z + 0.04, 'dub');
    box(x0 + 0.12, x1 - 0.12, H - 0.12, H - 0.04, z0 + 0.06, z0 + 0.085, 'dub'); box(x0 + 0.12, x1 - 0.12, H - 0.12, H - 0.04, z1 - 0.085, z1 - 0.06, 'dub');
    box(x0 + 0.06, x0 + 0.085, H - 0.12, H - 0.04, z0 + 0.12, z1 - 0.12, 'dub'); box(x1 - 0.085, x1 - 0.06, H - 0.12, H - 0.04, z0 + 0.12, z1 - 0.12, 'dub');
    const chair = (x, z, dir) => {          // dir = +1: operadlo na južnej strane (+z), -1: na severnej
      const s = 0.22, zc = z, zb = zc + dir * (s - 0.02);
      box(x - s, x + s, 0.43, 0.46, zc - s, zc + s, 'orech', 'x');
      for (const [dx, dz] of [[-1, -1], [1, -1], [-1, 1], [1, 1]]) box(x + dx * (s - 0.03) - 0.018, x + dx * (s - 0.03) + 0.018, 0, 0.43, zc + dz * (s - 0.03) - 0.018, zc + dz * (s - 0.03) + 0.018, 'orech');
      for (const dx of [-1, 1]) box(x + dx * (s - 0.03) - 0.018, x + dx * (s - 0.03) + 0.018, 0.46, 0.86, zb - 0.018, zb + 0.018, 'orech');
      box(x - s + 0.01, x + s - 0.01, 0.70, 0.84, zb - 0.012, zb + 0.012, 'orech');
      for (const dx of [-0.08, 0, 0.08]) box(x + dx - 0.012, x + dx + 0.012, 0.46, 0.70, zb - 0.008, zb + 0.008, 'orech');
    };
    for (const x of [1.25, 1.85, 2.45]) { chair(x, z1 + 0.10, 1); chair(x, z0 - 0.10, -1); }
  }

  // ---------- zlúčiť do meshov
  const grp = new THREE.Group(); grp.name = 'Obyvacka';
  for (const [mat, geos] of buckets) {
    const list = geos.map(g => { g = g.index ? g.toNonIndexed() : g; if (!g.attributes.uv) g.setAttribute('uv', new THREE.Float32BufferAttribute(new Float32Array(g.attributes.position.count * 2), 2)); return g; });
    const m = new THREE.Mesh(mergeGeometries(list, false), M[mat]); m.name = 'O_' + mat;
    m.castShadow = mat !== 'vinyl' && mat !== 'koberec'; m.receiveShadow = true;
    grp.add(m); groups.Obyvacka?.push(m); solids.push(m);
  }
  root.add(grp);

  // ===== biele steny a strop interiéru (materiály z Blendera)
  root.traverse(o => {
    if (!o.isMesh) return;
    for (const m of Array.isArray(o.material) ? o.material : [o.material]) {
      if (m.name === 'Interier' || m.name === 'Omietka interier biela') {
        // biela omietka; jemné vlastné svetlo nahrádza interiérové osvetlenie (inak strop odráža len hnedú zem z HDR)
        m.color.set('#f4f4f1'); m.map = null; m.emissive.set('#ffffff'); m.emissiveIntensity = m.name === 'Interier' ? 0.30 : 0.12; m.needsUpdate = true;
      }
    }
  });
}
