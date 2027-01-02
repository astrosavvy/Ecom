/* The scroll scene behind /sample5/ and /sample6/. Build both with: bash temp/samples/make.sh
   What differs between the two pages lives in looks.js; the page names its look with <html data-sample>.

   One ribbon runs through the whole page. The four scenes are stacked down the world, STEP units
   apart, and scrolling moves the camera down the ribbon while its tip grows ahead, led by the wax
   seal. The page itself is a sheet at z = 0 that receives shadows; it stops
   above the last scene, where a linen table takes its place. The viewport is always 10 units tall. */
import { LOOKS } from './looks.js';
import * as T from 'three';
import { RoomEnvironment } from 'three/examples/jsm/environments/RoomEnvironment.js';

const root = document.documentElement, sample = root.dataset.sample, look = LOOKS[sample];
const $ = (id) => document.getElementById(id);
const still = matchMedia('(prefers-reduced-motion: reduce)').matches;
const coarse = matchMedia('(pointer: coarse)').matches;
const clamp = (v, a = 0, b = 1) => Math.min(b, Math.max(a, v));
const smooth = (a, b, v) => { const t = clamp((v - a) / (b - a)); return t * t * (3 - 2 * t); };
const lerp = (a, b, t) => a + (b - a) * t;
const back = (t) => 1 + 2.3 * Math.pow(t - 1, 3) + 1.3 * Math.pow(t - 1, 2);
const V = (x = 0, y = 0, z = 0) => new T.Vector3(x, y, z);

const canvas = $('scene');
const renderer = new T.WebGLRenderer({ canvas, alpha: true, antialias: true, powerPreference: 'high-performance' });
renderer.toneMapping = T.NeutralToneMapping;
renderer.toneMappingExposure = .92;
renderer.shadowMap.enabled = true;
renderer.shadowMap.type = T.VSMShadowMap;

const scene = new T.Scene();
const FOV = 32, DIST = 5 / Math.tan((FOV / 2) * Math.PI / 180);
const camera = new T.PerspectiveCamera(FOV, 1, .5, 60);
const pm = new T.PMREMGenerator(renderer);
scene.environment = pm.fromScene(new RoomEnvironment(), .03).texture;
scene.environmentIntensity = .55;
const sun = new T.DirectionalLight('#fff1de', 1.75);
sun.position.set(-7, 9, 15); sun.castShadow = true;
sun.shadow.mapSize.set(1024, 1024);
Object.assign(sun.shadow.camera, { left: -12, right: 12, top: 9, bottom: -9, near: 1, far: 40 });
sun.shadow.radius = 4.5; sun.shadow.blurSamples = 8; sun.shadow.bias = -.0006;
scene.add(sun, sun.target);
const rimLight = new T.DirectionalLight('#ffd7a8', .8); rimLight.position.set(9, 2, 6); scene.add(rimLight);

/* ------------------------------------------------ textures */
function drawn(w, h, paint, color = true) {
  const c = document.createElement('canvas'); c.width = w; c.height = h; paint(c.getContext('2d'), w, h);
  const t = new T.CanvasTexture(c); t.anisotropy = 8; if (color) t.colorSpace = T.SRGBColorSpace; return t;
}
let seed = 7; const rnd = () => ((seed = (seed * 16807) % 2147483647) / 2147483647);
const weave = drawn(512, 512, (c, w, h) => {
  c.fillStyle = '#808080'; c.fillRect(0, 0, w, h);
  for (let i = 0; i < w; i += 4) { const g = 70 + rnd() * 110; c.fillStyle = `rgba(${g},${g},${g},.55)`; c.fillRect(i, 0, 2 + rnd() * 1.6, h); }
  for (let i = 0; i < h; i += 4) { const g = 70 + rnd() * 110; c.fillStyle = `rgba(${g},${g},${g},.55)`; c.fillRect(0, i, w, 2 + rnd() * 1.6); }
  for (let i = 0; i < 5200; i++) { const g = rnd() > .5 ? 255 : 0; c.fillStyle = `rgba(${g},${g},${g},.13)`; c.fillRect(rnd() * w, rnd() * h, 2, 2); }
}, false);
weave.wrapS = weave.wrapT = T.RepeatWrapping;
/* ------------------------------------------------ materials */
const gold = new T.MeshPhysicalMaterial({ color: '#D3A65C', metalness: .92, roughness: .38, envMapIntensity: 2.3, emissive: '#5A3708', emissiveIntensity: .55 });
const satin = new T.MeshPhysicalMaterial({
  color: '#8A0812', roughness: .46, metalness: .12, side: T.DoubleSide, sheen: .35, sheenColor: new T.Color('#d8443c'), sheenRoughness: .4,
  clearcoat: .12, clearcoatRoughness: .5
});
const cast = (o) => { o.traverse((m) => { if (m.isMesh) { m.castShadow = true; m.receiveShadow = true; } }); return o; };
const mesh = (g, m, x = 0, y = 0, z = 0) => { const o = new T.Mesh(g, m); o.position.set(x, y, z); return o; };

/* ------------------------------------------------ ribbon strips */
const ACROSS = 6;
function strip(rows, material = satin) {
  const g = new T.BufferGeometry(), n = (rows + 1) * (ACROSS + 1), idx = [], uv = new Float32Array(n * 2);
  g.setAttribute('position', new T.BufferAttribute(new Float32Array(n * 3), 3));
  for (let i = 0; i <= rows; i++) for (let j = 0; j <= ACROSS; j++) {
    const k = i * (ACROSS + 1) + j; uv[k * 2] = j / ACROSS; uv[k * 2 + 1] = i / 8;
    if (i < rows && j < ACROSS) idx.push(k, k + 1, k + ACROSS + 1, k + 1, k + ACROSS + 2, k + ACROSS + 1);
  }
  g.setAttribute('uv', new T.BufferAttribute(uv, 2)); g.setIndex(idx);
  const m = new T.Mesh(g, material); m.castShadow = m.receiveShadow = true; m.frustumCulled = false; m.rows = rows; return m;
}
const tan = V(), side = V(), nor = V(), at = V();
/* centre(i/rows, out), across(i/rows, tangent, out), width, notch depth at each end */
/* ends, when given, is [depth at the start, depth at the end, rows the cut is spread over] */
function lay(m, centre, across, width, notch = 0, cup = .05, ends) {
  const a = m.geometry.attributes.position, N = m.rows, P = m.pts || (m.pts = Array.from({ length: N + 1 }, () => V()));
  for (let i = 0; i <= N; i++) centre(i / N, P[i]);
  for (let i = 0; i <= N; i++) {
    tan.subVectors(P[Math.min(N, i + 1)], P[Math.max(0, i - 1)]).normalize();
    across(i / N, tan, side); side.addScaledVector(tan, -side.dot(tan)).normalize(); nor.crossVectors(tan, side);
    const end = ends ? (i < ends[2] ? ends[0] * (1 - i / ends[2]) : i > N - ends[2] ? -ends[1] * (1 - (N - i) / ends[2]) : 0) : i < 5 ? (m.joined ? 0 : 1 - i / 5) : i > N - 5 ? (m.tied ? 0 : -(1 - (N - i) / 5)) : 0;
    for (let j = 0; j <= ACROSS; j++) {
      const v = j / ACROSS * 2 - 1, w = typeof width === 'function' ? width(i / N) : width;
      at.copy(P[i]).addScaledVector(side, v * w / 2).addScaledVector(nor, (1 - v * v) * w * cup).addScaledVector(tan, end * (1 - Math.abs(v)) * (ends ? 1 : notch));
      a.setXYZ(i * (ACROSS + 1) + j, at.x, at.y, at.z);
    }
  }
  a.needsUpdate = true; m.geometry.computeVertexNormals();
}
const portion = (m, from, to) => m.geometry.setDrawRange(Math.round(from * m.rows) * ACROSS * 6, Math.max(0, Math.round(to * m.rows) - Math.round(from * m.rows)) * ACROSS * 6);

/* ------------------------------------------------ wax seal: dot of the question, then the seal on the gift */
const loader = new T.TextureLoader();
const photo = (n) => { const t = loader.load(`/media/sample5/${n}.webp`, () => { dirty = true; }); t.colorSpace = T.SRGBColorSpace; t.anisotropy = 8; return t; };
function makeSeal(r = .5) {
  const g = new T.Group(), map = photo('seal'), face = mesh(new T.PlaneGeometry(r * 2.3, r * 2.31), new T.MeshBasicMaterial({ map, transparent: true, alphaTest: .3, toneMapped: false }), 0, 0, r * .13);
  const body = mesh(new T.CylinderGeometry(r * 1.05, r * 1.09, r * .22, 60), gold); body.rotation.x = Math.PI / 2; g.add(cast(body), face); return g;
}
const seal = makeSeal(.5); scene.add(seal);

/* a texture from this pair's own folder; anything loading late asks for a fresh frame */
const art = (n, color = true) => { const t = loader.load(`/media/samples/${n}.webp`, () => { dirty = true; }); if (color) t.colorSpace = T.SRGBColorSpace; t.anisotropy = 8; return t; };
/* printed card stock: the foil map makes only the gold catch the light */
const printed = (n) => { const map = art(`${n}-${look.paper}`), foil = art(`${n}-${look.paper}-foil`, false), P = look.stock; return new T.MeshStandardMaterial({ map, roughnessMap: foil, metalnessMap: foil, roughness: 1, metalness: 1, envMapIntensity: P.shine, color: P.tint, emissive: '#ffffff', emissiveMap: map, emissiveIntensity: P.glow }); };

