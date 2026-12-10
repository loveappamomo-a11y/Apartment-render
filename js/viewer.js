import * as THREE from 'three';
import { OrbitControls } from 'three/addons/controls/OrbitControls.js';
import { RoundedBoxGeometry } from 'three/addons/geometries/RoundedBoxGeometry.js';
import { RoomEnvironment } from 'three/addons/environments/RoomEnvironment.js';
import { EffectComposer } from 'three/addons/postprocessing/EffectComposer.js';
import { RenderPass } from 'three/addons/postprocessing/RenderPass.js';
import { GTAOPass } from 'three/addons/postprocessing/GTAOPass.js';
import { OutputPass } from 'three/addons/postprocessing/OutputPass.js';

/* ============ LAYOUTS (1 unit = 1 foot; x west→east, z north→south) ============ */
const H = 8, EXT = 0.5, INT = 0.35, DOOR_H = 6.8;
const W_ = (sill, head) => ({ type: 'window', sill, head });

const CORE2_INTERIOR = [   // shared by the 2- and 3-bedroom plans
  { a:[0,11],  b:[21,11], t:INT, open:[{ from:8.5, to:11.5, type:'door', hinge:'start', swing:-1 }, { from:15.5, to:18.3, type:'door', hinge:'end', swing:-1 }] },
  { a:[0,15],  b:[21,15], t:INT, open:[{ from:8.5, to:11.5, type:'door', hinge:'start', swing:+1 }] },
  { a:[13,0],  b:[13,11], t:INT, open:[] },
  { a:[13,15], b:[13,30], t:INT, open:[{ from:16, to:18.8, type:'door', hinge:'start', swing:-1 }, { from:22, to:24.8, type:'door', hinge:'start', swing:+1 }] },
  { a:[13,20], b:[21,20], t:INT, open:[] },
  { a:[21,0],  b:[21,11], t:INT, open:[] },
  { a:[21,15], b:[21,30], t:INT, open:[] },
];
const CORE2_FLOORS = [[0,0,13,11,'wood'],[13,0,21,11,'tile'],[0,11,21,15,'wood'],[0,15,13,30,'wood'],[13,15,21,20,'wood'],[13,20,21,30,'tile'],[21,0,40,10,'tile'],[21,10,40,30,'wood']];
const CORE2_LABELS = [['Bedroom 2',"13' × 11'",6.5,5.5],['Bath',"8' × 11'",17,7.5],['Entry','',4.5,13],['Primary Bedroom',"13' × 15'",6.5,21],['Closet','',17,17.5],['Primary Bath',"8' × 10'",16,25.5],['Kitchen',"19' × 10'",30.5,4.5],['Dining','',28.5,14],['Living Room',"19' × 14'",30.5,23]];

const LAYOUTS = {
  '1-bed': { W:30, D:24,
    floors: [[0,0,12,13,'wood'],[0,13,8,24,'tile'],[8,13,12,24,'wood'],[12,0,30,9,'tile'],[12,9,30,24,'wood']],
    walls: [
      { a:[0,0],  b:[30,0],  t:EXT, open:[{ from:3, to:9, ...W_(3,7) }, { from:19, to:23, ...W_(3.6,7) }] },
      { a:[0,24], b:[30,24], t:EXT, open:[{ from:1, to:4, ...W_(5,7) }, { from:8.5, to:11.5, type:'door', hinge:'start', swing:-1 }, { from:14, to:19, ...W_(2,7.2) }, { from:22, to:28, ...W_(0.05,7.2) }] },
      { a:[0,0],  b:[0,24],  t:EXT, open:[] },
      { a:[30,0], b:[30,24], t:EXT, open:[{ from:3, to:7, ...W_(3.6,7) }] },
      { a:[0,13], b:[12,13], t:INT, open:[{ from:8.5, to:11.5, type:'door', hinge:'start', swing:-1 }] },
      { a:[12,0], b:[12,24], t:INT, open:[{ from:15.5, to:22.5, type:'open' }] },
      { a:[8,13], b:[8,24],  t:INT, open:[{ from:18, to:20.8, type:'door', hinge:'end', swing:-1 }] },
    ],
    labels: [['Bedroom',"12' × 13'",6,6.5],['Bath',"8' × 11'",4,18.5],['Entry','',10,18],['Kitchen',"18' × 9'",21,3.5],['Dining','',16.5,12.5],['Living Room',"18' × 15'",24.5,19]],
    furnish: furnish1 },
  '2-bed': { W:40, D:30, floors: CORE2_FLOORS,
    walls: [
      { a:[0,0],  b:[40,0],  t:EXT, open:[{ from:3.5, to:9.5, ...W_(3,7) }, { from:15, to:18, ...W_(5,7) }, { from:31, to:35, ...W_(3.6,7) }] },
      { a:[0,30], b:[40,30], t:EXT, open:[{ from:14.2, to:16.6, ...W_(5,7) }, { from:25, to:37, ...W_(2,7.2) }] },
      { a:[0,0],  b:[0,30],  t:EXT, open:[{ from:11.5, to:14.5, type:'door', hinge:'start', swing:+1 }, { from:17.5, to:25.5, ...W_(3,7) }] },
      { a:[40,0], b:[40,30], t:EXT, open:[{ from:19, to:27, ...W_(0.05,7.2) }] },
      ...CORE2_INTERIOR ],
    labels: CORE2_LABELS, furnish: furnish2 },
  '3-bed': { W:51, D:30, floors: [...CORE2_FLOORS, [40,0,51,16,'wood'], [40,16,51,30,'wood']],
    walls: [
      { a:[0,0],  b:[51,0],  t:EXT, open:[{ from:3.5, to:9.5, ...W_(3,7) }, { from:15, to:18, ...W_(5,7) }, { from:31, to:35, ...W_(3.6,7) }, { from:43, to:49, ...W_(3,7) }] },
      { a:[0,30], b:[51,30], t:EXT, open:[{ from:14.2, to:16.6, ...W_(5,7) }, { from:25, to:37, ...W_(2,7.2) }, { from:46, to:50, ...W_(3,7) }] },
      { a:[0,0],  b:[0,30],  t:EXT, open:[{ from:11.5, to:14.5, type:'door', hinge:'start', swing:+1 }, { from:17.5, to:25.5, ...W_(3,7) }] },
      { a:[51,0], b:[51,30], t:EXT, open:[{ from:7, to:12, ...W_(3.2,7) }] },
      { a:[40,0], b:[40,30], t:INT, open:[{ from:10.5, to:15.5, type:'open' }] },
      { a:[40,16], b:[51,16], t:INT, open:[{ from:41.5, to:44.3, type:'door', hinge:'start', swing:+1 }] },
      ...CORE2_INTERIOR ],
    labels: [...CORE2_LABELS, ['Den',"11' × 16'",45.5,7], ['Bedroom 3',"11' × 14'",45.5,22.5]],
    furnish: furnish3 },
};

/* ============ RENDERER ============ */
const viewer = document.getElementById('viewer');
const statusEl = document.getElementById('status');
const renderer = new THREE.WebGLRenderer({ antialias: true, alpha: true });
renderer.setPixelRatio(Math.min(devicePixelRatio, 2));
renderer.shadowMap.enabled = true;
renderer.shadowMap.type = THREE.PCFSoftShadowMap;
renderer.toneMapping = THREE.NeutralToneMapping;
renderer.toneMappingExposure = 0.98;
renderer.setClearColor(0xffffff, 1);
viewer.prepend(renderer.domElement);

const scene = new THREE.Scene();
// The final pass tone-maps everything, background included; a very bright value lands on pure white.
const BG = new THREE.Color(30, 30, 30);
scene.background = BG;
// soft studio reflections so counters, metal, glass and the TV catch light
const pmrem = new THREE.PMREMGenerator(renderer);
scene.environment = pmrem.fromScene(new RoomEnvironment(), 0.04).texture;
scene.environmentIntensity = 0.35;
scene.add(new THREE.HemisphereLight(0xfff6ea, 0xcfc3b2, 0.85));
const sun = new THREE.DirectionalLight(0xffeccc, 2.6);
sun.position.set(-22, 50, 30); sun.castShadow = true;
sun.shadow.mapSize.set(4096, 4096);
sun.shadow.bias = -0.0004; sun.shadow.normalBias = 0.03;
scene.add(sun);
const fill = new THREE.DirectionalLight(0xffffff, 0.35); fill.position.set(30, 25, -20); scene.add(fill);
const ground = new THREE.Mesh(new THREE.PlaneGeometry(400, 400), new THREE.ShadowMaterial({ opacity: 0.1 }));
ground.rotation.x = -Math.PI / 2; ground.position.y = -0.6; ground.receiveShadow = true; scene.add(ground);

