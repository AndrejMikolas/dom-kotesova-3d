// Vonkajšie elektrické žalúzie (lamely Z90, antracit RAL 7016) na všetkých oknách, balkónových dverách a HST.
// Box je vsadený do 200 mm zateplenia EPS nad oknom, čelo boxu je v rovine fasády (podomietkový/fasádny box).
// Vodiace lišty sú v ostení medzi rámom okna a fasádou. Súradnice webového modelu (m), dec 2026.
// Obvodová stena v modeli: 300 mm murivo + 200 mm EPS (obrys 14,90 × 11,40 m je so zateplením),
// rám okna je osadený 170 mm za rovinou fasády -> žalúzia beží v tomto ostení.
import * as THREE from 'three';

// a0..a1 = šírka otvoru (os x alebo z), y0 = spodok (parapet / prah), y1 = nadpražie,
// face = súradnica roviny fasády, n = vonkajšia normála [x, z]
const OPENINGS = [
  { id: 'S_kuchyna', name: 'Kuchyňa – okno do ulice', ax: 'x', a0: 1.650, a1: 2.650, y0: 0.80, y1: 2.30, face: 0, n: [0, 1] },
  { id: 'S_sklad', name: 'Špajza', ax: 'x', a0: 4.625, a1: 5.225, y0: 1.55, y1: 2.30, face: 0, n: [0, 1] },
  { id: 'S_wc', name: 'WC', ax: 'x', a0: 8.690, a1: 9.290, y0: 1.55, y1: 2.30, face: 0, n: [0, 1] },
  { id: 'S_izba103', name: 'Izba 1.03', ax: 'x', a0: 11.190, a1: 12.990, y0: 0.80, y1: 2.30, face: 0, n: [0, 1] },
  { id: 'E_izba104', name: 'Izba 1.04', ax: 'z', a0: -6.700, a1: -4.900, y0: 0.80, y1: 2.30, face: 14.90, n: [1, 0] },
  { id: 'N_satnik', name: 'Šatník', ax: 'x', a0: 12.500, a1: 13.500, y0: 1.55, y1: 2.30, face: -11.40, n: [0, -1] },
  { id: 'T_spalna', name: 'Spálňa – balkónové dvere', ax: 'z', a0: -10.350, a1: -8.850, y0: 0.00, y1: 2.30, face: 7.25, n: [-1, 0] },
  { id: 'T_dvere', name: 'Kúpeľňa – okno na terasu', ax: 'x', a0: 6.300, a1: 7.150, y0: 0.00, y1: 2.30, face: -8.05, n: [0, -1] },
  { id: 'T_posuvne', name: 'HST portál (obývačka)', ax: 'x', a0: 1.000, a1: 4.000, y0: 0.00, y1: 2.30, face: -8.05, n: [0, -1] },
  { id: 'W_obyvacka', name: 'Obývačka – okno na západ', ax: 'z', a0: -5.100, a1: -3.100, y0: 0.80, y1: 2.30, face: 0, n: [-1, 0] },
  { id: 'W_kuchyna', name: 'Kuchyňa – bočné okno', ax: 'z', a0: -2.400, a1: -1.000, y0: 0.90, y1: 1.50, face: 0, n: [-1, 0] },
];

const P = 0.080;        // rozostup lamiel (rebríček)
const LW = 0.090;       // šírka lamely Z90
const LT = 0.004;       // hrúbka profilu lamely (vizuálne)
const D = 0.090;        // os lamiel za rovinou fasády (ostenie 170 mm)
const RAIL_W = 0.024, RAIL_D = 0.040;   // vodiaca lišta
const BAR_H = 0.030;    // koncová (spodná) lišta
const SPEED = 0.24;     // m/s pohyb (skutočné žalúzie sú pomalšie, ~0,05 m/s)
const TILT_T = 1.1;     // s na úplné preklopenie lamiel
const CLOSED = THREE.MathUtils.degToRad(78);   // zatvorené: vonkajšia hrana dole, lamely sa prekrývajú

export const blinds = [];