/* ------------------------------------------------ the pieces: a tortoise, a candle and two printed cards */
/* a small jewellery studio for them to reflect: long soft lights against a warm dark room */
const studio = (() => {
  const s = new T.Scene(), box = (w, h, x, y, z, k, c = '#fff4e2') => { const m = new T.Mesh(new T.PlaneGeometry(w, h), new T.MeshBasicMaterial({ color: new T.Color(c).multiplyScalar(k), side: T.DoubleSide })); m.position.set(x, y, z); m.lookAt(0, 0, 0); s.add(m); };
  s.background = new T.Color('#6d4a35'); box(2.2, 9, -7, 2, 4, 9); box(1.1, 8, 6.5, 1, 5, 6); box(8, 3, 0, 8, 2, 7); box(1.0, 6, 2.2, 0, 9, 3.2); box(9, 5, 0, -7, 2, .9, '#e9b98c'); box(4, 4, 0, 1, -8, 2.4, '#ffd9b0');
  return pm.fromScene(s, .012).texture;
})();
const polished = new T.MeshPhysicalMaterial({ color: '#E4BA70', metalness: 1, roughness: .20, envMap: studio, envMapIntensity: .95, emissive: '#4f3608', emissiveIntensity: .40 });
/* a photographed piece, raised into relief so its near parts stand forward when it turns */
const BALL = new T.SphereGeometry(1, 20, 14), unseen = new T.MeshBasicMaterial({ colorWrite: false, depthWrite: false });
function raised(name, ratio, depth, solids) {
  const map = art(name), relief = art(`${name}-relief`, false);
  const m = new T.Mesh(new T.PlaneGeometry(1, 1 / ratio, 96, 64), new T.MeshStandardMaterial({ map, alphaTest: .45, side: T.DoubleSide, roughness: .55, metalness: 0, envMapIntensity: .5, emissive: '#ffffff', emissiveMap: map, emissiveIntensity: .42, displacementMap: relief, displacementScale: depth }));
  /* the picture is flat, so unseen solids of its shape cast the shadow */
  const g = new T.Group(), h = 1 / ratio; g.add(m); g.tall = h; g.face = m;
  for (const [x, y, rx, ry, rz] of solids) { const q = mesh(BALL, unseen, x, y * h, rz * .3); q.scale.set(rx, ry * h, rz); q.ghost = true; g.add(q); }
  return g;
}
function giftCard(name) {
  const w = .5, h = .8, q = .045, s = new T.Shape(); s.moveTo(-w + q, -h); s.lineTo(w - q, -h); s.quadraticCurveTo(w, -h, w, -h + q); s.lineTo(w, h - q); s.quadraticCurveTo(w, h, w - q, h); s.lineTo(-w + q, h); s.quadraticCurveTo(-w, h, -w, h - q); s.lineTo(-w, -h + q); s.quadraticCurveTo(-w, -h, -w + q, -h);
  const face = new T.ShapeGeometry(s, 8), p = face.attributes.position, u = face.attributes.uv; for (let i = 0; i < u.count; i++) u.setXY(i, p.getX(i) + .5, p.getY(i) / 1.6 + .5);
  const g = new T.Group(), face_ = printed(name), back = mesh(face, new T.MeshStandardMaterial({ map: face_.map, color: '#8d8d8d', roughness: .9 }), 0, 0, -.0085); back.rotation.y = Math.PI;
  g.add(mesh(new T.ExtrudeGeometry(s, { depth: .014, bevelEnabled: false, curveSegments: 8 }), polished, 0, 0, -.007), back, mesh(face, face_, 0, 0, .0085));
  return g;
}
/* x, z, heading, size and backward lean of each piece once it rests in the box */
const REST = [{ x: -.50, z: -.02, turn: .10, w: 1.72, lean: .74 }, { x: .84, z: .10, turn: -.10, w: 1.12, lean: .74 }];
const PIECES = [['tortoise', () => raised(look.tortoise, look.tortoiseRatio, .20, [[.05, .02, .34, .40, .24], [-.34, -.05, .13, .14, .12], [.02, -.34, .36, .12, .20]]), 2.95], ['candle', () => raised('candle', 1.5815, .24, [[.19, -.02, .29, .42, .27], [-.24, -.10, .22, .38, .12]]), 2.35], ['why', () => giftCard('why'), 2.3], ['use', () => giftCard('use'), 2.3]];
const items = PIECES.map(([, make, width]) => { const g = cast(make()); g.width = width; scene.add(g); if (g.face) { g.face.castShadow = false; g.traverse((o) => { if (o.ghost) o.receiveShadow = false; }); } return g; });
/* the soft dark line where a thing meets the cloth */
const TOUCH = drawn(256, 128, (c, w, h) => { const g = c.createRadialGradient(w / 2, h / 2, 4, w / 2, h / 2, w / 2); g.addColorStop(0, '#fff'); g.addColorStop(.45, '#8a8a8a'); g.addColorStop(1, '#000'); c.fillStyle = '#000'; c.fillRect(0, 0, w, h); c.setTransform(1, 0, 0, h / w, 0, h / 4); c.fillStyle = g; c.fillRect(0, -h, w, w * 2); }, false);
/* the candle is lit while it stands on the table */
const flame = new T.Group(), glowing = (w, h, paint) => new T.Mesh(new T.PlaneGeometry(w, h), new T.MeshBasicMaterial({ map: drawn(128, 256, paint), transparent: true, blending: T.AdditiveBlending, depthWrite: false, toneMapped: false }));
const tongue = glowing(.085, .19, (c, w, h) => { c.fillStyle = '#000'; c.fillRect(0, 0, w, h); const shape = (k, y) => { c.beginPath(); c.moveTo(w / 2, h * y); c.bezierCurveTo(w / 2 + w * .12 * k, h * (y + .25 * k), w / 2 + w * .36 * k, h * .68, w / 2, h * .93); c.bezierCurveTo(w / 2 - w * .36 * k, h * .68, w / 2 - w * .12 * k, h * (y + .25 * k), w / 2, h * y); c.fill(); }; c.shadowColor = '#ff7a1a'; c.shadowBlur = 16; c.fillStyle = '#ff9a2e'; shape(1, .08); c.shadowBlur = 8; c.fillStyle = '#ffd583'; shape(.78, .28); c.fillStyle = '#fff6dc'; shape(.5, .48); });
const halo = glowing(.95, .95, (c, w, h) => { c.scale(1, 2); const g = c.createRadialGradient(w / 2, w / 2, 0, w / 2, w / 2, w / 2); g.addColorStop(0, 'rgba(255,170,80,.55)'); g.addColorStop(.3, 'rgba(255,140,50,.18)'); g.addColorStop(1, 'rgba(0,0,0,0)'); c.fillStyle = '#000'; c.fillRect(0, 0, w, h); c.fillStyle = g; c.fillRect(0, 0, w, h); });
const warm = new T.PointLight('#FFAA55', 0, 7, 1.6); tongue.geometry.translate(0, .085, 0); flame.add(halo, tongue, warm); warm.position.set(0, .12, .25); halo.position.y = .05; flame.position.set(.166, .158, .26); flame.renderOrder = 6; tongue.renderOrder = 7; halo.renderOrder = 6; items[1].add(flame);

/* ------------------------------------------------ three cards, each asking what everyone asks */
const CW = 2.1, CH = 3.36;
function engraved(art) {
  const w = 700, h = 1120;
  const paint = (ink, ground) => (c) => {
    ground(c); c.strokeStyle = c.fillStyle = ink; c.lineCap = c.lineJoin = 'round';
    const line = (k, f) => { c.lineWidth = k; c.beginPath(); f(); c.stroke(); };
    const spark = (x, y, r) => { c.beginPath(); for (let i = 0; i < 8; i++) { const a = i * Math.PI / 4 - Math.PI / 2, q = i % 2 ? r * .17 : r; c[i ? 'lineTo' : 'moveTo'](x + Math.cos(a) * q, y + Math.sin(a) * q); } c.closePath(); c.fill(); };
    const ring = (x, y, r, k = 3) => line(k, () => c.arc(x, y, r, 0, 7)), dot = (x, y, r) => { c.beginPath(); c.arc(x, y, r, 0, 7); c.fill(); };
    line(5, () => c.roundRect(34, 34, w - 68, h - 68, 26)); line(2, () => c.roundRect(50, 50, w - 100, h - 100, 16));
    for (const [x, y, a] of [[50, 50, 0], [w - 50, 50, 1], [w - 50, h - 50, 2], [50, h - 50, 3]]) { c.save(); c.translate(x, y); c.rotate(a * Math.PI / 2); line(3, () => c.arc(0, 0, 74, 0, Math.PI / 2)); line(2, () => c.arc(0, 0, 60, 0, Math.PI / 2)); spark(38, 38, 15); c.restore(); }
    art(c, { w, h, line, spark, ring, dot });
  };
  const map = drawn(w, h, paint(look.back.ink, (c) => { const g = c.createRadialGradient(w / 2, h * .45, 40, w / 2, h / 2, 720); g.addColorStop(0, look.back.mid); g.addColorStop(1, look.back.edge); c.fillStyle = g; c.fillRect(0, 0, w, h); for (let i = 0; i < 260; i++) { c.fillStyle = `rgba(214,224,255,${rnd() * .4})`; c.fillRect(rnd() * w, rnd() * h, 2, 2); } }));
  const foil = drawn(w, h, paint('rgb(0,70,255)', (c) => { c.fillStyle = 'rgb(0,175,0)'; c.fillRect(0, 0, w, h); }), false);
  return new T.MeshStandardMaterial({ map, roughnessMap: foil, metalnessMap: foil, roughness: 1, metalness: 1, envMapIntensity: 2.1, emissive: '#ffffff', emissiveMap: map, emissiveIntensity: .30 });
}
const BACK = (c, { w, h, line, spark, ring }) => { const x = w / 2, y = h / 2; for (let i = 0; i < 6; i++) ring(x, y, 70 + i * 40, i % 2 ? 2 : 4); for (let i = 0; i < 24; i++) { const a = i * Math.PI / 12; line(2, () => { c.moveTo(x + Math.cos(a) * 70, y + Math.sin(a) * 70); c.lineTo(x + Math.cos(a) * 270, y + Math.sin(a) * 270); }); } spark(x, y, 60); spark(x, 190, 34); spark(x, h - 190, 34); };
const cardBack = engraved(BACK);
const cards = ['ask-like', 'ask-everything', 'ask-feel'].map((name) => {
  const s = new T.Shape(), r = .15, w = CW / 2, h = CH / 2; s.moveTo(-w + r, -h); s.lineTo(w - r, -h); s.quadraticCurveTo(w, -h, w, -h + r); s.lineTo(w, h - r); s.quadraticCurveTo(w, h, w - r, h); s.lineTo(-w + r, h); s.quadraticCurveTo(-w, h, -w, h - r); s.lineTo(-w, -h + r); s.quadraticCurveTo(-w, -h, -w + r, -h);
  const face = new T.ShapeGeometry(s, 8), p = face.attributes.position, u = face.attributes.uv; for (let i = 0; i < u.count; i++) u.setXY(i, p.getX(i) / CW + .5, p.getY(i) / CH + .5);
  const g = new T.Group(), body = mesh(new T.ExtrudeGeometry(s, { depth: .03, bevelEnabled: false, curveSegments: 8 }), new T.MeshStandardMaterial({ color: '#C79A52', metalness: 1, roughness: .4 }), 0, 0, -.015);
  const back2 = mesh(face, cardBack, 0, 0, -.018); back2.rotation.y = Math.PI; g.add(body, mesh(face, printed(name), 0, 0, .018), back2); scene.add(cast(g)); return g;
});