let model = new THREE.Group(); scene.add(model);

/* ============ MATERIALS ============ */
const std = (color, o = {}) => new THREE.MeshStandardMaterial({ color, roughness: 0.8, ...o });
const M = {
  wall: std(0xf6f6f4, { roughness: 0.95 }), wallTop: std(0x2c2d30, { roughness: 0.9 }),
  white: std(0xf7f7f5, { roughness: 0.6 }), fabric: std(0xf0efeb, { roughness: 1 }), linen: std(0xe4e3de, { roughness: 1 }),
  counter: std(0xe9e9e7, { roughness: 0.35 }), porcelain: std(0xffffff, { roughness: 0.25 }), basin: std(0xd9dfe2, { roughness: 0.3 }),
  metal: std(0xb9bcbf, { roughness: 0.3, metalness: 0.7 }), dark: std(0x26272a, { roughness: 0.4 }), rug: std(0xe2e1dc, { roughness: 1 }),
  mirror: std(0xdfe7ea, { roughness: 0.08, metalness: 0.5 }),
  glass: new THREE.MeshStandardMaterial({ color: 0x8fbcd8, roughness: 0.05, metalness: 0.2, transparent: true, opacity: 0.55, depthWrite: false, emissive: 0x16344a, emissiveIntensity: 0.25 }),
  frame: std(0x2f3135, { roughness: 0.5 }),
  plant: std(0x6e9a5a, { roughness: 1, flatShading: true }), slab: std(0xe2dbd0, { roughness: 1 }),
  wood: std(0xb08458, { roughness: 0.55 }), woodDark: std(0x7a5638, { roughness: 0.6 }),
  duvet: std(0xf4efe7, { roughness: 1 }), headboard: std(0xd8ccb9, { roughness: 1 }), shade: std(0xf3e9d8, { roughness: 1, emissive: 0x3a2a10, emissiveIntensity: 0.25 }),
  sofaBlue: std(0x7f93a9, { roughness: 1 }), sofaBlueLt: std(0x95a8bc, { roughness: 1 }),
  sage: std(0x93a487, { roughness: 1 }), sageLt: std(0xa9b89e, { roughness: 1 }),
  cognac: std(0xb5784b, { roughness: 0.7 }), cognacLt: std(0xc58c60, { roughness: 0.7 }),
  clay: std(0xc4876a, { roughness: 1 }), mustard: std(0xd2a548, { roughness: 1 }),
  rugSand: std(0xd9c6a7, { roughness: 1 }), rugBlue: std(0xaebdcd, { roughness: 1 }), rugSage: std(0xbcc8ae, { roughness: 1 }), rugClay: std(0xdbb39b, { roughness: 1 }),
  book1: std(0x3f5f7a), book2: std(0xc4876a), book3: std(0xe0c27a),
};
// a TV screen that reads as a screen: dark glass with a soft reflection
{
  const c = document.createElement('canvas'); c.width = 512; c.height = 288; const g = c.getContext('2d');
  const gr = g.createLinearGradient(0, 0, 512, 288); gr.addColorStop(0, '#0d1520'); gr.addColorStop(1, '#2b4058'); g.fillStyle = gr; g.fillRect(0, 0, 512, 288);
  g.fillStyle = 'rgba(255,255,255,0.08)'; g.beginPath(); g.moveTo(140, 0); g.lineTo(260, 0); g.lineTo(120, 288); g.lineTo(0, 288); g.lineTo(0, 210); g.closePath(); g.fill();
  g.fillStyle = 'rgba(255,255,255,0.05)'; g.beginPath(); g.moveTo(300, 0); g.lineTo(330, 0); g.lineTo(190, 288); g.lineTo(160, 288); g.closePath(); g.fill();
  const t = new THREE.CanvasTexture(c); t.colorSpace = THREE.SRGBColorSpace;
  M.screen = new THREE.MeshStandardMaterial({ map: t, roughness: 0.15, metalness: 0.2, emissive: 0x0e1a26, emissiveIntensity: 0.3 });
}
const LIGHTER = new Map([[M.sofaBlue, M.sofaBlueLt], [M.sage, M.sageLt], [M.cognac, M.cognacLt]]);
let seed = 7;
const rnd = () => (seed = (seed * 16807) % 2147483647) / 2147483647;
function canvasTex(size, draw, feet) {
  const c = document.createElement('canvas'); c.width = c.height = size; draw(c.getContext('2d'), size);
  const t = new THREE.CanvasTexture(c);
  t.wrapS = t.wrapT = THREE.RepeatWrapping; t.colorSpace = THREE.SRGBColorSpace;
  t.anisotropy = renderer.capabilities.getMaxAnisotropy(); t.userData.feet = feet; return t;
}
const woodTex = canvasTex(1024, (g, S) => {          // 8' square, 6" planks
  const rows = 16, ph = S / rows;
  g.fillStyle = '#8f7255'; g.fillRect(0, 0, S, S);
  for (let r = 0; r < rows; r++) {
    let x = -rnd() * 500;
    while (x < S) {
      const len = 260 + rnd() * 420, l = 58 + rnd() * 11, xx = x < 0 ? x + S : x;
      g.fillStyle = `hsl(${30 + rnd() * 6}, ${30 + rnd() * 8}%, ${l}%)`; g.fillRect(xx, r * ph, len, ph); g.fillRect(xx - S, r * ph, len, ph);
      g.fillStyle = 'rgba(70,40,15,0.08)';
      for (let k = 0; k < 6; k++) g.fillRect(xx, r * ph + 4 + rnd() * (ph - 8), len * (0.3 + rnd() * 0.7), 1.2);
      g.fillStyle = 'rgba(0,0,0,0.18)'; g.fillRect(xx, r * ph, 2, ph);
      x += len;
    }
    g.fillStyle = 'rgba(0,0,0,0.16)'; g.fillRect(0, r * ph, S, 2);
  }
}, 8);
const tileTex = canvasTex(512, (g, S) => {          // 4' square, 12"×24" tiles
  const tw = S / 2, th = S / 4;
  g.fillStyle = '#cdc6ba'; g.fillRect(0, 0, S, S);
  for (let r = 0; r < 4; r++) for (let c = -1; c < 3; c++) {
    g.fillStyle = `hsl(38, 20%, ${89 + rnd() * 3}%)`;
    g.fillRect(c * tw + (r % 2 ? tw / 2 : 0) + 2, r * th + 2, tw - 4, th - 4);
  }
}, 4);

