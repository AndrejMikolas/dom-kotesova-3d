// Vonkajšie osvetlenie domu (webový model, dec 2026). Súradnice webového modelu (m).
// Prístrešok: LED pásik v hliníkovom profile s opálovým difúzorom pod vaznicami, po celej šírke prístrešku (7 m, v spáde strechy).
// Terasa: 2 prisadené stropné valcové svietidlá (antracit, Ø 180 mm), rovnomerne po dĺžke terasy.
// Vchody: rovnaké valcové svietidlo v podhľade nadstrešenia, jedno nad vchodovými a jedno nad technickými dverami.
// Záhradný domček: stropné svietidlo vnútri. Rohy fasády: rohové svietidlo, ktoré svieti pozdĺž oboch stien na chodník.
import * as THREE from 'three';
import { RectAreaLightUniformsLib } from 'three/addons/lights/RectAreaLightUniformsLib.js';

export const LIGHT_GROUPS = [
  ['pristresok', 'Prístrešok – LED pásik'],
  ['terasa', 'Terasa – 2 stropné svietidlá'],
  ['vchody', 'Svietidlá pred vchodmi'],
  ['rohy', 'Rohy fasády – chodník'],
  ['domcek', 'Záhradný domček'],
];
const WARM = new THREE.Color(0xffd6aa);          // 3000 K
const state = { on: Object.fromEntries(LIGHT_GROUPS.map(g => [g[0], true])), auto: true, dark: false };
const items = Object.fromEntries(LIGHT_GROUPS.map(g => [g[0], []]));   // { light, power, glow:[mat], shadow }