/* ------------------------------------------------ the box, lid hinged at the back. Its print comes from the look */
const BW = 3, BH = 1.12, TOP = BH / 2 + .075;
const KX = -1.13, KZ = 1.04;
const gift = new T.Group(), hinge = new T.Group(), bow = new T.Group(); scene.add(gift);
(() => {
  const flipped = (t, flip) => { if (flip) { t.wrapS = T.RepeatWrapping; t.repeat.x = -1; } return t; }, B = look.box;
  const press = (n, flip) => {
    if (B.foil) { const t = flipped(photo(n), flip), f = flipped(loader.load(`/media/sample5/${n}-foil.webp`), flip); return new T.MeshStandardMaterial({ map: t, roughnessMap: f, metalnessMap: f, roughness: 1, metalness: .8, emissive: '#ffffff', emissiveMap: t, emissiveIntensity: .16, envMapIntensity: 1 }); }
    const t = flipped(art(n), flip); return new T.MeshStandardMaterial({ map: t, roughness: .52, metalness: .05, emissive: '#ffffff', emissiveMap: t, emissiveIntensity: .26, envMapIntensity: .8 });
  };
  const top = press(B.top), front = press(B.front), sideM = press(B.front, true), board = new T.MeshStandardMaterial({ color: B.board, roughness: .9 }), t = .07, h = BW / 2;
  const slab = (w, y, d, a, b, c, to) => to.add(mesh(new T.BoxGeometry(w, y, d), board, a, b, c));
  slab(BW, t, BW, 0, -BH / 2 + t / 2, 0, gift); slab(BW, BH, t, 0, 0, h - t / 2, gift); slab(BW, BH, t, 0, 0, -h + t / 2, gift); slab(t, BH, BW, h - t / 2, 0, 0, gift); slab(t, BH, BW, -h + t / 2, 0, 0, gift);
  const wall = (m, x, z, r) => { const q = mesh(new T.PlaneGeometry(BW, BH), m, x, 0, z); q.rotation.y = r; gift.add(q); };
  wall(front, 0, h + .003, 0); wall(sideM, h + .003, 0, Math.PI / 2); wall(front, 0, -h - .003, Math.PI); wall(sideM, -h - .003, 0, -Math.PI / 2);
  hinge.position.set(0, BH / 2 + .035, -h); slab(BW + .05, .07, BW + .05, 0, 0, h, hinge);
  const face = mesh(new T.PlaneGeometry(BW + .05, BW + .05), top, 0, .037, h); face.rotation.x = -Math.PI / 2; hinge.add(face);
  /* an envelope fixed inside the lid; the two cards slide down behind its front */
  const back2 = mesh(new T.PlaneGeometry(2.0, 1.16), new T.MeshStandardMaterial({ color: '#4A0A15', roughness: .9 }), 0, -.040, 1.22), frontMap = photo('envelope');
  const pocket = mesh(new T.PlaneGeometry(2.04, 1.326), new T.MeshStandardMaterial({ map: frontMap, alphaTest: .5, roughness: .8, emissive: '#ffffff', emissiveMap: frontMap, emissiveIntensity: .22 }), 0, -.115, 1.30);
  for (const q of [back2, pocket]) { q.rotation.x = Math.PI / 2; hinge.add(q); }
  if (B.line) { const q = new T.LineSegments(new T.EdgesGeometry(new T.PlaneGeometry(BW - .4, BW - .4)), new T.LineBasicMaterial({ color: B.line })); q.rotation.x = Math.PI / 2; q.position.set(0, -.038, h); hinge.add(q); }
  cast(gift); cast(hinge); gift.add(hinge);
})();
/* Tied off-centre (KX, KZ) so the name on the lid stays readable */
/* One ribbon goes the whole way round. Its route over the box, in the box's own space: across the lid, down, under and up,
   back to the knot, then the same again front to back. Stored as even steps with the way the surface faces at each. */
const ROUTE = (() => {
  const hx = BW / 2 + .03, hz = BW / 2 + .03, yt = TOP, yb = -BH / 2 - .005, N = [V(0, 1, 0), V(-1, 0, 0), V(0, -1, 0), V(1, 0, 0), V(0, 0, -1), V(0, 0, 1)], [U, L, D, R, B, F] = N, raw = [];
  const go = (a, b, n, layer, sag) => { const k = Math.ceil(a.distanceTo(b) / .05); for (let i = 0; i <= k; i++) raw.push({ p: a.clone().lerp(b, i / k), n: n.clone(), layer, sag: sag * Math.sin(i / k * Math.PI) }); };
  const corner = (c, n, m, layer) => { for (let i = 1; i < 7; i++) raw.push({ p: c.clone(), n: n.clone().lerp(m, i / 7).normalize(), layer, sag: 0 }); };
  const a = V(hx, yt, KZ), b = V(-hx, yt, KZ), c = V(-hx, yb, KZ), d = V(hx, yb, KZ), k = V(KX, yt, KZ), q = .15;
  go(a, b, U, .010, .8); corner(b, U, L, .010); go(b, c, L, .010, 1); corner(c, L, D, .010); go(c, d, D, .006, 0); corner(d, D, R, .010); go(d, a, R, .012, 1); corner(a, R, U, .016); go(a, V(KX + q, yt, KZ), U, .018, .8);
  for (let i = 1; i < 10; i++) { const t = i / 10 * Math.PI / 2; raw.push({ p: V(KX + q - Math.sin(t) * q, yt, KZ - q + Math.cos(t) * q), n: U.clone(), layer: .024, sag: 0 }); }
  const e = V(KX, yt, -hz), g = V(KX, yb, -hz), h = V(KX, yb, hz), j = V(KX, yt, hz);
  go(V(KX, yt, KZ - q), e, U, .024, .8); corner(e, U, B, .024); go(e, g, B, .020, 1); corner(g, B, D, .020); go(g, h, D, .012, 0); corner(h, D, F, .020); go(h, j, F, .022, 1); corner(j, F, U, .026); go(j, k, U, .030, .2);
  let s = 0; raw.forEach((o, i) => { if (i) s += Math.max(.004, o.p.clone().addScaledVector(o.n, .03).distanceTo(raw[i - 1].p.clone().addScaledVector(raw[i - 1].n, .03))); o.s = s; });
  const STEP_ = .02, out = []; let i = 0;
  for (let x = 0; x <= s; x += STEP_) { while (i < raw.length - 2 && raw[i + 1].s < x) i++; const A = raw[i], Z = raw[i + 1], f = clamp((x - A.s) / (Z.s - A.s)); out.push({ p: A.p.clone().lerp(Z.p, f), n: A.n.clone().lerp(Z.n, f).normalize(), layer: lerp(A.layer, Z.layer, f), sag: lerp(A.sag, Z.sag, f) }); }
  const at = (y, test) => raw.find((o) => test(o)).s;
  return { out, step: STEP_, length: s, knot: hx - KX, under: [[raw.find((o) => o.n.y < -.9).s, 3.1], [raw.filter((o) => o.n.y < -.9 && Math.abs(o.p.x - KX) < .01)[0].s, 3.1]] };
})();
/* the bow is pulled out of the knot: two loops, and two tails that hang over the front edge */
const loops = [-1, 1].map((s) => { const m = strip(72); m.s = s; bow.add(m); return m; }), tails = [-1, 1].map((s) => { const m = strip(56); m.s = s; gift.add(m); return m; });
bow.position.set(KX, TOP + .02, KZ); bow.rotation.y = -.35; bow.scale.setScalar(.74); gift.add(bow);
let bowKey = -1;
/* undo runs 0 to 1 and draws both loops and tails back into the knot */
function tieBow(t, undo = 0) {
  if (undo >= 1) t = 0; const key = t + undo * 100; bow.visible = t > 0; tails.forEach((m) => { m.visible = t > 0; }); if (t <= 0 || Math.abs(key - bowKey) < 1e-5) return; bowKey = key;
  loops.forEach((m) => {
    const s = m.s, x = Math.max(0, t - (s < 0 ? 0 : .07)), pull = Math.max(.02, (1 - Math.exp(-9 * x) * Math.cos(10 * x)) * (1 - undo)), flop = .36 + .42 * Math.exp(-5 * x) * Math.cos(9 * x);
    lay(m, (q, o) => { const a = q * Math.PI * 2, c = (1 - Math.cos(a)) / 2; o.set(s * 1.05 * pull * Math.pow(c, .8), .07 + flop * c * Math.min(1, pull) - .27 * Math.sin(a) * (.35 + .65 * c) * Math.min(1, pull), .05 * s + .10 * c * s); }, (q, n, o) => o.set(.18 * s, .10, 1), (q) => (.20 + .36 * Math.pow(Math.sin(q * Math.PI), .7)) * lerp(.45, 1, Math.min(1, pull)), 0, .06);
  });
  tails.forEach((m) => {
    const s = m.s, x = Math.max(0, t - .05), out = clamp(1 - Math.pow(1 - clamp(x / .34), 2)) * (1 - undo), len = (s < 0 ? 1.22 : 1.38) * out + .02, swing = .55 * Math.exp(-5 * x) * Math.abs(Math.cos(9 * x)), dx = s < 0 ? -.34 : .58, edge = (BW / 2 + .055 - KZ), run = edge * Math.hypot(1, dx), N = V(0, 1, 0), F = V(0, 0, 1), b = .07;
    const place = (d, o) => { if (d < run - b) { const f = d / run; return o.set(KX + edge * dx * f, TOP + .05 + .05 * Math.sin(f * Math.PI), KZ + edge * f); } const e = d - run + b, bend = clamp(e / (2 * b)), a = bend * Math.PI / 2, fall = Math.max(0, e - 2 * b); return o.set(KX + edge * dx * (1 + .30 * e), TOP + .05 - b * (1 - Math.cos(a)) - fall * (1 - swing * .4), KZ + edge - b + b * Math.sin(a) * 1.4 + fall * (swing + .05)); };
    lay(m, (q, o) => place(q * len, o), (q, n, o) => { o.copy(N).lerp(F, smooth(run - b, run + b, q * len)); o.cross(n); }, (q) => .17 + .11 * q, .16, .05);
  });
}
/* shredded paper: very thin strips that arch off the floor and lie across one another, each crinkled and bent its own way.
   The ones underneath are a shade deeper, which gives the little heap its depth */
(() => {
  const side_ = 10, each = side_ * side_ / 4, q = new T.Object3D(), c_ = new T.Color(), tint = look.shred.map((c) => new T.Color(c)), paper = new T.MeshStandardMaterial({ side: T.DoubleSide, roughness: .9, envMapIntensity: 1.5 }), dim = new T.MeshBasicMaterial({ color: '#3A1C10', transparent: true, opacity: .20, depthWrite: false, side: T.DoubleSide });
  const spot = (k) => ((k + rnd()) / side_ - .5) * 2.5, cells = Array.from({ length: side_ * side_ }, (_, i) => i).sort(() => rnd() - .5);
  for (const [bend, curl, arch, folds] of [[.20, .03, .10, 34], [-.26, .09, .15, 29], [.36, -.07, .12, 38], [-.14, -.12, .19, 31]]) {
    const g = new T.PlaneGeometry(.84, .022, 56, 1), a = g.attributes.position;
    for (let i = 0; i < a.count; i++) { const x = a.getX(i), u = x / .42; a.setXYZ(i, x * (1 - .12 * u * u), a.getY(i) + bend * (u * u - .4) * .5 + curl * Math.sin(u * 2.6), arch * (1 - u * u) * (1 + .5 * u) + .011 * Math.sin(x * folds * 1.5)); }
    g.computeVertexNormals(); const m = new T.InstancedMesh(g, paper, each), under = new T.InstancedMesh(g, dim, each); /* and a faint flat shadow of each on the floor */
    for (let i = 0; i < each; i++) {
      const c = cells.pop(), h = i / each, x = spot(c % side_), z = spot(Math.floor(c / side_)), out = Math.max(Math.abs(x), Math.abs(z));
      q.position.set(x, -.475 + h * .13 * (1 - out * .45), z); q.rotation.set(-Math.PI / 2 + (rnd() - .5) * .5, (rnd() - .5) * .3, rnd() * 6.3);
      q.scale.set(clamp((1.40 - out) / .46, .25, .60 + rnd() * .5), 1, .6 + rnd() * .6); q.updateMatrix(); m.setMatrixAt(i, q.matrix); m.setColorAt(i, c_.copy(tint[Math.floor(rnd() * tint.length)]).multiplyScalar(.62 + .38 * h));
      q.position.set(x + .035, -.484, z + .03); q.rotation.x = -Math.PI / 2; q.rotation.y = 0; q.scale.y = 1.9; q.scale.z = .01; q.updateMatrix(); under.setMatrixAt(i, q.matrix);
    }
    m.receiveShadow = true; gift.add(under, m);
  }
})();