// Fine detail maps: near white, so they add texture without shifting the colours.
function detailTex(size, rep, draw) { const t = canvasTex(size, draw); t.repeat.set(rep, rep); return t; }
const weaveTex = detailTex(256, 5, (g, S) => {          // woven fabric
  g.fillStyle = '#f4f4f4'; g.fillRect(0, 0, S, S);
  for (let i = 0; i < S; i += 2) {
    g.fillStyle = `rgba(0,0,0,${0.025 + rnd() * 0.035})`; g.fillRect(0, i, S, 1);
    g.fillStyle = `rgba(255,255,255,${0.04 + rnd() * 0.05})`; g.fillRect(i, 0, 1, S);
  }
  for (let k = 0; k < 900; k++) { g.fillStyle = `rgba(0,0,0,${rnd() * 0.05})`; g.fillRect(rnd() * S, rnd() * S, 2, 2); }
});
const pileTex = detailTex(256, 7, (g, S) => {           // rug pile
  g.fillStyle = '#f2f2f2'; g.fillRect(0, 0, S, S);
  for (let k = 0; k < 5000; k++) { const l = rnd(); g.fillStyle = l > 0.5 ? `rgba(255,255,255,${l * 0.12})` : `rgba(0,0,0,${l * 0.12})`; g.fillRect(rnd() * S, rnd() * S, 2, 2); }
});
const grainTex = detailTex(512, 1, (g, S) => {          // wood grain on furniture
  g.fillStyle = '#ffffff'; g.fillRect(0, 0, S, S);
  for (let k = 0; k < 70; k++) {
    let y = rnd() * S; const a = 0.04 + rnd() * 0.08, f = 0.004 + rnd() * 0.01, ph = rnd() * 6;
    g.strokeStyle = `rgba(90,50,20,${a})`; g.lineWidth = 1 + rnd() * 2.5; g.beginPath();
    for (let x = 0; x <= S; x += 8) { const yy = y + Math.sin(x * f + ph) * 6; x ? g.lineTo(x, yy) : g.moveTo(x, yy); }
    g.stroke();
  }
});
const stoneTex = detailTex(512, 1, (g, S) => {          // quartz counter
  g.fillStyle = '#fbfbfa'; g.fillRect(0, 0, S, S);
  for (let k = 0; k < 2600; k++) { g.fillStyle = `rgba(80,80,85,${0.04 + rnd() * 0.12})`; const r = 0.6 + rnd() * 1.6; g.fillRect(rnd() * S, rnd() * S, r, r); }
  for (let k = 0; k < 4; k++) {
    let x = rnd() * S, y = 0; g.strokeStyle = 'rgba(120,120,128,0.18)'; g.lineWidth = 1 + rnd() * 2; g.beginPath(); g.moveTo(x, y);
    while (y < S) { x += (rnd() - 0.5) * 40; y += 20 + rnd() * 30; g.lineTo(x, y); } g.stroke();
  }
});
const splashTex = canvasTex(256, (g, S) => {             // subway tile, 3"×6"
  g.fillStyle = '#d9d6d0'; g.fillRect(0, 0, S, S);
  const tw = S / 4, th = S / 8;
  for (let r = 0; r < 8; r++) for (let c = -1; c < 5; c++) {
    g.fillStyle = `hsl(40, 12%, ${95 + rnd() * 3}%)`; g.fillRect(c * tw + (r % 2 ? tw / 2 : 0) + 2, r * th + 2, tw - 4, th - 4);
  }
});
for (const k of ['fabric', 'linen', 'duvet', 'headboard', 'sofaBlue', 'sofaBlueLt', 'sage', 'sageLt', 'clay', 'mustard']) { M[k].map = weaveTex; M[k].bumpMap = weaveTex; M[k].bumpScale = 0.6; }
for (const k of ['rug', 'rugSand', 'rugBlue', 'rugSage', 'rugClay']) {
  M[k].map = pileTex; M[k].bumpMap = pileTex; M[k].bumpScale = 1;
  M[k + 'In'] = M[k].clone(); M[k + 'In'].color.lerp(new THREE.Color(0xffffff), 0.45);
}
for (const k of ['wood', 'woodDark']) M[k].map = grainTex;
M.counter.map = stoneTex; M.counter.roughness = 0.22;
M.cognac.roughness = M.cognacLt.roughness = 0.5;            // leather sheen
M.curtain = std(0xf0ebe2, { roughness: 1, map: weaveTex, bumpMap: weaveTex, bumpScale: 0.6 });
M.splash = std(0xffffff, { roughness: 0.3, map: splashTex });
M.leaf = std(0x5f8f4e, { roughness: 0.85, side: THREE.DoubleSide }); M.leafLt = std(0x7aa864, { roughness: 0.85, side: THREE.DoubleSide });
M.soil = std(0x4a3a2c, { roughness: 1 });

/* ============ HELPERS ============ */
function mesh(geo, mat, cast = true) { const m = new THREE.Mesh(geo, mat); m.castShadow = cast; m.receiveShadow = true; return m; }
function rb(w, h, d, mat, r = 0.08) { r = Math.min(r, w / 2 - 0.01, h / 2 - 0.01, d / 2 - 0.01); return mesh(new RoundedBoxGeometry(w, h, d, 3, Math.max(r, 0.005)), mat); }
const box = (w, h, d, mat) => mesh(new THREE.BoxGeometry(w, h, d), mat);
const cyl = (a, b, h, mat, seg = 24) => mesh(new THREE.CylinderGeometry(a, b, h, seg), mat);
function at(o, x, y, z) { o.position.set(x, y, z); return o; }
const FACING = { S: 0, E: Math.PI / 2, N: Math.PI, W: -Math.PI / 2 };
function place(g, x, z, f = 'S') { g.position.set(x, 0, z); g.rotation.y = FACING[f]; model.add(g); return g; }

/* ============ STRUCTURE ============ */
const wallMats = top => [M.wall, M.wall, top ? M.wallTop : M.wall, M.wall, M.wall, M.wall];
function buildWall({ a, b, t, open }) {
  const horiz = a[1] === b[1], fixed = horiz ? a[1] : a[0];
  const s0 = (horiz ? Math.min(a[0], b[0]) : Math.min(a[1], b[1])) - t / 2;
  const s1 = (horiz ? Math.max(a[0], b[0]) : Math.max(a[1], b[1])) + t / 2;
  const thin = horiz ? 'z' : 'x';
  const seg = (sa, sb, y0, y1, mat) => {
    if (sb - sa < 0.001 || y1 - y0 < 0.001) return null;
    const len = sb - sa, mid = (sa + sb) / 2;
    const m = mesh(horiz ? new THREE.BoxGeometry(len, y1 - y0, t) : new THREE.BoxGeometry(t, y1 - y0, len), mat || wallMats(Math.abs(y1 - H) < 1e-6));
    m.position.set(horiz ? mid : fixed, (y0 + y1) / 2, horiz ? fixed : mid); model.add(m);
    if (!mat && y0 === 0) {                                  // baseboard, both faces
      const bt = t + 0.08, bb = mesh(horiz ? new THREE.BoxGeometry(len, 0.35, bt) : new THREE.BoxGeometry(bt, 0.35, len), M.white, false);
      bb.position.set(horiz ? mid : fixed, 0.175, horiz ? fixed : mid); model.add(bb);
    }
    return m;
  };
  const trim = (sa, sb, y0, y1) => { const m = seg(sa, sb, y0, y1, M.white); if (m) { m.scale[thin] = (t + 0.1) / t; m.castShadow = false; } };
  const inward = t === EXT ? (fixed === 0 ? 1 : -1) : 0;
  const curtains = o => {
    const off = fixed + inward * (t / 2 + 0.25), top = Math.min(o.head + 0.45, H - 0.2), h = top - 0.2;
    const put = (obj, along, y) => { obj.position.set(horiz ? along : off, y, horiz ? off : along); if (!horiz) obj.rotation.y = Math.PI / 2; model.add(obj); };
    for (const [end, dir] of [[o.from, -1], [o.to, 1]]) {
      const p = new THREE.Group();
      for (let i = 0; i < 4; i++) { const c = cyl(0.15, 0.15, h, M.curtain, 10); c.position.set((i - 1.5) * 0.24, 0, (i % 2) * 0.1); p.add(c); }
      put(p, end - dir * 0.2, 0.2 + h / 2);
    }
    const rod = cyl(0.04, 0.04, o.to - o.from + 1.6, M.frame, 8); rod.rotation.z = Math.PI / 2;
    const rg = new THREE.Group(); rg.add(rod); put(rg, (o.from + o.to) / 2, top + 0.05);
  };
  let cur = s0;
  for (const o of [...open].sort((p, q) => p.from - q.from)) {
    seg(cur, o.from, 0, H);
    if (o.type === 'window') {
      seg(o.from, o.to, 0, o.sill); seg(o.from, o.to, o.head, H);
      const g = seg(o.from, o.to, o.sill, o.head, M.glass); g.castShadow = false; g.scale[thin] = 0.15;
      const fr = (sa, sb, y0, y1) => { const m = seg(sa, sb, y0, y1, M.frame); if (m) m.scale[thin] = 0.35; };
      fr(o.from, o.to, o.head - 0.12, o.head); fr(o.from, o.to, Math.max(o.sill, 0.01), o.sill + 0.12);
      fr(o.from, o.from + 0.12, o.sill, o.head); fr(o.to - 0.12, o.to, o.sill, o.head);
      const mid = (o.from + o.to) / 2; fr(mid - 0.06, mid + 0.06, o.sill, o.head);
      if (o.sill > 1) { const sl = seg(o.from - 0.2, o.to + 0.2, o.sill - 0.08, o.sill, M.white); sl.scale[thin] = 1.6; }
      if (inward && o.to - o.from >= 3 && o.sill <= 3.6) curtains(o);
    } else if (o.type === 'open') {
      seg(o.from, o.to, 7.2, H);
      trim(o.from - 0.22, o.from, 0.35, 7.2); trim(o.to, o.to + 0.22, 0.35, 7.2); trim(o.from - 0.22, o.to + 0.22, 7.2, 7.42);
    } else {
      seg(o.from, o.to, DOOR_H, H);
      trim(o.from - 0.22, o.from, 0, DOOR_H); trim(o.to, o.to + 0.22, 0, DOOR_H); trim(o.from - 0.22, o.to + 0.22, DOOR_H, DOOR_H + 0.22);
      const w = o.to - o.from, hingeS = o.hinge === 'end' ? o.to : o.from;
      const ang = THREE.MathUtils.degToRad(80), dAlong = Math.cos(ang) * (o.hinge === 'end' ? -1 : 1), dNorm = Math.sin(ang) * o.swing;
      const dx = horiz ? dAlong : dNorm, dz = horiz ? dNorm : dAlong;
      const leaf = box(w - 0.1, DOOR_H - 0.05, 0.13, M.white);
      leaf.position.set((horiz ? hingeS : fixed) + dx * w / 2, DOOR_H / 2, (horiz ? fixed : hingeS) + dz * w / 2);
      leaf.rotation.y = -Math.atan2(dz, dx); model.add(leaf);
      const knob = cyl(0.08, 0.08, 0.35, M.metal, 12); knob.rotation.x = Math.PI / 2;
      knob.position.set(w / 2 - 0.4, 3 - DOOR_H / 2, 0); leaf.add(knob);
    }
    cur = o.to;
  }
  seg(cur, s1, 0, H);
}