export function buildLights(root, scene){
  RectAreaLightUniformsLib.init();
  let anthr = null;
  root.traverse(o => { if (!anthr && o.isMesh) for (const m of [].concat(o.material)) if (m.name === 'Antracit RAL7016') anthr = m; });
  const body = new THREE.MeshStandardMaterial({ name: 'Svietidlo antracit', color: anthr ? anthr.color.clone() : 0x383e42, roughness: 0.5, metalness: 0.4 });
  const alu = new THREE.MeshStandardMaterial({ name: 'LED profil hlinik', color: 0x9aa0a4, roughness: 0.4, metalness: 0.7 });
  const glowMat = () => new THREE.MeshStandardMaterial({ name: 'Svietidlo difuzor', color: 0xf3efe8, emissive: WARM, emissiveIntensity: 0, roughness: 0.6 });
  const G = new THREE.Group(); G.name = 'Vonkajsie_osvetlenie'; scene.add(G);
  const mesh = (geo, mat, parent = G) => { const m = new THREE.Mesh(geo, mat); m.castShadow = false; m.receiveShadow = true; m.userData.noPick = true; parent.add(m); return m; };
  const spot = (key, p, t, power, angle, penumbra, dist, shadow, glow) => {
    const l = new THREE.SpotLight(WARM, 0, dist, angle, penumbra, 2);
    l.position.fromArray(p); l.target.position.fromArray(t); G.add(l, l.target);
    if (shadow) { l.shadow.mapSize.set(512, 512); l.shadow.bias = -0.0005; l.shadow.normalBias = 0.02; l.shadow.camera.near = 0.05; }
    items[key].push({ light: l, power, glow, shadow });
  };

  // --- prístrešok: LED pásik pod vaznicami, v strede nad autami (os x = -3,40), v spáde 7° od ulice po H4
  {
    const k = 0.1227, yb = z => 2.435 - k * (z - 0.96) - 0.012;     // spodná hrana vaznic
    const z0 = 1.55, z1 = -5.35, L = Math.hypot(z0 - z1, yb(z1) - yb(z0)), zm = (z0 + z1) / 2;
    const g = new THREE.Group(); g.position.set(-3.40, yb(zm) - 0.008, zm); g.rotation.x = Math.atan(k); G.add(g);
    mesh(new THREE.BoxGeometry(0.035, 0.016, L), alu, g);
    const gm = glowMat(); const d = mesh(new THREE.BoxGeometry(0.026, 0.004, L - 0.02), gm, g); d.position.y = -0.009;
    const ra = new THREE.RectAreaLight(WARM, 0, 0.03, L); ra.rotation.x = -Math.PI / 2; ra.position.y = -0.012; g.add(ra);
    items.pristresok.push({ light: ra, power: 90, glow: [gm] });
  }
  // --- valcové stropné svietidlo (terasa, nadstrešenie vchodu)
  const downlight = (key, x, yc, z, power) => {
    const gm = glowMat();
    const b = mesh(new THREE.CylinderGeometry(0.09, 0.09, 0.10, 40), body); b.position.set(x, yc - 0.05, z);
    const ring = mesh(new THREE.CylinderGeometry(0.094, 0.094, 0.012, 40), alu); ring.position.set(x, yc - 0.006, z);
    const d = mesh(new THREE.CircleGeometry(0.06, 32), gm); d.rotation.x = Math.PI / 2; d.position.set(x, yc - 0.101, z);
    spot(key, [x, yc - 0.11, z], [x, -0.3, z], power, 0.62, 0.65, 9, true, [gm]);
  };
  // terasa 7,26 × 3,36 m, podhľad +2,399: svietidlá v štvrtinách dĺžky, v strede hĺbky
  for (const x of [7.26 / 4, 7.26 * 3 / 4]) downlight('terasa', x, 2.399, -9.73, 11);
  // nadstrešenie vstupu, podhľad +2,610: nad vchodovými (os 7,29) a technickými dverami (os 10,14);
  // pôvodné nerezové bodovky z Blendera sa skryjú
  root.traverse(o => { if (/^Nadstresenie_svetlo/.test(o.name)) o.visible = false; });
  for (const x of [7.29, 10.14]) downlight('vchody', x, 2.610, 0.55, 16);

  // --- rohové svietidlá: hranol 100 × 100 × 220 mm na rohu, dve svetelné plochy dole, svieti pozdĺž oboch stien
  const corner = (cx, cz, sx, sz, y = 2.25) => {      // sx, sz = smer von z rohu (±1)
    const gm = glowMat();
    const b = mesh(new THREE.BoxGeometry(0.10, 0.22, 0.10), body); b.position.set(cx + sx * 0.05, y, cz + sz * 0.05);
    const d = mesh(new THREE.PlaneGeometry(0.08, 0.08), gm); d.rotation.x = Math.PI / 2; d.position.set(cx + sx * 0.05, y - 0.111, cz + sz * 0.05);
    const p = [cx + sx * 0.05, y - 0.12, cz + sz * 0.05];
    // pozdĺž steny v osi x (smer -sx) a pozdĺž steny v osi z (smer -sz), mierne von na chodník
    spot('rohy', p, [cx - sx * 5.5, -0.35, cz + sz * 0.9], 20, 0.55, 0.8, 14, false, [gm]);
    spot('rohy', p, [cx + sx * 0.9, -0.35, cz - sz * 5.5], 20, 0.55, 0.8, 14, false, [gm]);
  };
  corner(14.90, 0.00, 1, 1);          // roh pri ulici a domčeku
  corner(14.90, -11.40, 1, -1);       // zadný roh pri šatníku
  corner(0.00, 0.00, -1, 1);          // roh pri prístrešku
  corner(0.17, -11.23, -1, -1, 2.20); // roh terasy – na stĺpe terasy

  // --- záhradný domček: prisadené svietidlo pod strechou
  {
    const gm = glowMat();
    const d = mesh(new THREE.CylinderGeometry(0.11, 0.11, 0.05, 32), gm); d.position.set(18.10, 1.575, -0.50);
    const l = new THREE.PointLight(WARM, 0, 5, 2); l.position.set(18.10, 1.50, -0.50); G.add(l);
    items.domcek.push({ light: l, power: 2.2, glow: [gm] });
  }
  refresh();
  return G;
}

export function lightState(){ return state; }
export function setLightGroup(key, on){ state.on[key] = on; refresh(); }
export function setLightAuto(on){ state.auto = on; refresh(); }
export function setDark(dark){ if (dark !== state.dark) { state.dark = dark; refresh(); } }
// ručné zapnutie/vypnutie všetkých (vypne automatiku)
export function setAllLights(on){ state.auto = false; for (const k in state.on) state.on[k] = on; refresh(); }
export const isLit = key => state.on[key] && (!state.auto || state.dark);

function refresh(){
  for (const [key, list] of Object.entries(items)) {
    const lit = isLit(key);
    for (const it of list) {
      it.light.intensity = lit ? it.power : 0;
      if (it.shadow) it.light.castShadow = lit;
      for (const m of it.glow) m.emissiveIntensity = lit ? 3.5 : 0;
    }
  }
}