/* ------------------------------------------------ the sheet, and the table the last two scenes are set on */
const paperShadow = new T.ShadowMaterial({ color: '#3A1610', opacity: .2 });
/* these shadows make a caster of anything that receives one. Once the table is in view the page must not shade it */
const noShade = new T.MeshDepthMaterial({ depthPacking: T.RGBADepthPacking }); noShade.onBeforeCompile = (sh) => { sh.vertexShader = sh.vertexShader.replace('#include <clipping_planes_vertex>', 'gl_Position = vec4(2., 2., 2., 1.);'); };
const sheet = mesh(new T.PlaneGeometry(1, 1), paperShadow); sheet.receiveShadow = true; sheet.renderOrder = -1; scene.add(sheet);
/* Invisible, but anything lying behind the page is hidden by it except through the opening */
const cover = mesh(sheet.geometry, new T.MeshBasicMaterial({ colorWrite: false, polygonOffset: true, polygonOffsetFactor: 1, polygonOffsetUnits: 1 })); cover.renderOrder = -2; scene.add(cover);
/* We look down at the table from about 45 degrees. TILT turns its surface to us, and the box rests on it at the same angle */
const TILT = .80, UP = V(0, Math.cos(TILT), Math.sin(TILT)), FWD = V(0, -Math.sin(TILT), Math.cos(TILT)), YAW = .32;
const table = new T.Group(); table.rotation.x = TILT; scene.add(table);
const cloth = (() => { const map = art('linen'); map.wrapS = map.wrapT = T.RepeatWrapping; map.repeat.set(11, 11); return new T.MeshLambertMaterial({ map }); })(); /* covers the whole screen, so it is kept cheap to draw */
const top_ = mesh(new T.PlaneGeometry(44, 44), cloth); top_.rotation.x = -Math.PI / 2; top_.receiveShadow = true; cloth.depthWrite = false; top_.renderOrder = -1.5; table.add(top_);
const touches = [0, 1].map(() => { const m = mesh(new T.PlaneGeometry(1, 1), new T.MeshBasicMaterial({ color: '#2A140E', alphaMap: TOUCH, transparent: true, opacity: .55, depthWrite: false }), 0, .008); m.rotation.x = -Math.PI / 2; m.renderOrder = 1; table.add(m); return m; });
/* daylight from a window out of sight, and the branch outside it stirring */
const shade = ['window', 'leaves'].map((n, i) => { const t = art(n, false), m = mesh(new T.PlaneGeometry(1, .75), new T.MeshBasicMaterial({ alphaMap: t, transparent: true, depthWrite: false, toneMapped: false }), 0, .012 + i * .006); m.rotation.x = -Math.PI / 2; m.renderOrder = 1 + i; table.add(m); return m; });

/* ------------------------------------------------ the ribbon: one length, laid once, uncovered as you go */
const reveal = { tip: { value: 0 }, head: { value: -5 } };
const uncover = (sh) => {
  sh.uniforms.uTip = reveal.tip; sh.uniforms.uHead = reveal.head;
  sh.vertexShader = sh.vertexShader.replace('#include <common>', '#include <common>\nattribute vec3 along; varying vec3 vAlong;').replace('#include <begin_vertex>', '#include <begin_vertex>\nvAlong = along;');
  sh.fragmentShader = sh.fragmentShader.replace('#include <common>', '#include <common>\nvarying vec3 vAlong; uniform float uTip, uHead;')
    .replace('#include <clipping_planes_fragment>', '#include <clipping_planes_fragment>\nfloat fork = (1. - abs(vAlong.y)) * vAlong.z * .45; if (vAlong.x > uTip - fork || vAlong.x < uHead + fork) discard;');
};
const ribbonMat = satin.clone(); ribbonMat.onBeforeCompile = uncover;
const ribbonDepth = new T.MeshDepthMaterial({ depthPacking: T.RGBADepthPacking, side: T.DoubleSide }); ribbonDepth.onBeforeCompile = uncover;
const ROWS = 1300, ribbon = strip(ROWS, ribbonMat); ribbon.customDepthMaterial = ribbonDepth; scene.add(ribbon);
ribbon.geometry.setAttribute('along', new T.BufferAttribute(new Float32Array((ROWS + 1) * (ACROSS + 1) * 3), 3));

/* ------------------------------------------------ layout */
const STEP = 12;
let W, H, asp, wide, HX, win, spots, deck, path, LEN, JOIN, rests, gap, mark, first, dirty = true;
const sealSpot = V(); /* where the seal lies on the table, seen from where the box will stand */

/* The live length: it hangs from the joint while the box fills, then swings over and runs round the box */
const LEAD = 460, SEG = 14, lead = strip(LEAD, satin); lead.joined = true; scene.add(lead);
lead.curve = new T.CatmullRomCurve3(Array.from({ length: 8 }, () => V()), false, 'centripetal'); lead.curve.arcLengthDivisions = 7 * SEG;
const HOOK = [[2.02, .66, -.16], [1.72, .15, -.03]], LOOK = V(0, 0, 1), edge = V(), from0 = V(), from1 = V(), steady = V(), ride = { p: V(), n: V(), s: V() };
function route(tie, sec) {
  const c = lead.curve, sway = Math.exp(-.55 * sec) * Math.sin(sec * 3.4) * .5;
  lead.fixed.forEach((o, i) => c.points[i].copy(o)); lead.rest.forEach((o, i) => { c.points[i + 3].copy(o); c.points[i + 3].x += sway * (i + 1) * .16; c.points[i + 3].z += sway * (i + 1) * .10; });
  if (tie > 0) {
    /* Hung in front of the page at the depth of the gift, so it falls cleanly on screen; its top end is out of sight */
    const e = HOOK.map(([x, y, z]) => V(x, TOP + y, KZ + z).applyMatrix4(gift.matrixWorld)), a = e[0], y0 = -3 * STEP, seen_ = DIST / (DIST - a.z), ax = a.x * seen_, ay = (a.y - y0) * seen_, z0 = lerp(.9, a.z, .72), sx = lead.fixed[1].x; e.push(V(BW / 2 + .03, TOP + .012, KZ).applyMatrix4(gift.matrixWorld));
    const hang = [-.25, 0, .26, .52, .78].map((u) => { const z = lerp(z0, a.z, clamp(u)), k = (DIST - z) / DIST; return V(lerp(sx, ax, smooth(0, 1.1, u)) * k, y0 + lerp(6.0, ay, u) * k, z); });
    [...hang, ...e].forEach((o, i) => c.points[i].lerp(o, tie));
  }
  c.needsUpdate = true; const l = c.getLengths(); lead.skip = l[SEG]; lead.total = l[l.length - 1]; lead.span = lead.total - lead.skip; lead.hang = l[SEG * 5] - lead.skip;
}
const along = (l, out) => l <= JOIN ? path.getPointAt(clamp(l / LEN), out) : lead.curve.getPointAt(clamp((lead.skip + l - JOIN) / lead.total), out);
/* d = distance round the box; loose = slack still in it; tip = where the leading end is */
function onBox(d, loose, tip, sec) {
  const R = ROUTE.out, x = clamp(d / ROUTE.step, 0, R.length - 1.001), i = Math.floor(x), f = x - i, A = R[i], B = R[i + 1], back_ = Math.max(0, tip - d);
  ride.n.copy(A.n).lerp(B.n, f).normalize();
  const off = lerp(A.layer, B.layer, f) + loose * (lerp(A.sag, B.sag, f) * .085 + (A.n.y < -.5 ? 0 : .20 * Math.exp(-back_ * 2.2) + .07 * Math.exp(-back_ * .7) * (1 + Math.sin(back_ * 5 - sec * 16))));
  ride.p.copy(A.p).lerp(B.p, f).addScaledVector(ride.n, off); return ride;
}
/* from and to are distances from the joint; past lead.span the ribbon is on the box */
function drawLead(from, to, tie, loose, sec) {
  lead.visible = to - from > .06; if (!lead.visible) return;
  const k = gift.scale.x, W_ = .30 * k, sAt = (t) => lerp(from, to, t), tipOn = (to - lead.span) / k;
  edge.set(0, 0, 1).transformDirection(gift.matrixWorld);
  along(JOIN + .001, from0); along(JOIN + .05, from1); from1.sub(from0).normalize(); from0.crossVectors(from1, LOOK).normalize().multiplyScalar(Math.cos(lead.tw)).addScaledVector(LOOK, Math.sin(lead.tw));
  lead.joined = from <= 0; lead.tied = tipOn > ROUTE.length - .3;
  lay(lead, (t, o) => { const q = sAt(t); if (q <= lead.span) along(JOIN + .0001 + q, o); else o.copy(onBox((q - lead.span) / k, loose, tipOn, sec).p).applyMatrix4(gift.matrixWorld); },
    (t, tn, o) => { const q = sAt(t); if (q > lead.span) { o.copy(onBox((q - lead.span) / k, loose, tipOn, sec).n).transformDirection(gift.matrixWorld).cross(tn); return; }
      o.crossVectors(tn, LOOK).normalize().multiplyScalar(Math.cos(lead.tw)).addScaledVector(LOOK, Math.sin(lead.tw)); if (tie > 0) o.lerp(steady.copy(from0).lerp(edge, smooth(.42, .98, q / lead.span)), smooth(.55, 1, tie)); },
    (t) => { const q = sAt(t) / lead.span; return lerp(lead.w, lerp(lead.w * .95, W_, tie), smooth(.2, .95, q)); }, .18, .05);
}

/* Resolution and shadows */
/* a change of resolution makes the picture stop for a moment, so it waits until nothing is moving */
let softer = false, detail = 1, slow = 0, seen = 0, lean = false, tick = 0;
const sharpen = () => { const full = clamp(devicePixelRatio || 1, 1.3, 2); renderer.setPixelRatio(Math.max(1.3, full * detail)); renderer.setSize(W, H, false); };
const pace = (ms) => { if (still || ms > 400) return; seen++; if (ms > 26) slow++; if (seen < 45) return; if (slow > 26) { if (!lean) { lean = true; renderer.shadowMap.autoUpdate = false; } else if (detail === 1 && (devicePixelRatio || 1) > 1.3) softer = true; } seen = slow = 0; };