/* ============ FURNITURE (built facing +z, origin at floor centre) ============ */
function lamp(g, x, y, z) {
  g.add(at(cyl(0.12, 0.25, 0.1, M.metal), x, y + 0.05, z));
  g.add(at(cyl(0.04, 0.04, 0.9, M.metal, 8), x, y + 0.5, z));
  g.add(at(cyl(0.38, 0.5, 0.7, M.shade), x, y + 1.15, z));
}
function bed(w, l, pillows = 2, accent) {
  accent = accent || (w > 6 ? M.sofaBlue : w > 4.8 ? M.sage : M.clay);
  const g = new THREE.Group();
  g.add(at(rb(w, 0.9, l, M.wood, 0.1), 0, 0.45, 0));
  g.add(at(rb(w - 0.15, 0.75, l - 0.45, M.fabric, 0.2), 0, 1.25, 0.18));
  g.add(at(rb(w + 0.3, 4, 0.35, M.headboard, 0.12), 0, 2, -l / 2 + 0.17));
  const pw = (w - 0.6) / pillows;
  for (let i = 0; i < pillows; i++) g.add(at(rb(pw - 0.15, 0.45, 1.3, M.porcelain, 0.2), -w / 2 + 0.3 + pw * (i + 0.5), 1.78, -l / 2 + 1.15));
  const dl = l * 0.62;
  g.add(at(rb(w + 0.1, 0.3, dl, M.duvet, 0.14), 0, 1.66, l / 2 - dl / 2 + 0.05));
  g.add(at(rb(w + 0.14, 0.34, 0.7, M.duvet, 0.15), 0, 1.7, l / 2 - dl + 0.35));
  g.add(at(rb(w + 0.16, 0.33, 1.6, accent, 0.12), 0, 1.69, l / 2 - 1.1));
  return g;
}
function nightstand() { const g = new THREE.Group(); g.add(at(rb(1.7, 2, 1.4, M.wood), 0, 1, 0)); g.add(at(box(1.3, 0.03, 0.02, M.woodDark), 0, 1.2, 0.71)); lamp(g, 0, 2, -0.1); return g; }
function dresser(w, d = 1.6, h = 2.8) {
  const g = new THREE.Group(); g.add(at(rb(w, h, d, M.white), 0, h / 2, 0));
  const cols = w > 3.5 ? 2 : 1;
  for (let r = 0; r < 3; r++) for (let c = 0; c < cols; c++) g.add(at(box(0.45, 0.06, 0.06, M.metal), cols === 1 ? 0 : (c ? 1 : -1) * w / 4, 0.5 + r * (h - 0.6) / 2.2, d / 2 + 0.02));
  return g;
}
function sofa(w, d = 3.1, mat) {
  mat = mat || (w < 4 ? M.cognac : M.sofaBlue); const lt = LIGHTER.get(mat) || mat;
  const g = new THREE.Group();
  g.add(at(rb(w, 1.25, d, mat, 0.15), 0, 0.75, 0)); legs(g, w, d, 0.2, 0.4, 0.07, M.woodDark);
  g.add(at(rb(w, 1.7, 0.75, mat, 0.2), 0, 1.95, -d / 2 + 0.375));
  for (const s of [-1, 1]) g.add(at(rb(0.65, 2.1, d, mat, 0.22), s * (w / 2 - 0.325), 1.15, 0));
  const n = Math.max(1, Math.round((w - 1.3) / 2.4)), cw = (w - 1.3) / n;
  for (let i = 0; i < n; i++) {
    const x = -w / 2 + 0.65 + cw * (i + 0.5);
    g.add(at(rb(cw - 0.06, 0.45, d - 0.85, lt, 0.18), x, 1.6, 0.35));
    g.add(at(rb(cw - 0.1, 1.3, 0.5, lt, 0.2), x, 2.3, -d / 2 + 0.95));
  }
  if (w >= 4) for (const s of [-1, 1]) { const p = at(rb(1.1, 1.0, 0.35, s < 0 ? M.mustard : M.duvet, 0.15), s * (w / 2 - 1.3), 2.25, -d / 2 + 1.25); p.rotation.z = s * 0.15; g.add(p); }
  return g;
}
function legs(g, w, d, h, inset = 0.15, r = 0.07, mat = M.white) { for (const sx of [-1, 1]) for (const sz of [-1, 1]) g.add(at(cyl(r, r, h, mat, 10), sx * (w / 2 - inset), h / 2, sz * (d / 2 - inset))); }
function coffeeTable(w, d) {
  const g = new THREE.Group();
  g.add(at(rb(w, 0.15, d, M.wood, 0.06), 0, 1.4, 0)); g.add(at(rb(w - 0.4, 0.08, d - 0.4, M.wood, 0.03), 0, 0.45, 0));
  legs(g, w, d, 1.35, 0.2, 0.06, M.woodDark); g.add(at(cyl(0.35, 0.25, 0.4, M.porcelain), w / 4, 1.67, 0));
  g.add(at(box(1.2, 0.12, 0.9, M.book1), -w / 5, 1.54, 0)); g.add(at(box(1.1, 0.1, 0.8, M.book3), -w / 5, 1.65, 0.02)); return g;
}
function tvStand(w) {
  const g = new THREE.Group(), ch = 1.6;
  g.add(at(rb(w, ch - 0.35, 1.4, M.white, 0.05), 0, 0.35 + (ch - 0.35) / 2, 0));
  g.add(at(box(w + 0.05, 0.1, 1.45, M.wood), 0, ch + 0.05, 0));
  for (const x of [-w / 3, 0, w / 3]) g.add(at(box(w / 3 - 0.1, ch - 0.55, 0.02, M.linen), x, 0.35 + (ch - 0.35) / 2, 0.71));
  legs(g, w, 1.4, 0.35, 0.25, 0.06, M.woodDark);
  // TV: thin dark frame, glossy screen, small stand
  const tw = Math.min(w * 0.72, 4.3), th = tw * 0.5625, ty = ch + 0.1 + 0.32 + th / 2;
  g.add(at(box(1.3, 0.04, 0.5, M.frame), 0, ch + 0.12, -0.15));
  g.add(at(box(0.18, 0.3, 0.08, M.frame), 0, ch + 0.28, -0.2));
  g.add(at(box(tw + 0.1, th + 0.1, 0.1, M.frame), 0, ty, -0.2));
  const scr = new THREE.Mesh(new THREE.PlaneGeometry(tw, th), M.screen); scr.position.set(0, ty, -0.145); g.add(scr);
  // a few things on the console
  g.add(at(cyl(0.22, 0.16, 0.7, M.porcelain), w / 2 - 0.5, ch + 0.45, 0.1));
  g.add(at(new THREE.Mesh(new THREE.IcosahedronGeometry(0.35, 0), M.plant), w / 2 - 0.5, ch + 0.95, 0.1));
  g.add(at(box(0.9, 0.14, 0.7, M.book2), -w / 2 + 0.7, ch + 0.17, 0.1)); g.add(at(box(0.8, 0.12, 0.65, M.book1), -w / 2 + 0.7, ch + 0.3, 0.1));
  return g;
}
function chair() { const g = new THREE.Group(); g.add(at(rb(1.5, 0.18, 1.45, M.white, 0.06), 0, 1.5, 0)); g.add(at(rb(1.5, 1.5, 0.15, M.white, 0.06), 0, 2.3, -0.68)); legs(g, 1.5, 1.45, 1.45, 0.12, 0.05); return g; }
function diningTable(w, d, x, z) {
  const g = new THREE.Group();
  g.add(at(rb(w, 0.16, d, M.wood, 0.05), 0, 2.45, 0)); legs(g, w, d, 2.4, 0.3, 0.09, M.woodDark);
  g.add(at(cyl(0.3, 0.22, 0.7, M.porcelain), 0, 2.88, 0)); g.add(at(new THREE.Mesh(new THREE.IcosahedronGeometry(0.5, 0), M.plant), 0, 3.45, 0));
  g.name = 'Dining table'; g.userData.movable = true;
  place(g, x, z);
  const n = Math.round(w / 2.4);
  for (let i = 0; i < n; i++) { const cx = x - w / 2 + (w / n) * (i + 0.5); place(chair(), cx, z - d / 2 - 0.35, 'S'); place(chair(), cx, z + d / 2 + 0.35, 'N'); }
  place(chair(), x - w / 2 - 0.4, z, 'E'); place(chair(), x + w / 2 + 0.4, z, 'W');
}
function counter(w, d = 2.1, o = {}) {
  const g = new THREE.Group(), ov = o.overhang || 0;
  g.add(at(box(w, 2.85, d - 0.15, M.white), 0, 1.5, -0.08)); g.add(at(box(w - 0.1, 0.35, d - 0.4, M.linen), 0, 0.17, -0.2));
  g.add(at(box(w, 0.13, d + ov, M.counter), 0, 3.0, ov / 2));
  if (!ov) { const sp = box(w, 1.7, 0.04, M.splash); sp.castShadow = false; const uv = sp.geometry.attributes.uv; for (let i = 0; i < uv.count; i++) uv.setXY(i, uv.getX(i) * w / 2, uv.getY(i) * 0.85); g.add(at(sp, 0, 3.92, -d / 2 + 0.02)); }
  if (!o.noHandles) for (let x = -w / 2 + 0.75; x < w / 2 - 0.3; x += 1.5) g.add(at(box(0.45, 0.05, 0.05, M.metal), x, 2.55, d / 2 - 0.1));
  return g;
}
function sinkOn(g, x, z) { g.add(at(box(2.3, 0.02, 1.4, M.basin), x, 3.075, z)); g.add(at(cyl(0.06, 0.08, 0.9, M.metal, 10), x, 3.5, z - 0.85)); g.add(at(box(0.08, 0.08, 0.6, M.metal), x, 3.92, z - 0.6)); }
function stoveOn(g, x, z) {
  g.add(at(box(2.5, 0.03, 1.7, M.dark), x, 3.08, z));
  for (const [dx, dz] of [[-0.6, -0.4], [0.6, -0.4], [-0.6, 0.4], [0.6, 0.4]]) { const r = new THREE.Mesh(new THREE.RingGeometry(0.22, 0.3, 24), M.metal); r.rotation.x = -Math.PI / 2; r.position.set(x + dx, 3.1, z + dz); g.add(r); }
}
function fridge() { const g = new THREE.Group(); g.add(at(rb(3, 6.8, 2.6, M.white, 0.06), 0, 3.4, 0)); g.add(at(box(0.03, 6.6, 0.02, M.linen), 0, 3.4, 1.31)); for (const s of [-1, 1]) g.add(at(box(0.08, 2.2, 0.08, M.metal), s * 0.2, 3.8, 1.38)); return g; }
function stool() { const g = new THREE.Group(); g.add(at(cyl(0.6, 0.6, 0.15, M.white), 0, 2.4, 0)); g.add(at(cyl(0.07, 0.07, 2.3, M.metal, 8), 0, 1.15, 0)); g.add(at(cyl(0.4, 0.45, 0.06, M.metal), 0, 0.03, 0)); return g; }
function toilet() {
  const g = new THREE.Group();
  g.add(at(rb(1.65, 1.35, 0.7, M.porcelain, 0.1), 0, 2.15, -0.95));
  const b = at(cyl(0.72, 0.5, 1.35, M.porcelain, 28), 0, 0.68, 0.15); b.scale.z = 1.35; g.add(b);
  const s = at(cyl(0.74, 0.74, 0.08, M.white, 28), 0, 1.4, 0.15); s.scale.z = 1.35; g.add(s); return g;
}
function vanity(w, sinks = 1) {
  const g = new THREE.Group(), d = 1.8;
  g.add(at(rb(w, 2.75, d, M.white, 0.05), 0, 1.38, 0)); g.add(at(box(w + 0.1, 0.12, d + 0.05, M.counter), 0, 2.81, 0));
  for (let i = 0; i < sinks; i++) {
    const x = -w / 2 + (w / sinks) * (i + 0.5);
    const b = at(cyl(0.6, 0.6, 0.02, M.basin, 28), x, 2.88, 0.1); b.scale.z = 0.7; g.add(b);
    g.add(at(cyl(0.05, 0.06, 0.6, M.metal, 10), x, 3.15, -0.6));
    g.add(at(rb(Math.min(2.4, w / sinks - 0.4), 2.6, 0.06, M.mirror, 0.02), x, 4.9, -d / 2 + 0.04));
  }
  return g;
}
function tub(w = 5, d = 2.6) {
  const g = new THREE.Group(), h = 1.75, r = 0.35;
  g.add(at(box(w, 0.4, d, M.porcelain), 0, 0.2, 0));
  for (const s of [-1, 1]) { g.add(at(box(w, h, r, M.porcelain), 0, h / 2, s * (d / 2 - r / 2))); g.add(at(box(r, h, d, M.porcelain), s * (w / 2 - r / 2), h / 2, 0)); }
  g.add(at(box(w - 2 * r, 0.02, d - 2 * r, M.basin), 0, 0.41, 0)); g.add(at(box(0.1, 0.1, 0.5, M.metal), -w / 2 + 0.6, 2.4, -d / 2 + 0.25)); return g;
}
function shower(w, d) {
  const g = new THREE.Group();
  g.add(at(box(w, 0.2, d, M.porcelain), 0, 0.1, 0)); g.add(at(cyl(0.12, 0.12, 0.02, M.metal), 0, 0.21, 0));
  const gl = at(box(w, 6.5, 0.05, M.glass), 0, 3.45, d / 2); gl.castShadow = false; g.add(gl);
  g.add(at(box(0.05, 6.5, 0.05, M.metal), -w / 2, 3.45, d / 2)); g.add(at(cyl(0.3, 0.3, 0.06, M.metal), 0, 6.5, -d / 2 + 0.5)); g.add(at(box(0.06, 0.06, 0.5, M.metal), 0, 6.55, -d / 2 + 0.25)); return g;
}
function rug(w, d, mat = M.rugSand) {
  const g = new THREE.Group(), inner = M[Object.keys(M).find(k => M[k] === mat) + 'In'];
  const r = box(w, 0.04, d, mat); r.castShadow = false; g.add(at(r, 0, 0.03, 0));
  if (inner) { const b = Math.min(w, d) * 0.09; const c = box(w - 2 * b, 0.01, d - 2 * b, inner); c.castShadow = false; g.add(at(c, 0, 0.055, 0)); }
  return g;
}
function plant(s = 1) {
  const g = new THREE.Group(); g.add(at(cyl(0.55 * s, 0.42 * s, 1.1 * s, M.porcelain), 0, 0.55 * s, 0));
  g.add(at(cyl(0.48 * s, 0.48 * s, 0.04, M.soil, 20), 0, 1.06 * s, 0));
  for (let i = 0; i < 16; i++) {
    const len = (0.9 + (i % 4) * 0.22) * s, pv = new THREE.Group();
    pv.rotation.order = 'YXZ'; pv.rotation.y = i * 2.4; pv.rotation.x = -(0.45 + (i % 5) * 0.2);
    const leaf = mesh(new THREE.SphereGeometry(1, 10, 6), i % 3 ? M.leaf : M.leafLt);
    leaf.scale.set(0.2 * s, 0.035 * s, len / 2); leaf.position.z = len / 2; leaf.rotation.z = (i % 2 ? 1 : -1) * 0.3;
    pv.add(leaf); pv.position.y = 1.05 * s; g.add(pv);
  }
  return g;
}
function shelving(w, d = 1.5, h = 6.5) {
  const g = new THREE.Group();
  g.add(at(box(w, h, 0.08, M.white), 0, h / 2, -d / 2 + 0.04));
  for (const s of [-1, 1]) g.add(at(box(0.08, h, d, M.white), s * (w / 2 - 0.04), h / 2, 0));
  for (const y of [0.3, 4.6, 6.4]) g.add(at(box(w, 0.08, d, M.white), 0, y, 0));
  g.add(at(cyl(0.03, 0.03, w - 0.2, M.metal, 8).rotateZ(Math.PI / 2), 0, 4.3, 0));
  let i = 0; for (let x = -w / 2 + 0.4; x < w / 2 - 0.3; x += 0.28) g.add(at(box(0.08, 2.4, d - 0.4, (i++ % 3) ? M.fabric : M.linen), x, 3.0, 0.05));
  return g;
}
function desk(w, d) {
  const g = new THREE.Group();
  g.add(at(rb(w, 0.15, d, M.wood, 0.04), 0, 2.45, 0)); legs(g, w, d, 2.4, 0.15, 0.06, M.frame);
  g.add(at(rb(2.2, 1.3, 0.08, M.dark, 0.03), -0.5, 3.6, -d / 2 + 0.45)); g.add(at(box(0.15, 0.6, 0.15, M.dark), -0.5, 2.8, -d / 2 + 0.45));
  lamp(g, w / 2 - 0.6, 2.52, -d / 2 + 0.5); return g;
}
const bench = () => { const g = new THREE.Group(); g.add(at(rb(5, 1.5, 1.4, M.clay, 0.12), 0, 0.75, 0)); g.name = 'Bench'; g.userData.movable = true; return g; };