export function buildBlinds(root, { groups }){
  let anthr = null;
  root.traverse(o => { if (!anthr && o.isMesh) for (const m of [].concat(o.material)) if (m.name === 'Antracit RAL7016') anthr = m; });
  const boxMat = new THREE.MeshStandardMaterial({ name: 'Zaluzie box antracit', color: anthr ? anthr.color.clone() : new THREE.Color(0x383e42), roughness: 0.55, metalness: 0.25 });
  const slatMat = new THREE.MeshStandardMaterial({ name: 'Zaluzie lamely antracit', color: boxMat.color.clone(), roughness: 0.45, metalness: 0.35, side: THREE.DoubleSide });
  const railMat = boxMat;

  for (const op of OPENINGS) {
    const W = op.a1 - op.a0, H = op.y1 - op.y0;
    const boxH = H > 1.0 ? 0.26 : 0.20;
    const g = new THREE.Group(); g.name = 'Zaluzia_' + op.id;
    const mid = (op.a0 + op.a1) / 2;
    if (op.ax === 'x') g.position.set(mid, 0, op.face); else g.position.set(op.face, 0, mid);
    g.rotation.y = Math.atan2(op.n[0], op.n[1]);       // lokálne +z = von z fasády, lokálne x = pozdĺž otvoru
    root.add(g);
    const add = (geo, mat, x, y, z, shadow = true) => { const m = new THREE.Mesh(geo, mat); m.position.set(x, y, z); m.castShadow = shadow; m.receiveShadow = true; m.userData.blind = op.id; g.add(m); return m; };

    // čelo boxu v rovine fasády (o 4 mm predsadené, aby sa nebilo s omietkou)
    add(new THREE.BoxGeometry(W + 0.08, boxH, 0.008), boxMat, 0, op.y1 + boxH / 2, 0);
    // spodný kryt boxu v nadpraží (od fasády po rám), lamely vychádzajú štrbinou v ňom
    add(new THREE.BoxGeometry(W, 0.006, 0.165), boxMat, 0, op.y1 - 0.003, -0.0825, false);
    // vodiace lišty v ostení
    const railGeo = new THREE.BoxGeometry(RAIL_W, H, RAIL_D);
    for (const s of [-1, 1]) add(railGeo, railMat, s * (W / 2 - RAIL_W / 2), op.y0 + H / 2, -D, true);
    // koncová lišta
    const len = W - 2 * RAIL_W + 0.016;           // lamela zasahuje do líšt
    const bar = add(new THREE.BoxGeometry(len, BAR_H, 0.05), boxMat, 0, op.y1 - BAR_H / 2, -D);
    // lamely – jedna inštancovaná sieť na žalúziu
    const N = Math.ceil(H / P) + 1;
    const slatGeo = new THREE.BoxGeometry(len, LT, LW);
    // jemné prehnutie profilu Z90 (stred vyšší ako hrany)
    { const p = slatGeo.attributes.position; for (let i = 0; i < p.count; i++) { const z = p.getZ(i) / (LW / 2); p.setY(i, p.getY(i) + 0.006 * (1 - z * z)); } slatGeo.computeVertexNormals(); }
    const slats = new THREE.InstancedMesh(slatGeo, slatMat, N);
    slats.castShadow = true; slats.receiveShadow = true; slats.userData.blind = op.id; slats.count = 0; slats.frustumCulled = false;
    g.add(slats);

    const b = { ...op, W, H, group: g, bar, slats, N, pos: 0, target: 0, tilt: 0, userTilt: 0, dirty: true };
    blinds.push(b);
    groups.Zaluzie?.push(g);
  }
  for (const b of blinds) layout(b);
  return blinds;
}

const M = new THREE.Matrix4(), Q = new THREE.Quaternion(), V = new THREE.Vector3(), S = new THREE.Vector3(1, 1, 1), AX = new THREE.Vector3(1, 0, 0);
function layout(b){
  // pos 0 = vytiahnutá v boxe, 1 = spustená až na parapet/prah
  const top = b.y1 - 0.006;
  const travel = b.H - BAR_H - 0.006;
  const barTop = top - b.pos * travel;
  b.bar.position.y = barTop - BAR_H / 2;
  const first = top - 0.035;                        // prvá lamela tesne pod nadpražím
  const n = Math.max(0, Math.min(b.N, Math.floor((first - barTop - 0.02) / P) + 1));
  const ang = CLOSED * b.tilt;
  Q.setFromAxisAngle(AX, ang);
  // rozostup lamiel sa pri spúšťaní prirodzene "dobaľuje" – posledná lamela leží na koncovej lište
  for (let i = 0; i < n; i++) {
    V.set(0, first - i * P, -D);
    M.compose(V, Q, S); b.slats.setMatrixAt(i, M);
  }
  b.slats.count = n; b.slats.instanceMatrix.needsUpdate = true;
  b.dirty = false;
}

// riadenie: target 0..1 (poloha), userTilt 0..1 (0 = lamely vodorovne, 1 = zatvorené)
export function setBlind(b, { target, tilt } = {}){
  if (target !== undefined) b.target = THREE.MathUtils.clamp(target, 0, 1);
  if (tilt !== undefined) b.userTilt = THREE.MathUtils.clamp(tilt, 0, 1);
}
export function stopBlind(b){ b.target = b.pos; }
export function toggleBlind(id){
  const b = blinds.find(x => x.id === id); if (!b) return;
  const moving = b.target !== b.pos;
  if (moving) stopBlind(b); else b.target = b.pos > 0.5 ? 0 : 1;
}

export function stepBlinds(dt){
  for (const b of blinds) {
    const moving = Math.abs(b.target - b.pos) > 1e-4;
    // pri spúšťaní idú lamely zatvorené, pri vyťahovaní sa najprv vyrovnajú do vodorovnej polohy
    const wantTilt = moving ? (b.target > b.pos ? 1 : 0) : (b.pos < 0.01 ? 0 : b.userTilt);
    if (Math.abs(wantTilt - b.tilt) > 1e-4) {
      const st = dt / TILT_T;
      b.tilt += THREE.MathUtils.clamp(wantTilt - b.tilt, -st, st); b.dirty = true;
    } else if (moving) {
      const st = SPEED * dt / (b.H - BAR_H);
      b.pos += THREE.MathUtils.clamp(b.target - b.pos, -st, st); b.dirty = true;
      if (Math.abs(b.target - b.pos) <= 1e-4) b.pos = b.target;
    }
    if (b.dirty) layout(b);
  }
}
export const isMoving = () => blinds.some(b => b.target !== b.pos);