function layout() {
  W = canvas.clientWidth; H = canvas.clientHeight; asp = W / H; wide = asp > 1.15; HX = 5 * asp;
  sharpen();
  camera.aspect = asp; camera.updateProjectionMatrix();
  const roomy = clamp((HX - 2.3) / 2.4), at = (k) => -k * STEP;

  /* The empty box, and then the question that comes out of it, each fill the space between the header and the words */
  const px_ = (v) => 5 - v / H * 10, words = document.querySelector('.s-ask .say').getBoundingClientRect();
  const T_ = wide ? 4.05 : px_(document.querySelector('.logo').getBoundingClientRect().bottom) / 1.08, F_ = wide ? -4.2 : px_(words.top) + .1, A_ = T_ - F_;
  const bs = Math.min(A_ * .118, HX * (wide ? .138 : .305)), Q = { x: wide ? HX * .50 : .10, s: Math.min(A_ * .124, HX * (wide ? .14 : .36)) }; Q.y = T_ - 3.3 * Q.s;
  const cs = wide ? Math.min(1.12, HX / 8.2) : Math.min(1.1, HX * .47);
  deck = wide ? [[.13, .80, .09], [.42, .35, -.03], [.71, -.10, -.09]].map(([x, y, r]) => ({ x: x * HX, y: y + .35, r, s: cs })) : [-1, 0, 1].map((x) => ({ x: x * Math.min(HX * .52, 2.1), y: 1.48, r: 0, s: cs }));
  win = wide ? { base: -1.45, size: 1.28, x: HX * .44, y: -.10, w: Math.min(HX * .78, 6.4), h: 7.2, d: 6, s: Math.min(1, HX / 7) } : { base: H / W > 1.95 ? -.25 : 0, size: H / W > 1.95 ? 1.22 : 1.02, x: 0, y: 1.42, w: Math.min(HX * 1.74, 6.6), h: 4.9, d: 5, s: Math.min(.95, HX / 3.05) };
  /* where a spot on the screen falls on the table, and how much smaller things are there */
  const base = win.base, cT = Math.cos(TILT), sT = Math.sin(TILT), onTable = (x, y, up = 0) => { const t = (up + base * cT - sT * (1 + DIST)) / (y * cT - DIST * sT); return { p: V(x * t, y * t, DIST * (1 - t)), t }; };
  const k = wide ? Math.min(1.02, HX / 7.9) : Math.min(.98, lerp(Math.min(.61, HX / 3.9), HX * .95 / 4.5, roomy));
  /* the cards lie on the cloth, the tortoise and the candle stand in front of them: x, y of where each rests, its width, its turn */
  spots = (wide ? [[.24, -2.55, 3.2, .10], [.66, -2.15, 2.55, -.06], [.30, 1.75, 2.55, .13], [.63, 2.05, 2.55, -.09]] : [[-.38, -2.4, 2.3, .10], [.46, -2.05, 1.95, -.06], [-.42, 1.15, 2.05, .10], [.44, 1.35, 2.05, -.08]]).map(([x, y, w, turn], i) => {
    const sz = w * (wide ? k : Math.min(1.25, HX / 2.31)), yy = wide || H / W > 1.95 ? y : i < 2 ? y - .38 : y * .98, o = onTable(x * HX, yy, i > 1 ? .10 + i * .02 : 0), q = new T.Quaternion(); if (i > 1) { q.setFromAxisAngle(Xup, TILT - Math.PI / 2).multiply(tilt.setFromAxisAngle(LOOK, turn)); } else q.setFromAxisAngle(Xup, TILT).multiply(tilt.setFromAxisAngle(Yup, turn)).multiply(aim.setFromAxisAngle(Xup, -.66));
    const world = sz * o.t; if (i < 2) { axis.copy(Yup).applyQuaternion(q); o.p.addScaledVector(axis, items[i].tall * world * .485); }
    return { x: x * HX, y: yy + (i < 2 ? sz * .32 : 0), w: sz, seat: o.p.add(V(0, -2 * STEP, 0)), q, world };
  });

  /* x, y, z, twist, width; the mark names where the tip rests in each scene */
  const addT = (x, y, w = .74) => { const o = onTable(x, y, .035); P.push({ p: o.p.add(V(0, at(2), 0)), tw: 0, w: w * o.t * (wide ? 1.05 : lerp(.62, 1, roomy * .6)), flat: 1 }); };
  const P = [], marks = []; const add = (n, x, y, z, tw = 0, w = .74) => P.push({ p: V(x, at(n) + y, z), tw, w: w * lerp(wide ? 1 : .62, 1, wide ? 1 : roomy * .6) }), rest = () => marks.push(P.length - 1);
  for (let i = 0; i <= 13; i++) { const t = i / 13, a = lerp(Math.PI * 1.03, -Math.PI * .30, t); add(0, Q.x + Math.cos(a) * 1.75 * Q.s, Q.y + (1.45 + Math.sin(a) * 1.65) * Q.s, .9 + .4 * Math.sin(t * 4.5), .5 * Math.sin(t * 6 + .6), .98 * Q.s); }
  for (const [x, y, z] of [[.50, -.55, .75], [.14, -1.25, .8], [.02, -1.95, .95]]) add(0, Q.x + x * Q.s, Q.y + y * Q.s, z, .25, .96 * Q.s);
  rest(); gap = 1.12 * Q.s;
  add(0, Q.x, Q.y - 3.1 * Q.s, 1.1, .1, .9 * Q.s);
  const [a, b, c] = deck, e = CW * cs / 2, f = CH * cs / 2;
  if (wide) {
    add(0, Q.x - .3, -5.4, 1.1, .9); add(1, a.x + e * 1.5, 4.4, .9, 1.4); add(1, a.x - e * 1.1, 2.9, .5, .7); add(1, a.x - e * 1.7, a.y - .2, .5, .2); add(1, a.x, a.y - f * .5, .45, 0);
    add(1, b.x, b.y - f * .1, .45, 0); add(1, c.x, c.y + f * .3, .45, 0); add(1, c.x + e * 1.32, c.y - f * .4, .6, .5); add(1, c.x + e * 1.1, c.y - f - 1.25, 1.0, .5); add(1, c.x - e * .2, c.y - f - 1.65, 1.0, .1); rest();
    add(1, b.x - e * .4, c.y - f - 1.75, 1.0, .3); add(1, HX * .12, -4.8, 1.0, .9);
    add(2, HX * .50, 5.4, .8, 1.3); addT(HX * 1.02, 4.2); addT(HX * .92, 2.6); addT(HX * .70, 1.2); addT(HX * .44, .55); addT(HX * .16, .35); addT(-HX * .03, -.55); addT(-HX * .05, -2.0); addT(HX * .06, -3.25); addT(HX * .28, -3.85); addT(HX * .50, -3.75); addT(HX * .68, -3.95); rest();
    add(2, HX * .84, -4.6, 2.9, .4); add(2, HX * .86, -6.0, 1.6, .9);
  } else {
    const low = a.y - f - .96;
    add(0, Q.x + HX * .1, -3.2, 1, .8); add(0, HX * .78, -5.4, .8, 1.2); add(1, HX * 1.02, 4.2, .5, .7); add(1, c.x, c.y + f * .15, .4, 0); add(1, 0, b.y - f * .25, .4, 0); add(1, a.x, a.y, .4, 0); add(1, -HX * 1.06, a.y - f * .5, .6, .5); add(1, -HX * .86, low + .25, .9, .6); add(1, -HX * .34, low, 1.0, .2); rest();
    add(1, HX * .2, low - .1, 1, .3); add(1, HX * .95, -2.4, 1, .6); add(1, HX * .9, -4.6, 1, .8); add(1, 0, -5.9, 1, .8);
    add(2, -HX * 1.15, 5.3, .8, .7); addT(-HX * 1.15, 3.2); addT(-HX * .55, 2.2); addT(HX * .15, 1.3); addT(HX * .80, .2); addT(HX * 1.05, -.9); addT(HX * .55, -1.95); addT(-HX * .30, -2.15); addT(-HX * .98, -2.5); addT(-HX * .92, -3.55); addT(-HX * .40, -3.85); rest();
    add(2, HX * .1, -4.6, 2.9, .4); add(2, HX * .7, -6.2, 1.6, .9);
  }
  /* Above the box the fixed length hands over to the live one, which ends up tied round the gift */
  const joint = P.length; add(3, win.x + win.w * .30, 4.8, .9, .6, .44); add(3, win.x + win.w * (wide ? .43 : .42), 3.3, .9, .6, .44);

  const n = P.length; path = new T.CatmullRomCurve3(P.map((q) => q.p), false, 'centripetal'); path.arcLengthDivisions = (n - 1) * 24; path.cacheArcLengths = null; path.needsUpdate = true;
  const len = path.getLengths(); LEN = len[len.length - 1]; JOIN = len[joint * 24];
  lead.fixed = [joint - 1, joint, joint + 1].map((i) => P[i].p.clone()); lead.w = P[joint].w; lead.tw = P[joint].tw;
  lead.rest = [[.50, .10, .9], [.50, -.10, .9], [.47, -.27, 1.0], [.44, -.36, 1.0], [.38, -.34, .9]].map(([x, y, z]) => V(win.x + win.w * x, at(3) + win.y + win.h * y, z));
  ribbon.geometry.setDrawRange(0, Math.min(ROWS, Math.ceil(JOIN / LEN * ROWS) + 1) * ACROSS * 6);
  route(0, 9); rests = marks.map((m) => len[m * 24]).concat(JOIN + lead.hang);
  const point = V(), look = V(0, 0, 1), mix = (t, key) => { const q = Math.min(n - 1.0001, t * (n - 1)), i = Math.floor(q), g = q - i, h = g * g * (3 - 2 * g); return lerp(P[i][key] || 0, P[i + 1][key] || 0, h); };
  const TT = Array.from({ length: ROWS + 1 }, (_, i) => path.getUtoTmapping(i / ROWS)), row = (t) => Math.round(t * ROWS);
  lay(ribbon, (t, o) => { path.getPoint(TT[row(t)], point); o.copy(point); }, (t, tn, o) => { const w = mix(TT[row(t)], 'tw'), fl = mix(TT[row(t)], 'flat'); look.set(0, 0, 1).lerp(UP, fl).normalize(); o.crossVectors(tn, look).normalize().multiplyScalar(Math.cos(w)).addScaledVector(look, Math.sin(w)); }, (t) => mix(TT[row(t)], 'w'));
  mark = Array.from({ length: LEAD + 1 }, (_, i) => { const t = path.getUtoTmapping(i / LEAD * rests[0] / LEN), o = { p: path.getPoint(t), w: mix(t, 'w'), tw: mix(t, 'tw') }; return o; });
  /* it leaves downwards, or sideways on a tall screen where the words are underneath; the seal waits clear of both */
  first = { x: Q.x, y: F_ + (A_ - 5.9 * bs) / 2 + 1.75 * bs, z: 2.7 * bs + .2, s: bs, lift: 1.05 * bs };
  sealSpot.copy(path.getPointAt(Math.min(1, (rests[2] + gap) / LEN))).sub(V(win.x, at(2) + win.base, -1));
  const g = ribbon.geometry.attributes.along; for (let i = 0; i <= ROWS; i++) for (let j = 0; j <= ACROSS; j++) g.setXYZ(i * (ACROSS + 1) + j, i / ROWS * LEN, j / ACROSS * 2 - 1, mix(TT[i], 'w')); g.needsUpdate = true;

  const edge_ = at(2) + 5.7; sheet.geometry.dispose(); sheet.geometry = cover.geometry = new T.PlaneGeometry(80, 24 - edge_).translate(0, (24 + edge_) / 2, 0);
  table.position.set(win.x, at(2) + win.base, -1);
  spots.slice(0, 2).forEach((o, i) => { const m = touches[i]; tmp.copy(o.seat).addScaledVector(axis.copy(Yup).applyQuaternion(o.q), -items[i].tall * o.world * .485).sub(table.position); m.position.set(tmp.x + (i ? .05 : .02) * o.world, .01, -tmp.dot(FWD) * -1); m.scale.set(o.world * (i ? 1.02 : 1.08), o.world * .42, 1); });
  shade.forEach((m, i) => { const k_ = wide ? 1 : .62; m.scale.set(25 * k_, 25 * k_, 1); m.position.x = (wide ? -2.4 : .4) + i * .3; m.position.z = wide ? -.4 : .6; });
  dirty = true;
}