// name every piece; loose furniture can be dragged, built-in fixtures stay put
const tag = (n, f, fixed = false) => (...a) => { const g = f(...a); g.name = typeof n === 'function' ? n(...a) : n; g.userData.movable = !fixed; return g; };
bed = tag(w => (w > 6 ? 'King bed' : w > 4.8 ? 'Queen bed' : 'Full bed'), bed);
nightstand = tag('Nightstand', nightstand); dresser = tag('Dresser', dresser);
sofa = tag(w => (w < 4 ? 'Armchair' : 'Sofa'), sofa); coffeeTable = tag('Coffee table', coffeeTable); tvStand = tag('TV stand', tvStand);
chair = tag('Chair', chair); stool = tag('Stool', stool); rug = tag('Rug', rug); plant = tag('Plant', plant); desk = tag('Desk', desk);
counter = tag('Counter', counter, true); fridge = tag('Fridge', fridge, true); toilet = tag('Toilet', toilet, true);
vanity = tag('Vanity', vanity, true); tub = tag('Tub', tub, true); shower = tag('Shower', shower, true); shelving = tag('Shelving', shelving, true);

function furnish1() {
  place(bed(5, 6.8), 3.65, 6.5, 'E'); place(nightstand(), 1.0, 3.0, 'E'); place(nightstand(), 1.0, 10.0, 'E');
  place(dresser(4), 3.5, 12.0, 'N'); place(shelving(4.5, 1.6), 11.0, 3.5, 'W');
  place(tub(5, 2.6), 2.75, 22.45, 'N'); place(vanity(3.2), 1.15, 16.5, 'E'); place(toilet(), 5.5, 14.4, 'S');
  const north = counter(13.55); sinkOn(north, 21 - 22.975, 0.05); stoveOn(north, 26.5 - 22.975, 0.05); place(north, 22.975, 1.3, 'S');
  place(fridge(), 14.5, 1.55, 'S');
  for (const [x0, x1] of [[16.2, 19], [23.2, 25.2], [27.8, 29.75]]) model.add(at(rb(x1 - x0, 2.4, 1.1, M.white, 0.03), (x0 + x1) / 2, 6.0, 0.8));
  model.add(at(rb(2.4, 0.9, 1.7, M.metal, 0.05), 26.5, 6.4, 1.1));
  place(counter(6, 2.6, { overhang: 1, noHandles: true }), 21.5, 5.2, 'S');
  for (const x of [19.5, 21.5, 23.5]) place(stool(), x, 8.1);
  diningTable(4, 3, 16.5, 12.5);
  place(rug(8, 9, M.rugClay), 25.3, 16.5); place(tvStand(6), 29.05, 16.5, 'W'); place(coffeeTable(4, 2.2), 25.3, 16.5, 'W');
  place(sofa(7.5), 21.6, 16.5, 'E'); place(sofa(3.2, 3.0), 17, 21.6, 'N');
  place(plant(1), 29.1, 23.1); place(plant(0.8), 11.3, 13.8);
}
function furnish2() {
  place(bed(5, 6.8), 3.65, 5.5, 'E'); place(nightstand(), 1.0, 1.95, 'E'); place(nightstand(), 1.0, 9.05, 'E');
  place(dresser(4.5), 12.0, 4.5, 'W'); place(rug(4, 6.5, M.rugBlue), 8.4, 5.5);
  place(tub(5, 2.6), 15.7, 1.55, 'S'); place(vanity(3.2), 14.1, 6.5, 'E'); place(toilet(), 19.6, 5.6, 'W');
  place(bed(6.4, 7, 3), 6.5, 26.25, 'N'); place(nightstand(), 2.35, 29.0, 'N'); place(nightstand(), 10.65, 29.0, 'N');
  place(dresser(5.2), 4.2, 16.0, 'S'); place(rug(8.5, 5.5, M.rugSage), 6.5, 21.6); place(bench(), 6.5, 21.9); place(plant(0.9), 12.0, 17.0);
  place(shelving(5.5, 1.4), 17.8, 15.95, 'S'); place(shelving(5.5, 1.4), 17.8, 19.05, 'N');
  place(vanity(4.2, 2), 19.9, 23.0, 'W'); place(shower(3.9, 3.5), 18.8, 28.0, 'N'); place(toilet(), 14.6, 28.5, 'N');
  const north = counter(15.25); sinkOn(north, 33 - 32.125, 0.05); stoveOn(north, 28 - 32.125, 0.05); place(north, 32.125, 1.3, 'S');
  place(counter(5.65), 38.7, 5.17, 'W'); place(fridge(), 22.8, 1.55, 'S');
  for (const [x0, x1] of [[24.5, 26.6], [29.4, 30.6], [35.4, 37.5]]) model.add(at(rb(x1 - x0, 2.4, 1.1, M.white, 0.03), (x0 + x1) / 2, 6.0, 0.8));
  model.add(at(rb(2.4, 0.9, 1.7, M.metal, 0.05), 28, 6.4, 1.1));
  place(counter(7.5, 2.6, { overhang: 1, noHandles: true }), 30.5, 5.9, 'S');
  for (const x of [28.5, 30.5, 32.5]) place(stool(), x, 8.9);
  diningTable(6, 3.4, 28.5, 14.6);
  place(rug(9, 11), 28, 23.2); place(tvStand(6), 21.9, 23.2, 'E'); place(coffeeTable(4.2, 2.3), 28, 23.2, 'E');
  place(sofa(8.5), 33.4, 23.2, 'W'); place(sofa(3.2, 3.0), 27.5, 28.0, 'N');
  place(plant(1.1), 38.8, 28.6); place(plant(0.9), 22.6, 28.6); place(plant(0.8), 20.3, 13.0);
}
function furnish3() {
  furnish2();
  place(desk(5, 2.2), 46, 1.35, 'S'); place(chair(), 46, 3.3, 'N'); place(sofa(6, 3.1, M.sage), 49.2, 9.5, 'W');
  place(shelving(4, 1.2), 48, 15.15, 'N'); place(plant(0.9), 41.2, 1.3);
  place(bed(4.7, 6.7), 47.4, 23, 'W'); place(nightstand(), 50.0, 19.65, 'W'); place(nightstand(), 50.0, 26.35, 'W');
  place(dresser(4), 43.5, 29.0, 'N'); place(rug(4, 6, M.rugClay), 42.6, 23);
}

/* ============ LABELS (HTML overlay: same size on screen at any zoom; drawn into the PNG on export) ============ */
const labelLayer = document.createElement('div'); labelLayer.className = 'rlayer'; labelLayer.setAttribute('aria-hidden', 'true');
renderer.domElement.after(labelLayer);
let labels = [], showLabels = true;
const lv = new THREE.Vector3();
function makeLabels() {
  labelLayer.textContent = '';
  labels = L.labels.map(([name, dims, x, z]) => {
    const el = document.createElement('div'); el.className = 'rl';
    const b = document.createElement('b'); b.textContent = name; el.append(b);
    if (dims) { const s = document.createElement('span'); s.textContent = dims; el.append(s); }
    labelLayer.append(el); return { el, name, dims, x, z };
  });
}
function labelScreen(l, w, h) { lv.set(l.x - L.W / 2, H + 0.6, l.z - L.D / 2).project(camera); return [(lv.x + 1) / 2 * w, (1 - lv.y) / 2 * h]; }
function placeLabels() {
  if (!L) return;
  const w = viewer.clientWidth, h = viewer.clientHeight;
  labelLayer.style.display = showLabels ? '' : 'none';
  for (const l of labels) { const [x, y] = labelScreen(l, w, h); l.el.style.transform = `translate(${x.toFixed(1)}px, ${y.toFixed(1)}px) translate(-50%, -50%)`; }
}
function drawLabels(g, k, w, h) {
  if (!showLabels) return;
  const small = w < 600;
  for (const l of labels) {
    const [x, y] = labelScreen(l, w, h), name = l.name.toUpperCase();
    g.font = `600 ${13 * k}px Geist, Manrope, sans-serif`; const nw = g.measureText(name).width + name.length * 0.6 * k;
    g.font = `500 ${12 * k}px Geist, Manrope, sans-serif`; const dw = l.dims && !small ? g.measureText(l.dims).width : 0;
    const bw = Math.max(nw, dw) + 20 * k, bh = (l.dims && !small ? 40 : 26) * k;
    g.fillStyle = 'rgba(255,255,255,0.96)'; g.strokeStyle = 'rgba(17,17,17,0.18)'; g.lineWidth = k;
    g.beginPath(); g.roundRect(x * k - bw / 2, y * k - bh / 2, bw, bh, 6 * k); g.fill(); g.stroke();
    g.textAlign = 'center'; g.textBaseline = 'middle'; g.fillStyle = '#111111';
    g.font = `600 ${13 * k}px Geist, Manrope, sans-serif`; if ('letterSpacing' in g) g.letterSpacing = `${0.6 * k}px`;
    g.fillText(name, x * k, y * k - (l.dims && !small ? 7 * k : 0));
    if (l.dims && !small) { if ('letterSpacing' in g) g.letterSpacing = '0px'; g.fillStyle = '#3d3d3d'; g.font = `500 ${12 * k}px Geist, Manrope, sans-serif`; g.fillText(l.dims, x * k, y * k + 9 * k); }
  }
  g.textAlign = 'start';
}