/* ------------------------------------------------ frame */
let p = 0, pack = 0, mx = 0, my = 0, px = 0, py = 0, hover = -1, lift = [0, 0, 0, 0];
/* The move from the third tile to the last does everything, on a clock of real seconds so that things fall, land and settle as they would */
const DUR = 5.8, PACE = .88; /* PACE below 1 plays it a little quicker than life */
/* seconds into the move: [lets go, lands] for crystal, bottle and the two cards; then lid, ribbon, bow, seal, giving */
const FALL = [[.98, 1.52], [1.16, 1.70], [1.22, 1.96], [1.42, 2.14]], TOPPLE = .34, LID = [1.98, 2.62], SWING = [2.26, 2.84], ROUND = [2.78, 4.34], TAIL = [3.74, 4.42], CINCH = [4.34, 4.52], BOW = 4.38, SEAL = [4.48, 4.90], GIVE = [4.94, 5.70];
const boxPos = V(), tmp = V(), tmp2 = V();
const tones = { light: ['#FAF6EE', '#F1E9E4', '#F7EFE3', '#F4E9DC'], dark: ['#080B14', '#0C1326', '#1A0A17', '#120712'] };
const after = (s, t, len = .30) => { const x = (s - t) / len; return x > 0 && x < 1 ? Math.sin(x * Math.PI * 2) * (1 - x) * (1 - x) : 0; };
const knock = (s) => after(s, FALL[0][1]) * .8 + after(s, FALL[1][1]) * .8 + after(s, FALL[0][1] + TOPPLE) * .5 + after(s, FALL[1][1] + TOPPLE) * .5 + after(s, LID[1]) + after(s, SEAL[1]) * 1.1;
const TUCK = new T.Quaternion().setFromEuler(new T.Euler(Math.PI / 2, 0, 0)), Yup = V(0, 1, 0), Xup = V(1, 0, 0), heading = V(), axis = V();
const aim = new T.Quaternion(), tilt = new T.Quaternion(), dir = V();
/* front, waiting on the right, resting on the left: x, z, size, lean */
const ROLE = [[0, 1.7, 1, 0], [1, .55, .80, -.12], [-1, .55, .80, .12]];
/* the cards that wait and swap places still pass well in front of the ribbon */
const ABOVE = 1.7;
let deckT = 0;
const settle = (o, q, t) => { o.quaternion.slerp(q, t); };

function compose(time) {
  const i = Math.min(2, Math.floor(clamp(p, 0, 3))), f = smooth(.06, .94, clamp(p, 0, 3) - i), dark = root.dataset.theme === 'dark', y3 = -3 * STEP;
  const M = clamp(p - 2), sec = M * DUR, camY = -(p > 2 ? 3 - Math.pow(1 - clamp((sec - .06) / 2.5), 2.4) : p) * STEP, give = clamp((sec - GIVE[0]) / (GIVE[1] - GIVE[0]));
  const tone = tones[dark ? 'dark' : 'light'], c1 = tmp.c1 || (tmp.c1 = new T.Color()), c2 = tmp.c2 || (tmp.c2 = new T.Color());
  root.style.setProperty('--page', `#${c1.set(tone[i]).lerp(c2.set(tone[i + 1]), f).getHexString()}`);
  paperShadow.opacity = dark ? .5 : .2; cloth.color.set(dark ? '#4B3040' : '#E3DFDB');
  shade.forEach((m, i) => { m.material.color.set(dark ? '#0B0510' : '#6B4A3A'); m.material.opacity = (dark ? [.42, .46] : [.15, .24])[i]; }); table.visible = p > 1.02; sheet.customDepthMaterial = p > 1.1 ? noShade : undefined; table.position.y = Math.min(-2, camY / STEP) * STEP + win.base; touches.forEach((m, n) => { m.material.opacity = (dark ? .7 : .5) * (1 - smooth(0, .25, sec)); });
  shade[1].material.alphaMap.offset.set(Math.sin(time * .55) * .006 + Math.sin(time * .9) * .003, Math.cos(time * .42) * .005);

  /* ribbon down the page: its tip runs ahead of the reader, and on the last move comes to hang beside the box */
  const e = p - i, tip = i === 2 ? lerp(rests[2], rests[3], smooth(.1, 1.55, sec)) : lerp(rests[i], rests[i + 1], clamp(e * e * (3 - 2 * e))) ;
  reveal.tip.value = tip > JOIN ? LEN + 9 : tip; reveal.head.value = -5; ribbon.visible = sec < SWING[0] + .06;

  /* story cards turn over as the ribbon reaches them */
  /* on a tall screen they take turns at the front, large enough to read */
  const turnT = deckT / 2.6, phase = Math.floor(turnT) + smooth(.70, 1, turnT % 1);
  cards.forEach((g, n) => {
    const d = deck[n], turn = smooth(.42 + n * .13, .78 + n * .13, p), away = smooth(1.15, 1.8, p), order = wide ? n : 2 - n, k = smooth(.42 + order * .13, .76 + order * .12, p);
    g.visible = p > .2 && p < 1.95; if (!g.visible) return;
    g.position.set(d.x, -STEP + d.y + Math.sin(time * .8 + n * 1.6) * .06, 1.25 + Math.sin(k * Math.PI) * 1.5 + away * 1.2);
    g.scale.setScalar(d.s); g.rotation.set(-.05 - py * .18 + Math.sin(time * .6 + n) * .02, Math.PI * (1 - k) + px * .30 + Math.sin(time * .5 + n * 2) * .05 - away * .5, d.r);
    if (!wide) {
      const role = (((n - phase) % 3) + 3) % 3, j = Math.floor(role), m = role - j, A = ROLE[j], B = ROLE[(j + 1) % 3], mid = Math.sin(m * Math.PI), v = (key) => lerp(A[key], B[key], m), x = v(0) * deck[2].x, z = v(1) + ABOVE - (j === 1 ? mid * .7 : 0), sz = d.s * v(2) * (DIST - ABOVE) / DIST;
      g.position.x = x * (DIST - ABOVE) / DIST; g.position.y -= d.y * ABOVE / DIST + .08; g.position.z += z - 1.25; g.scale.setScalar(sz); g.rotation.z = v(3);
    }
  });

  /* the box: knocked by what lands in it, lifted a little each time the ribbon passes beneath */
  const S = win.s, GS = S * win.size, slide = give * give * (3 - 2 * give);
  const goes = clamp((sec - ROUND[0]) / (ROUND[1] - ROUND[0])), round = ROUTE.length * (1 - Math.pow(1 - goes, 1.35)), raise = ROUTE.under.map(([a, l]) => { const x = (round - a + .5) / (l + 1); return x > 0 && x < 1 ? Math.sin(x * Math.PI) : 0; }), jolt = knock(sec), tight = smooth(CINCH[0], CINCH[1], sec), squeeze = after(sec, CINCH[0], .34);
  /* it comes back from where it went: out of the seal, small and far, growing as it crosses the cloth to its place */
  const born = clamp((sec - .06) / .98), here = 1 - Math.pow(1 - born, 3), grown = Math.max(.001, born * born * (3 - 2 * born) * .35 + here * .65);
  gift.visible = sec > .06;
  /* It stands on the table the whole time: it only tips where the ribbon goes under, and at the end is slid a little nearer */
  const heft = Math.max(raise[0], raise[1]) * .16 * S;
  boxPos.copy(table.position).addScaledVector(UP, BH / 2 * GS * grown * (1 - squeeze * .035) + .02 + heft).addScaledVector(FWD, slide * (wide ? .45 : .30)).addScaledVector(sealSpot, 1 - here);
  gift.position.copy(boxPos); gift.scale.set(GS * (1 + squeeze * .012), GS * (1 - squeeze * .035), GS * (1 + squeeze * .012)).multiplyScalar(grown);
  gift.rotation.set(TILT - raise[1] * .05, YAW + jolt * .006, raise[0] * .045);
  const swing = clamp((sec - LID[0]) / (LID[1] - LID[0])), since = Math.max(0, sec - LID[1]);
  hinge.rotation.x = -1.92 * (1 - Math.pow(swing, 2.7)) - (swing >= 1 ? .15 * Math.exp(-9 * since) * Math.abs(Math.sin(14 * since)) : 0);
  gift.updateMatrixWorld(true);

  /* one length of ribbon: it swings over, runs round the box both ways, its tail drops in after it, and it is drawn tight */
  const tie = smooth(SWING[0], SWING[1], sec); route(tie, sec);
  const reach = sec < ROUND[0] ? (sec < SWING[0] ? tip - JOIN : lerp(lead.hang, lead.span, Math.pow(clamp((sec - SWING[0]) / (ROUND[0] - SWING[0])), 1.7))) : lead.span + round * GS, tail = Math.pow(clamp((sec - TAIL[0]) / (TAIL[1] - TAIL[0])), 1.8) * (lead.span + ROUTE.knot * GS);
  drawLead(tail, reach, tie, 1 - tight, Math.min(sec, CINCH[1])); tieBow(sec - BOW);

  /* pieces: set down on the table, then picked up, drawn together, fall as one column, and part only at the box */
  const colX = win.x + .05, span = wide ? 1 : .80;
  items.forEach((it, n) => {
    const s = spots[n], card = n > 1, come = smooth(1.18 + n * .09, 1.82 + n * .05, p), [f0, f1] = FALL[n], join = smooth(n * .05, .86 + n * .05, sec), t = clamp((sec - f0) / (f1 - f0)), past = sec - f1;
    it.visible = come > .002 && sec < LID[1] + .25; if (!it.visible) return;
    lift[n] += ((hover === n && M === 0 ? 1 : 0) - lift[n]) * .12;
    const size = (card ? 1.06 : REST[n].w) * GS;
    /* at rest on the cloth; touched, a card or a gift is picked up a little. Arriving, each is set down in turn */
    it.position.copy(s.seat).addScaledVector(UP, lift[n] * .30 + Math.pow(1 - come, 2) * 3.2); it.position.y += Math.min(0, camY + 2 * STEP); it.quaternion.copy(s.q);
    let w = s.world;
    if (join > 0) { const cz = 3.6 - n * .12, cn = (DIST - cz) / DIST; tmp.set(colX * cn, camY + ([-.5, 1.2, 2.9, 4.4][n] * span + (wide ? 0 : .7)) * cn, cz); it.position.lerp(tmp, join).addScaledVector(UP, Math.sin(join * Math.PI) * .5); w = lerp(w, size * 1.15, join); it.quaternion.slerp(aim.identity(), join); }
    if (t > 0) {
      const home = card ? hinge.matrixWorld : gift.matrixWorld;
      if (card) { tmp.set(n === 2 ? -.28 : .26, n === 2 ? -.066 : -.088, (n === 2 ? 1.64 : 1.54) + (past > 0 ? .07 * Math.exp(-9 * past) * Math.abs(Math.sin(15 * past)) : 0)).applyMatrix4(home); aim.copy(hinge.getWorldQuaternion(aim)).multiply(TUCK).multiply(tilt.setFromAxisAngle(LOOK, n === 2 ? .07 : -.06)); }
      else {
        /* comes down on its feet, gives a little hop and settles back into the shredded paper */
        const a = REST[n].lean + (past > 0 ? .16 * Math.exp(-6 * past) * Math.sin(15 * past) : 0), hop = past > 0 && past < .24 ? Math.sin(past / .24 * Math.PI) * .10 : 0;
        tmp.q = tmp.q || new T.Quaternion(); tilt.setFromAxisAngle(Yup, REST[n].turn); tmp.q.setFromAxisAngle(Xup, -a); tilt.multiply(tmp.q); aim.copy(gift.quaternion).multiply(tilt);
        axis.copy(Yup).applyQuaternion(tilt); tmp.set(REST[n].x, -.30 + hop, REST[n].z + .45).addScaledVector(axis, it.tall * REST[n].w / 2).applyMatrix4(home);
      }
      dir.set(0, card ? 0 : 1, card ? 1 : 0).transformDirection(home);
      if (card) {
        /* glides to just above the envelope, turning to lie along the lid, then slides down behind its front */
        const over = smooth(0, .58, t), slip = clamp((t - .54) / .46), high = 1.34 * GS * (1 - slip * slip * (3 - 2 * slip));
        tmp.addScaledVector(dir, high); it.position.lerp(tmp, over); it.quaternion.slerp(aim, over); w = lerp(w, size, over);
      } else {
        const g = t * t, y = lerp(it.position.y, tmp.y, g), d = (y - tmp.y) / Math.max(.3, dir.y), turn = smooth(.10, .85, g);
        const zz = lerp(it.position.z, Math.min(it.position.z, tmp.z + dir.z * d + .6 * Math.max(0, d - 2)), smooth(0, .12, g));
        it.position.set(lerp(it.position.x, tmp.x * (DIST - zz) / (DIST - tmp.z), smooth(.08, .78, g)), y, zz); w = lerp(w, size, turn); it.quaternion.slerp(aim, turn);
      }
    }
    it.scale.setScalar(w);
  });

  /* from the moment the table comes into view until the box is filled, the ribbon is drawn before everything that lies on it */
  const under = p > 1.25 && sec < 1.6; ribbon.renderOrder = under ? -1 : 0; ribbonMat.depthWrite = !under;
  const lit = smooth(1.72, 1.92, p) * (1 - smooth(.02, .30, sec)), flick = 1 + Math.sin(time * 9.1) * .05 + Math.sin(time * 14.7 + 1) * .035;
  flame.visible = true; tongue.scale.set(lit * (1 + Math.sin(time * 7.3) * .05), lit * flick, 1); tongue.rotation.z = Math.sin(time * 2.3) * .05; halo.material.opacity = lit * (dark ? 1 : .6) * flick; warm.intensity = lit * (dark ? 16 : 5) * flick;

  /* seal: the dot of the question. It leads the ribbon down the page, stays behind, and is the last thing to drop */
  along((i === 2 ? rests[2] : tip) + gap * lerp(1, .5, clamp(p - 2)) , seal.position); if (i === 2) along(rests[2] + gap, seal.position); const laid = smooth(1.35, 1.85, p); seal.position.z += .35 * (1 - laid); seal.position.addScaledVector(UP, .08 * laid);
  seal.visible = true; let ss = lerp(1.0 * gap / 1.12, wide ? .80 : .62, smooth(0, .5, p));
  seal.rotation.set(lerp(-.12 + py * .3, TILT - Math.PI / 2, laid), px * .4 * (1 - laid), .1 - Math.min(p, 2) * Math.PI * 2);
  ss *= Math.max(.001, 1 - smooth(.04, .30, sec)); /* it gives way to the box, and is used again at the end */
  if (sec > SEAL[0]) {
    const t = clamp((sec - SEAL[0]) / (SEAL[1] - SEAL[0])), press = after(sec, SEAL[1], .26), q = seal.q || (seal.q = new T.Quaternion()), r = seal.r || (seal.r = new T.Quaternion().setFromEuler(new T.Euler(-Math.PI / 2 + .16, -.06, 0)));
    seal.position.set(KX, TOP + .31 - press * .07, KZ + .03).applyMatrix4(gift.matrixWorld); seal.position.y += 8.5 * (1 - t * t); seal.position.z += 1.1 * (1 - t); ss = .80 * GS;
    seal.quaternion.copy(gift.quaternion).multiply(q.copy(r)); if (t < 1) { seal.rotateX((1 - t) * 1.5); seal.rotateZ((1 - t) * -.9); }
  }
  seal.scale.setScalar(Math.max(.001, ss));

  /* over the table the light comes low, from the window on the left */
  const day = smooth(1.35, 1.9, p); sun.position.set(lerp(-7, -11.5, day), camY + lerp(9, 11.5, day), lerp(15, 7.5, day)); sun.target.position.set(0, camY, 0);
  if (p < 1.5) opening(openT, time);
  camera.position.set(px * .5, camY - py * .3, DIST); camera.lookAt(px * .12, camY, 0);
}