/* ============ BUILD A PLAN ============ */
const shared = new Set([...Object.values(M), woodTex, tileTex, weaveTex, pileTex, grainTex, stoneTex, splashTex]);
function disposeModel() {
  model.traverse(o => {
    o.geometry?.dispose();
    for (const m of [o.material].flat()) if (m && !shared.has(m)) { m.map?.dispose(); m.dispose(); }
  });
  scene.remove(model);
}
let L = null;
function build(id) {
  L = LAYOUTS[id];
  if (typeof select === 'function') select(null);
  disposeModel(); model = new THREE.Group(); model.position.set(-L.W / 2, 0, -L.D / 2); scene.add(model);
  seed = 11;
  const slab = box(L.W + EXT, 0.6, L.D + EXT, M.slab); slab.castShadow = false; model.add(at(slab, L.W / 2, -0.3, L.D / 2));
  for (const [x0, z0, x1, z1, kind] of L.floors) {
    const w = x1 - x0, d = z1 - z0, base = kind === 'wood' ? woodTex : tileTex, t = base.clone();
    t.needsUpdate = true; t.repeat.set(w / base.userData.feet, d / base.userData.feet);
    const f = new THREE.Mesh(new THREE.PlaneGeometry(w, d), new THREE.MeshStandardMaterial({ map: t, roughness: kind === 'wood' ? 0.75 : 0.4 }));
    f.rotation.x = -Math.PI / 2; f.position.set(x0 + w / 2, 0.01, z0 + d / 2); f.receiveShadow = true; model.add(f);
  }
  L.walls.forEach(buildWall);
  L.furnish();
  makeLabels();
  const r = Math.max(L.W, L.D) / 2 + 8;
  Object.assign(sun.shadow.camera, { left: -r, right: r, top: r, bottom: -r, near: 1, far: 160 }); sun.shadow.camera.updateProjectionMatrix();
  resetView(); invalidate();
}

/* ============ CAMERA ============ */
const camera = new THREE.OrthographicCamera(-1, 1, 1, -1, 0.1, 1000);
const controls = new OrbitControls(camera, renderer.domElement);
controls.enableDamping = true; controls.minZoom = 0.4; controls.maxZoom = 8; controls.zoomToCursor = true;
controls.maxPolarAngle = THREE.MathUtils.degToRad(85);
// Draw only when something changes: keeps phones cool even with the extra lighting passes.
let dirty = true; const invalidate = () => { dirty = true; };
// While the model moves we draw plain frames; the soft shadow pass runs once it settles.
let movingUntil = 0, needsFull = false;
controls.addEventListener('change', () => { dirty = true; movingUntil = performance.now() + 160; });
// Soft contact shadows in corners and under furniture (ambient occlusion), then tone mapping.
const composer = new EffectComposer(renderer);
composer.addPass(new RenderPass(scene, camera));
const ao = new GTAOPass(scene, camera, 1, 1);
ao.updateGtaoMaterial({ radius: 2.5, distanceExponent: 1.2, thickness: 3, scale: 1.4, samples: 12 });
ao.updatePdMaterial({ lumaPhi: 10, depthPhi: 2, normalPhi: 3, radius: 6, rings: 2, samples: 16 });
ao.blendIntensity = 1;
composer.addPass(ao);
composer.addPass(new OutputPass());
let useComposer = true;
const draw = () => { if (useComposer) composer.render(); else renderer.render(scene, camera); };
const AZ = THREE.MathUtils.degToRad(35), EL = THREE.MathUtils.degToRad(52);
function size() {
  const w = viewer.clientWidth, h = viewer.clientHeight, a = w / h, fh = 24;
  renderer.setSize(w, h, false);
  composer.setPixelRatio(renderer.getPixelRatio()); composer.setSize(w, h);
  Object.assign(camera, { left: -fh * a, right: fh * a, top: fh, bottom: -fh }); camera.updateProjectionMatrix(); invalidate();
}
function resetView() {
  if (!L) return;
  const R = 150; controls.target.set(0, 2, 0);
  camera.position.set(Math.sin(AZ) * Math.cos(EL) * R, Math.sin(EL) * R + 2, Math.cos(AZ) * Math.cos(EL) * R);
  camera.zoom = 1; camera.lookAt(controls.target); camera.updateProjectionMatrix(); camera.updateMatrixWorld();
  const v = new THREE.Vector3(); let a = 1e9, b = -1e9, c = 1e9, d = -1e9;
  for (const x of [-L.W / 2, L.W / 2]) for (const z of [-L.D / 2, L.D / 2]) for (const y of [0, H + 3]) {
    v.set(x, y, z).applyMatrix4(camera.matrixWorldInverse); a = Math.min(a, v.x); b = Math.max(b, v.x); c = Math.min(c, v.y); d = Math.max(d, v.y);
  }
  const padTop = 70 / viewer.clientHeight;   // leave room for the plan name in the corner
  camera.zoom = Math.min(0.9 * (camera.right - camera.left) / (b - a), (0.9 - padTop) * (camera.top - camera.bottom) / (d - c));
  camera.updateProjectionMatrix(); controls.target.y = 2 + (d - c) * padTop * 0.35; controls.update(); invalidate();
}
const ro = new ResizeObserver(() => { size(); }); ro.observe(viewer);
size();
document.getElementById('reset').addEventListener('click', resetView);

/* ============ MOVE FURNITURE ============ */
const ray = new THREE.Raycaster(), ndc = new THREE.Vector2(), floorPlane = new THREE.Plane(new THREE.Vector3(0, 1, 0), 0), hitP = new THREE.Vector3();
const selFill = new THREE.Mesh(new THREE.PlaneGeometry(1, 1), new THREE.MeshBasicMaterial({ color: 0x2346d0, transparent: true, opacity: 0.28, depthWrite: false }));
selFill.rotation.x = -Math.PI / 2;
const selEdge = new THREE.LineLoop(new THREE.BufferGeometry().setFromPoints([[-.5, -.5], [.5, -.5], [.5, .5], [-.5, .5]].map(([x, y]) => new THREE.Vector3(x, y, 0))), new THREE.LineBasicMaterial({ color: 0x2346d0 }));
selFill.add(selEdge);
selFill.visible = false; scene.add(selFill);
const box3 = new THREE.Box3(), v3 = new THREE.Vector3(), c3 = new THREE.Vector3();
let sel = null, drag = null, down = null;
function aim(e) {
  const r = renderer.domElement.getBoundingClientRect();
  ndc.set(((e.clientX - r.left) / r.width) * 2 - 1, -((e.clientY - r.top) / r.height) * 2 + 1);
  ray.setFromCamera(ndc, camera);
}
// Furniture is locked in place: set to true to let visitors drag and rotate it again.
const FURNITURE_MOVABLE = false;
function pick() {
  if (!FURNITURE_MOVABLE) return null;
  for (const h of ray.intersectObject(model, true)) {
    const o = h.object;
    if (o.isSprite || o.isLine || o.material === M.glass) continue;
    let p = o; while (p && p !== model && !p.name) p = p.parent;
    return p && p.userData.movable ? p : null;   // first solid thing hit decides
  }
  return null;
}
function floorPoint() { return ray.ray.intersectPlane(floorPlane, hitP) ? model.worldToLocal(hitP.clone()) : null; }
function markSel() {
  if (!sel) { selFill.visible = false; invalidate(); return; }
  box3.setFromObject(sel); box3.getSize(v3); box3.getCenter(c3);
  selFill.scale.set(v3.x + 0.5, v3.z + 0.5, 1); selFill.position.set(c3.x, 0.06, c3.z); selFill.visible = true; invalidate();
}
function select(o) {
  sel = o; markSel();
  viewer.classList.toggle('has-sel', !!o);
  if (o) document.getElementById('selName').textContent = o.name;
}
function rotateSel(dir = 1) { if (!sel) return; sel.rotation.y += dir * Math.PI / 2; markSel(); }
function clampSel() { sel.position.x = THREE.MathUtils.clamp(sel.position.x, 0.4, L.W - 0.4); sel.position.z = THREE.MathUtils.clamp(sel.position.z, 0.4, L.D - 0.4); }
// listen on the viewer in the capture phase so a furniture drag never reaches the orbit controls
viewer.addEventListener('pointerdown', e => {
  if (e.target !== renderer.domElement || e.button !== 0) return;
  aim(e); const o = pick();
  if (!o) { down = { x: e.clientX, y: e.clientY }; return; }
  e.stopPropagation(); e.preventDefault();
  select(o);
  const p = floorPoint(); if (!p) return;
  drag = { o, dx: o.position.x - p.x, dz: o.position.z - p.z, id: e.pointerId };
  renderer.domElement.setPointerCapture(e.pointerId);
  renderer.domElement.style.cursor = 'grabbing';
}, true);
viewer.addEventListener('pointermove', e => {
  if (e.target !== renderer.domElement) return;
  aim(e);
  if (drag && e.pointerId === drag.id) {
    e.stopPropagation();
    const p = floorPoint(); if (!p) return;
    drag.o.position.x = p.x + drag.dx; drag.o.position.z = p.z + drag.dz; clampSel(); markSel();
  } else if (e.pointerType === 'mouse' && !e.buttons) {
    renderer.domElement.style.cursor = pick() ? 'grab' : '';
  }
}, true);
function endDrag(e) {
  if (drag && e.pointerId === drag.id) {
    e.stopPropagation();
    try { renderer.domElement.releasePointerCapture(e.pointerId); } catch (_) {}
    drag = null; renderer.domElement.style.cursor = 'grab'; return;
  }
  if (down && Math.hypot(e.clientX - down.x, e.clientY - down.y) < 5) select(null);   // a plain click on empty space deselects
  down = null;
}
viewer.addEventListener('pointerup', endDrag, true);
viewer.addEventListener('pointercancel', endDrag, true);
document.getElementById('rotBtn').addEventListener('click', () => rotateSel(1));
document.getElementById('doneBtn').addEventListener('click', () => select(null));
document.getElementById('resetFurn')?.addEventListener('click', () => { const v = { p: camera.position.clone(), t: controls.target.clone(), z: camera.zoom }; build(window.currentPlan().id); camera.position.copy(v.p); controls.target.copy(v.t); camera.zoom = v.z; camera.updateProjectionMatrix(); controls.update(); });
addEventListener('keydown', e => {
  if (!sel || /INPUT|SELECT|TEXTAREA/.test(document.activeElement?.tagName || '')) return;
  const step = e.shiftKey ? 2 : 0.5, k = e.key;
  if (k === 'r' || k === 'R') rotateSel(e.shiftKey ? -1 : 1);
  else if (k === 'Escape') select(null);
  else if (k.startsWith('Arrow')) {
    // nudge relative to the screen: work out which floor direction "up" on screen points
    const fwd = new THREE.Vector3(); camera.getWorldDirection(fwd); fwd.y = 0; fwd.normalize();
    const right = new THREE.Vector3(-fwd.z, 0, fwd.x);
    const d = { ArrowUp: fwd, ArrowDown: fwd.clone().negate(), ArrowRight: right, ArrowLeft: right.clone().negate() }[k];
    sel.position.x += d.x * step; sel.position.z += d.z * step; clampSel(); markSel();
  } else return;
  e.preventDefault();
});

/* ============ DOWNLOAD PNG ============ */
const toastEl = document.getElementById('toast');
let toastT; const toast = m => { toastEl.textContent = m; toastEl.classList.add('on'); clearTimeout(toastT); toastT = setTimeout(() => toastEl.classList.remove('on'), 2600); };
let saver = null; const inClaude = !!(window.claude && window.claude.use);
if (inClaude) window.claude.use('downloads').then(d => { saver = d; }).catch(() => {});
document.getElementById('dl').addEventListener('click', () => {
  const p = window.currentPlan(), oldPR = renderer.getPixelRatio(), w = viewer.clientWidth, h = viewer.clientHeight;
  const maxDim = Math.min(renderer.capabilities.maxTextureSize, 8192);
  renderer.setPixelRatio(Math.max(oldPR, Math.min(3200 / Math.max(w, h), maxDim / w, maxDim / h)));
  const selWas = selFill.visible; selFill.visible = false;
  renderer.setSize(w, h, false); composer.setPixelRatio(renderer.getPixelRatio()); composer.setSize(w, h); draw(); selFill.visible = selWas;
  const src = renderer.domElement, out = document.createElement('canvas'); out.width = src.width; out.height = src.height;
  const g = out.getContext('2d'), k = src.width / w;
  g.fillStyle = '#fff'; g.fillRect(0, 0, out.width, out.height); g.drawImage(src, 0, 0);
  drawLabels(g, k, w, h);
  g.textBaseline = 'top'; g.fillStyle = '#111111'; g.font = `600 ${20 * k}px Geist, Manrope, sans-serif`; g.fillText(`${p.name} · Halden Yards`, 16 * k, 16 * k);
  g.fillStyle = '#666666'; g.font = `400 ${14 * k}px Geist, Manrope, sans-serif`; g.fillText(`${p.layout} · ${p.sqft.toLocaleString('en-US')} sq ft`, 16 * k, 44 * k);
  renderer.setPixelRatio(oldPR); renderer.setSize(w, h, false); composer.setPixelRatio(oldPR); composer.setSize(w, h); invalidate();
  const filename = `${p.name.replace(/\s+/g, '-')}-${p.id}-3D-floor-plan.png`;
  out.toBlob(async blob => {
    if (saver) {
      try { await saver.save({ filename, data: blob }); toast('Image saved'); }
      catch (e) { toast(e && e.code === 'declined' ? 'Download cancelled' : "Downloads aren't available here"); }
    } else if (!inClaude) {
      const a = document.createElement('a'); a.href = URL.createObjectURL(blob); a.download = filename; a.click();
      setTimeout(() => URL.revokeObjectURL(a.href), 2000); toast('Image saved');
    } else toast("Downloads aren't available in this view");
  }, 'image/png');
});

/* ============ START ============ */
addEventListener('plan', e => build(e.detail.id));
build(window.currentPlan().id);
statusEl.remove();
viewer.classList.add('ready');
renderer.setAnimationLoop(() => {
  controls.update();
  const moving = performance.now() < movingUntil;
  if (dirty) { dirty = false; if (moving && useComposer) { renderer.render(scene, camera); needsFull = true; } else draw(); placeLabels(); }
  else if (needsFull && !moving) { needsFull = false; draw(); }
});
// small hook used to render the still images on the page
window.__tc = {
  labels(on) { showLabels = on; invalidate(); },
  transparent(on) { scene.background = on ? null : BG; renderer.setClearColor(0xffffff, on ? 0 : 1); ground.visible = !on; useComposer = !on; invalidate(); },
  view(az, el, zoom, tx, tz) {
    const R = 150, A = THREE.MathUtils.degToRad(az), E = THREE.MathUtils.degToRad(el);
    controls.target.set(tx - L.W / 2, 2, tz - L.D / 2);
    camera.position.set(controls.target.x + Math.sin(A) * Math.cos(E) * R, Math.sin(E) * R + 2, controls.target.z + Math.cos(A) * Math.cos(E) * R);
    camera.zoom = zoom; camera.updateProjectionMatrix(); controls.update(); invalidate();
  },
  ao(on) { useComposer = on; invalidate(); },
  build, resetView,
};
window.__ready = true;