/* ------------------------------------------------ the opening: a gift comes undone, and there is nothing in it
   Seconds from the start. The tied box arrives; the bow opens; the ribbon runs off the way it was tied on and sweeps once
   past the front of it with the seal beside it; the lid lifts on paper strands and an empty card holder; the box draws away into the screen; the ribbon sweeps into
   the question and the seal drops on the spot where the box went, as the dot. */
const OPEN = { bow: [.70, 1.08], seal: [.66, 1.50], run: [.95, 1.90], lid: [1.60, 2.25], away: [2.75, 3.50], form: [3.00, 3.95], dot: [3.38, 4.05], end: 4.35 };
const within = ([a, b], s) => clamp((s - a) / (b - a)), REACH = .55, ROUND_ = 2.42, TURN = 3.0;
let openT = still ? OPEN.end : 0, openRate = 1;
const O = { a: V(), b: V(), c: V(), n: V(), from: V(), m: new T.Matrix4(), q: new T.Quaternion(), s: V() };
/* places round the box are kept as an angle, a distance and a height, in the box's own space. Angles run on without a seam */
const angleOf = (v) => { const a = Math.atan2(v.z, v.x); return a < -.9 ? a + Math.PI * 2 : a; };
function opening(s, time) {
  if (s >= OPEN.end) { gift.visible = false; return; } /* from here the page's own ribbon and seal take over */
  const F = first, near = (DIST - F.z) / DIST, arrive = 1 - Math.pow(1 - clamp(s / .75), 3), lower = smooth(0, 1, within([1.55, 2.45], s)), far = within(OPEN.away, s), gone = far * far * (3 - 2 * far);
  const dot = opening.dot = seal.position.clone(), turned = seal.rotation.clone();
  ribbon.visible = false; gift.visible = far < 1;
  const lid = within(OPEN.lid, s); hinge.rotation.x = -1.92 * (lid < 1 ? back(lid) : 1); tieBow(9, smooth(0, 1, within(OPEN.bow, s)));
  /* the space round the box stays put while the box itself draws away */
  gift.rotation.set(TILT + py * .05, YAW + px * .08, 0); gift.position.set(F.x * near, (F.y + F.lift * (1 - lower)) * near, F.z); gift.scale.setScalar(F.s * lerp(.45, 1, arrive)); gift.updateMatrixWorld(true); O.m.copy(gift.matrixWorld);
  gift.scale.multiplyScalar(Math.max(.001, 1 - gone)); gift.position.lerp(O.a.set(dot.x, dot.y, .15), gone); gift.updateMatrixWorld(true);

  const run = within(OPEN.run, s), U = (run * .55 + smooth(0, 1, run) * .45) * (1 + REACH), L = ROUTE.length, D = (u) => lerp(L - .01, ROUTE.knot, clamp(u));
  const spin = 2.35 - .22 * Math.max(0, s - OPEN.run[0]), ring = (u) => spin - (1 - u) * TURN, level = (u) => lerp(-.35, .95, 1 - u) + Math.sin(u * 7 - s * 3) * .14;
  const r0 = onBox(D(U), 0, 99, 0), a0 = angleOf(r0.p), d0 = Math.hypot(r0.p.x, r0.p.z), y0 = r0.p.y; O.from.copy(r0.n);
  const form = within(OPEN.form, s), free = [], shaped = []; let turnBy = Math.PI / 2;
  lead.visible = true; lead.joined = lead.tied = false; portion(lead, 0, 1);
  lay(lead, (u, o) => {
    const i = Math.round(u * LEAD), a = U - u, w = a <= 0 ? 0 : smooth(0, REACH, a), e = smooth(0, 1, form * 1.45 - u * .45); free[i] = w; shaped[i] = e;
    if (a <= 0) o.copy(onBox(D(u), 0, 99, 0).p);
    /* out past the corners of the box first, then round it */
    else { const an = lerp(a0, ring(u), w), r = lerp(d0, ROUND_, smooth(0, .42, w)), y = lerp(y0, level(u), smooth(.15, 1, w)); o.set(Math.cos(an) * r, y, Math.sin(an) * r); }
    o.applyMatrix4(O.m); if (e > 0) { o.lerp(mark[i].p, e); const fore = Math.sin(e * Math.PI) * 1.5 * F.s, k = (DIST - o.z - fore) / (DIST - o.z); o.x *= k; o.y *= k; o.z += fore; }
  }, (u, tn, o) => {
    const i = Math.round(u * LEAD), w = free[i], e = shaped[i];
    if (!w) O.n.copy(onBox(D(u), 0, 99, 0).n); else { const an = lerp(a0, ring(u), w); O.n.set(Math.cos(an), .25, Math.sin(an)).lerp(O.from, 1 - smooth(0, .5, w)); }
    O.a.copy(O.n).transformDirection(O.m).cross(tn); if (!e) { o.copy(O.a); return; }
    O.a.addScaledVector(tn, -O.a.dot(tn)).normalize(); O.b.crossVectors(tn, LOOK).normalize().multiplyScalar(Math.cos(mark[i].tw)).addScaledVector(LOOK, Math.sin(mark[i].tw)); O.b.addScaledVector(tn, -O.b.dot(tn)).normalize();
    /* turn about its own length from one facing to the other, each row following on from the last, so it never creases */
    O.c.crossVectors(tn, O.a); let t = Math.atan2(O.b.dot(O.c), O.b.dot(O.a)); t += Math.PI * 2 * Math.round((turnBy - t) / (Math.PI * 2)); turnBy = t; t *= smooth(0, .95, e);
    o.copy(O.a).multiplyScalar(Math.cos(t)).addScaledVector(O.c, Math.sin(t));
  }, (u) => { const i = Math.round(u * LEAD); return lerp(F.s * lerp(.30, .40, free[i]), mark[i].w, shaped[i]); }, 0, .05, [.14 * (1 - form), lerp(.14, .45 * mark[LEAD].w, smooth(.5, 1, form)), 60]);

  /* the seal lifts off the knot, goes round ahead of the ribbon, then drops in as the dot */
  const pop = within(OPEN.seal, s), w = smooth(0, 1, pop), fall = within(OPEN.dot, s), drop = fall * fall * (3 - 2 * fall), after_ = s - OPEN.dot[1];
  O.b.set(KX, 0, KZ); const an = lerp(angleOf(O.b), ring(1.16), w), r = lerp(Math.hypot(KX, KZ), ROUND_ + .62, smooth(0, .6, w));
  O.b.set(Math.cos(an) * r, lerp(TOP + .31, 1.05, w) + Math.sin(pop * Math.PI) * .8, Math.sin(an) * r).applyMatrix4(O.m);
  const reach_ = (HX - .62) * (DIST - O.b.z) / DIST; O.b.x = clamp(O.b.x, -reach_, reach_); /* never off the side of a narrow screen */
  const arc = Math.sin(drop * Math.PI) * 1.2; seal.position.copy(O.b).lerp(dot, drop); seal.position.z += arc; if (after_ > 0) seal.position.y += .16 * Math.exp(-9 * after_) * Math.abs(Math.sin(13 * after_));
  seal.scale.setScalar(lerp(.80 * F.s * lerp(.45, 1, arrive), gap / 1.12, drop));
  O.q.copy(gift.quaternion).multiply(seal.quaternion.setFromEuler(new T.Euler(-Math.PI / 2 + .16, -.06, 0))); seal.quaternion.setFromEuler(turned); seal.quaternion.copy(O.q.slerp(seal.quaternion, smooth(0, .8, w))); seal.rotateZ((spin - 2.9) * w * (1 - drop));
}
opening.seen = () => lead.pts ? { gap: Math.max(...lead.pts.slice(1).map((o, i) => o.distanceTo(lead.pts[i]))), off: Math.max(...lead.pts.map((o, i) => o.distanceTo(mark[i].p))), dot: opening.dot ? opening.dot.distanceTo(seal.position) : 0, box: gift.visible, lid: hinge.rotation.x, empty: items.every((o) => !o.visible) } : {};

/* ------------------------------------------------ four stops: one gesture, one scene */
const stops = [...document.querySelectorAll('.scene')];
let goal = 0, travelling = false, quiet = 0, arrived = 0;
/* moving on early does not cut the opening off: it finishes at once, before the page has visibly moved */
const hurry = () => { openRate = Math.max(1, (OPEN.end - openT) / .32); };
const go = (n) => {
  n = clamp(n, 0, 3); if (openT < OPEN.end && n > 0) hurry(); goal = n; const to = stops[n].offsetTop;
  if (still) { scrollTo(0, to); return; }
  const from = scrollY, at0 = from / H, packing = n === 3 && at0 < 2.9, leaving = n < 3 && at0 > 2.5;
  /* the move to the last tile carries the whole packing, so it takes its time */
  travelling = true; const t0 = performance.now(), D = packing ? DUR * PACE * 1000 + Math.max(0, 2 - at0) * 700 : leaving ? 2400 : 1250;
  const step = (now) => { const t = clamp((now - t0) / D), e = packing || leaving ? packing ? t : lerp((1 - Math.cos(t * Math.PI)) / 2, t, .45) : t < .5 ? 4 * t ** 3 : 1 - (-2 * t + 2) ** 3 / 2; scrollTo(0, lerp(from, to, e)); if (t < 1 && travelling) requestAnimationFrame(step); else { travelling = false; arrived = performance.now(); } };
  requestAnimationFrame(step);
};
if (!still) addEventListener('wheel', (e) => {
  if (e.ctrlKey) return; e.preventDefault();
  const now = e.timeStamp, fresh = now - quiet > 160; quiet = Math.max(quiet, now);
  if (travelling || now < arrived || !fresh || Math.abs(e.deltaY) < 4) return;
  go(Math.round(scrollY / H) + Math.sign(e.deltaY));
}, { passive: false });
/* Touch: any clear swipe moves exactly one scene */
let swipe = null;
addEventListener('touchstart', (e) => { swipe = e.touches.length === 1 ? { x: e.touches[0].clientX, y: e.touches[0].clientY } : null; }, { passive: true });
addEventListener('touchmove', (e) => {
  if (!swipe || travelling || e.touches.length !== 1) return;
  const dx = e.touches[0].clientX - swipe.x, dy = e.touches[0].clientY - swipe.y;
  if (Math.abs(dy) > 34 && Math.abs(dy) > Math.abs(dx)) { swipe = null; go(Math.round(scrollY / H) - Math.sign(dy)); }
}, { passive: true });
addEventListener('keydown', (e) => {
  if (e.target.closest('a,button') && (e.key === ' ' || e.key === 'Enter')) return;
  const d = { ArrowDown: 1, PageDown: 1, ' ': e.shiftKey ? -1 : 1, ArrowUp: -1, PageUp: -1 }[e.key];
  if (d) { e.preventDefault(); if (!travelling) go(Math.round(scrollY / H) + d); }
  if (e.key === 'Home' || e.key === 'End') { e.preventDefault(); go(e.key === 'Home' ? 0 : 3); }
});
document.querySelectorAll('[data-go]').forEach((b) => b.addEventListener('click', (e) => { e.preventDefault(); go(+b.dataset.go); }));
addEventListener('pointermove', (e) => { if (e.pointerType === 'touch') return; mx = e.clientX / innerWidth * 2 - 1; my = e.clientY / innerHeight * 2 - 1;
  hover = -1; if (Math.abs(p - 2) < .2 && spots) { const x = mx * HX, y = -my * 5; let best = 1e9; spots.forEach((s, i) => { const d = Math.hypot((x - s.x) / s.w, (y - s.y) / s.w); if (d < .48 && d < best) { best = d; hover = i; } }); } });
$('theme').addEventListener('click', () => { root.dataset.theme = root.dataset.theme === 'dark' ? 'light' : 'dark'; try { localStorage.setItem(`yn-sample${sample}-theme`, root.dataset.theme); } catch (e) { /* private mode */ } $('theme').setAttribute('aria-pressed', String(root.dataset.theme === 'dark')); dirty = true; });
$('theme').setAttribute('aria-pressed', String(root.dataset.theme === 'dark'));

let last = performance.now(), shownStop = -1;
function frame(now) {
  requestAnimationFrame(frame);
  if (document.hidden) return;
  pace(now - last); if (softer && !travelling && openT >= OPEN.end && frame.p === clamp(scrollY / H, 0, 3)) { softer = false; detail = .74; sharpen(); } const wall = clamp((now - last) / 1000, 0, .2), dt = Math.min(.05, wall); last = now;
  const target = clamp(scrollY / H, 0, 3);
  p = still ? Math.round(target) : p + (target - p) * (1 - Math.exp(-dt * 9)); if (Math.abs(target - p) < .0004) p = target;
  if (openT < OPEN.end) { if (p > .001 && openRate === 1) hurry(); openT = Math.min(OPEN.end, openT + wall * openRate); if (p > .5) openT = OPEN.end; dirty = true; }
  pack = clamp(((p - 2) * DUR - GIVE[0]) / (GIVE[1] - GIVE[0]));
  deckT = p > .9 && p < 1.3 && !still ? deckT + dt : p < .5 || p > 1.8 ? 0 : deckT;
  const ease = 1 - Math.exp(-dt * 5); px += ((still ? 0 : mx) - px) * ease; py += ((still ? 0 : my) - py) * ease;
  const stop = Math.round(p), shown = p > 2.03 && p < 2.28 ? -1 : p >= 2.28 ? 3 : stop; /* the words step aside while the gifts fall */
  if (shown !== shownStop) { shownStop = shown; stops.forEach((s, i) => s.classList.toggle('on', i === shown)); document.querySelectorAll('.dots a').forEach((a, i) => i === (shown < 0 ? stop : shown) ? a.setAttribute('aria-current', 'true') : a.removeAttribute('aria-current')); }
  root.classList.toggle('given', pack > .96);
  if (still && !dirty && p === target && frame.p === p) return; frame.p = p; dirty = false;
  compose(still ? 0 : now / 1000);
  if (lean) renderer.shadowMap.needsUpdate = ++tick % 2 === 0;
  renderer.render(scene, camera);
}
window.__scene = { facts: () => ({ sample, box: look.box.name, paper: look.paper, pieces: PIECES.map((q) => q[0]) }), get: () => ({ p, pack, samples: renderer.getContext().getParameter(renderer.getContext().SAMPLES), goal }), opening: () => ({ openT, done: openT >= OPEN.end, ...opening.seen() }), covered: () => { /* ribbon that shows in front of a card, in points */
  const a = ribbon.geometry.attributes.position, al = ribbon.geometry.attributes.along, eye = camera.position, v = V(), d = V(), n = V(), q = V(), hit = V(), out = {}; if (ribbon.renderOrder < 0) return out; camera.updateMatrixWorld();
  [...cards.map((g, i) => [`ask${i}`, g, CW / 2, CH / 2]), ['why', items[2], .5, .8], ['use', items[3], .5, .8]].forEach(([name, g, w, h]) => {
    if (!g.visible) return; g.updateMatrixWorld(true); n.set(0, 0, 1).transformDirection(g.matrixWorld); q.setFromMatrixPosition(g.matrixWorld); let c = 0;
    for (let i = 0; i < a.count; i++) { if (al.getX(i) > reveal.tip.value) continue; v.fromBufferAttribute(a, i); d.subVectors(v, eye); const t = hit.subVectors(q, eye).dot(n) / d.dot(n); if (t < 1) continue; hit.copy(eye).addScaledVector(d, t); g.worldToLocal(hit); if (Math.abs(hit.x) < w && Math.abs(hit.y) < h) c++; }
    if (c) out[name] = c;
  }); return out; }, set: (a, b, o = 99, cardsAt = 0, time = 1) => { p = a; pack = b; openT = Math.min(o, OPEN.end); openRate = 0; deckT = cardsAt; compose(time); renderer.render(scene, camera); }, info: () => renderer.info.render, solo: (n) => { compose(1); const was = scene.children.map((o) => o.visible); scene.children.forEach((o) => { if (!o.isLight) o.visible = o === items[n]; }); renderer.shadowMap.needsUpdate = true; renderer.render(scene, camera); scene.children.forEach((o, i) => { o.visible = was[i]; }); } };

/* Draw every scene once before the first is shown, so none of them hitches on arrival */
let begun = false;
const begin = () => {
  if (begun) return; begun = true; layout();
  if (!still) for (const [a, b] of [[.6, 0], [1, 0], [1.6, 0], [2, 0], [2.15, 0], [2.25, 0], [2.35, 0], [2.45, 0], [2.6, 0], [2.76, 0], [2.9, 0], [3, 0]]) { p = a; pack = b; compose(0); renderer.render(scene, camera); }
  for (const s of still ? [] : [0, 1.5, 2.4, 3.3]) { p = 0; openT = s; compose(0); renderer.render(scene, camera); }
  p = still ? p : clamp(scrollY / H, 0, 3); pack = 0; openT = still || p > .05 || location.hash.length > 1 ? OPEN.end : 0; last = performance.now(); compose(0); renderer.render(scene, camera);
  root.classList.add('live'); requestAnimationFrame(frame);
};
let rt; addEventListener('resize', () => { clearTimeout(rt); rt = setTimeout(() => { if (coarse && canvas.clientWidth === W) return; layout(); }, 80); });
T.DefaultLoadingManager.onLoad = begin; setTimeout(begin, 2500);
