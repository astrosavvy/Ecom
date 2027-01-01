/* /sample6/ homepage scene. Build:
   npx --prefix frontend esbuild frontend/src/sample6/scene.js --bundle --minify --format=iife --outfile=frontend/public/sample6/scene.js

   One ribbon runs through the whole page. The four scenes are stacked down the world, STEP units
   apart, and scrolling moves the camera down the ribbon while its tip grows ahead, led by the wax
   seal. The page itself is a sheet at z = 0 that receives shadows; the niche in the last scene is
   cut into it so the finished gift can leave it. The viewport is always 10 units tall. */
import BOTTLE from './attar.json';
import * as T from 'three';
import { RoomEnvironment } from 'three/examples/jsm/environments/RoomEnvironment.js';

const root = document.documentElement;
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
sun.shadow.mapSize.set(coarse ? 1024 : 2048, coarse ? 1024 : 2048);
Object.assign(sun.shadow.camera, { left: -12, right: 12, top: 9, bottom: -9, near: 1, far: 40 });
sun.shadow.radius = 9; sun.shadow.blurSamples = 14; sun.shadow.bias = -.0006;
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
function lay(m, centre, across, width, notch = 0, cup = .05) {
  const a = m.geometry.attributes.position, N = m.rows, P = m.pts || (m.pts = Array.from({ length: N + 1 }, () => V()));
  for (let i = 0; i <= N; i++) centre(i / N, P[i]);
  for (let i = 0; i <= N; i++) {
    tan.subVectors(P[Math.min(N, i + 1)], P[Math.max(0, i - 1)]).normalize();
    across(i / N, tan, side); side.addScaledVector(tan, -side.dot(tan)).normalize(); nor.crossVectors(tan, side);
    const end = i < 5 ? (m.joined ? 0 : 1 - i / 5) : i > N - 5 ? (m.tied ? 0 : -(1 - (N - i) / 5)) : 0;
    for (let j = 0; j <= ACROSS; j++) {
      const v = j / ACROSS * 2 - 1, w = typeof width === 'function' ? width(i / N) : width;
      at.copy(P[i]).addScaledVector(side, v * w / 2).addScaledVector(nor, (1 - v * v) * w * cup).addScaledVector(tan, end * (1 - Math.abs(v)) * notch);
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

/* ------------------------------------------------ the pieces: an amethyst in a gold setting, an attar bottle, two foiled cards.
   Solid objects, one unit wide, so they can turn in the light, land and topple. */
const turned = (pts, seg, m, flat) => { let g = new T.LatheGeometry(pts.map(([x, y]) => new T.Vector2(x, y)), seg); if (flat) { g = g.toNonIndexed(); g.computeVertexNormals(); } return new T.Mesh(g, m); };
/* a small jewellery studio for them to reflect: long soft lights against a warm dark room */
const studio = (() => {
  const s = new T.Scene(), box = (w, h, x, y, z, k, c = '#fff4e2') => { const m = new T.Mesh(new T.PlaneGeometry(w, h), new T.MeshBasicMaterial({ color: new T.Color(c).multiplyScalar(k), side: T.DoubleSide })); m.position.set(x, y, z); m.lookAt(0, 0, 0); s.add(m); };
  s.background = new T.Color('#6d4a35'); box(2.2, 9, -7, 2, 4, 9); box(1.1, 8, 6.5, 1, 5, 6); box(8, 3, 0, 8, 2, 7); box(1.0, 6, 2.2, 0, 9, 3.2); box(9, 5, 0, -7, 2, .9, '#e9b98c'); box(4, 4, 0, 1, -8, 2.4, '#ffd9b0');
  return pm.fromScene(s, .012).texture;
})();
const polished = new T.MeshPhysicalMaterial({ color: '#E4BA70', metalness: 1, roughness: .20, envMap: studio, envMapIntensity: .95, emissive: '#4f3608', emissiveIntensity: .40 });
const pane = (color, opacity, more) => new T.MeshPhysicalMaterial({ color, roughness: .05, clearcoat: 1, clearcoatRoughness: .02, envMap: studio, envMapIntensity: 1.15, transparent: true, opacity, ...more });
/* light caught along the cut edges */
const glint = (m, color, opacity, angle = 12) => { const l = new T.LineSegments(new T.EdgesGeometry(m.geometry, angle), new T.LineBasicMaterial({ color, transparent: true, opacity, depthWrite: false })); l.renderOrder = 4; l.scale.setScalar(1.002); m.add(l); return m; };
function prism(k, jitter) {
  const P = [], C = [], top = V(.05 * k, 1.22, .03 * k), R = [.40, .36, .41, .38, .35, .40], up = [.50, .62, .55, .68, .58, .50], ring = (i, y, q) => { const a = (i % 6) * Math.PI / 3 + jitter; return V(Math.cos(a) * R[i % 6] * q * k, y, Math.sin(a) * R[i % 6] * q * k); };
  const pale = new T.Color('#E3CDEB'), mid = new T.Color('#8F55AE'), deep = new T.Color('#4A1A6B'), c = new T.Color(), put = (...v) => v.forEach((q) => { P.push(q.x, q.y, q.z); const t = (q.y + .7) / 1.9; t < .5 ? c.copy(pale).lerp(mid, t * 2) : c.copy(mid).lerp(deep, t * 2 - 1); C.push(c.r, c.g, c.b); });
  for (let i = 0; i < 6; i++) { const a = ring(i, -.72, 1.04), b = ring(i + 1, -.72, 1.04), d = ring(i, up[i % 6] - (1 - k) * .2, .96), e = ring(i + 1, up[(i + 1) % 6] - (1 - k) * .2, .96), t = top.clone(); t.y -= (1 - k) * .9; put(a, d, b, b, d, e, d, t, e); }
  const g = new T.BufferGeometry(); g.setAttribute('position', new T.Float32BufferAttribute(P, 3)); g.setAttribute('color', new T.Float32BufferAttribute(C, 3)); g.computeVertexNormals(); return g;
}
function amethyst() {
  const g = new T.Group(), core = new T.Mesh(prism(.74, .5), new T.MeshPhysicalMaterial({ vertexColors: true, roughness: .08, metalness: .25, clearcoat: 1, envMap: studio, envMapIntensity: .9, emissive: '#57207f', emissiveIntensity: .38, side: T.DoubleSide })), shell = new T.Mesh(prism(1, 0), pane('#ffffff', .34, { vertexColors: true, iridescence: .5 }));
  shell.renderOrder = 3; glint(shell, '#ffffff', .75); glint(core, '#e9c9ff', .30); g.add(core, shell, turned([[0, -1.06], [.47, -1.06], [.50, -1.02], [.50, -.96], [.43, -.92], [.44, -.84], [.49, -.72], [.46, -.64], [.38, -.62]], 48, polished));
  for (let i = 0; i < 20; i++) { const a = i * Math.PI / 10, b = mesh(new T.SphereGeometry(.028, 10, 8), polished, Math.cos(a) * .452, -.88, Math.sin(a) * .452); g.add(b); }
  g.half = 1.06; g.round = .47; return g;
}
/* the attar bottle: a solid turned to the outline measured from its photograph, wearing that photograph front and back */
function attar() {
  const map = loader.load('/media/sample6/gift-attar.webp', () => { dirty = true; }); map.colorSpace = T.SRGBColorSpace; map.anisotropy = 8;
  const foot = -1, glass = new T.MeshPhysicalMaterial({ map, roughness: .22, metalness: 0, clearcoat: 1, clearcoatRoughness: .05, envMap: studio, envMapIntensity: .20, emissive: '#ffffff', emissiveMap: map, emissiveIntensity: .50 });
  const side = new T.LatheGeometry(BOTTLE.out.map(([y, q]) => new T.Vector2(q, y + foot)).concat([new T.Vector2(.0001, foot + BOTTLE.tall)]), 72), at = side.attributes.position, uv = side.attributes.uv;
  /* the photograph reaches a little past the sides, so they stay true when the bottle turns */
  for (let i = 0; i < at.count; i++) uv.setXY(i, .5 + Math.hypot(at.getX(i), at.getZ(i)) * Math.sin(Math.atan2(at.getX(i), at.getZ(i)) * .76) / BOTTLE.wide, (at.getY(i) - foot) / BOTTLE.tall);
  /* looking up through the base you see the cut body */
  const q0 = BOTTLE.out[0][1], base = new T.CircleGeometry(q0, 48), bu = base.attributes.uv, bp = base.attributes.position; for (let i = 0; i < bu.count; i++) bu.setXY(i, .5 + bp.getX(i) * .95 / BOTTLE.wide, .255 + bp.getY(i) * .95 / BOTTLE.tall);
  const g = new T.Group(), under = mesh(base, glass, 0, foot, 0); under.rotation.x = Math.PI / 2; g.add(new T.Mesh(side, glass), under); g.half = 1; g.round = .53; return g;
}
/* a photographed piece, raised into relief so its near parts stand forward when it turns */
function raised(name, ratio, depth) {
  const map = loader.load(`/media/sample6/${name}.webp`), relief = loader.load(`/media/sample6/${name}-relief.webp`); map.colorSpace = T.SRGBColorSpace; map.anisotropy = 8;
  const m = new T.Mesh(new T.PlaneGeometry(1, 1 / ratio, 96, 64), new T.MeshStandardMaterial({ map, alphaTest: .45, side: T.DoubleSide, roughness: .55, metalness: 0, envMapIntensity: .5, emissive: '#ffffff', emissiveMap: map, emissiveIntensity: .42, displacementMap: relief, displacementScale: depth }));
  const g = new T.Group(); g.add(m); g.flat = true; g.tall = 1 / ratio; return g;
}
function giftCard(name) {
  const w = .5, h = .8, q = .045, s = new T.Shape(); s.moveTo(-w + q, -h); s.lineTo(w - q, -h); s.quadraticCurveTo(w, -h, w, -h + q); s.lineTo(w, h - q); s.quadraticCurveTo(w, h, w - q, h); s.lineTo(-w + q, h); s.quadraticCurveTo(-w, h, -w, h - q); s.lineTo(-w, -h + q); s.quadraticCurveTo(-w, -h, -w + q, -h);
  const face = new T.ShapeGeometry(s, 8), p = face.attributes.position, u = face.attributes.uv; for (let i = 0; i < u.count; i++) u.setXY(i, p.getX(i) + .5, p.getY(i) / 1.6 + .5);
  const art = (n) => { const got = () => { dirty = true; }, map = loader.load(`/media/sample6/${n}.webp`, got), foil = loader.load(`/media/sample6/${n}-foil.webp`, got); map.colorSpace = T.SRGBColorSpace; map.anisotropy = 8; return [map, foil]; }, guide = name === 'card-use', g = new T.Group(), [map, foil] = art(guide ? keep.card : name);
  const back = mesh(face, new T.MeshStandardMaterial({ map, color: '#8d8d8d', roughness: .9 }), 0, 0, -.0085); back.rotation.y = Math.PI;
  g.add(mesh(new T.ExtrudeGeometry(s, { depth: .014, bevelEnabled: false, curveSegments: 8 }), polished, 0, 0, -.007), back, mesh(face, new T.MeshStandardMaterial({ map, roughnessMap: foil, metalnessMap: foil, roughness: 1, metalness: 1, envMapIntensity: name === 'card-use' ? .62 : 1.25, color: name === 'card-use' ? '#d9d4ca' : '#ffffff', emissive: '#ffffff', emissiveMap: map, emissiveIntensity: name === 'card-use' ? .34 : .46 }), 0, 0, .0085));
  return g;
}
/* the keepsake: the tortoise, unless the address asks for another. Each has its size on the page and the way it rests in the box */
const BESIDE = { x: .82, z: .02, turn: -.10, w: .84 };
const KEEPS = {
  tortoise: { make: () => raised('keep-tortoise', 1.4525, .20), width: 2.95, card: 'card-use-tortoise', x: -.50, z: -.02, w: 1.76, lean: .74, turn: .10, by: BESIDE },
  eagle: { make: () => raised('keep-eagle', 1.6477, .10), width: 3.05, card: 'card-use-eagle', x: -.52, z: .02, w: 1.74, lean: 1.16, turn: .12, by: BESIDE },
  amethyst: { make: amethyst, width: 1.55, card: 'card-use', x: -.52, z: -.04, w: .88, turn: .22, by: BESIDE },
};
const asked = new URLSearchParams(location.search).get('keepsake');
const keep = KEEPS[asked] || KEEPS.tortoise; keep.g = keep.make();
function keepsake() { const g = new T.Group(); g.add(keep.g); return g; }
const PIECES = [[keepsake, 0, keep.width], [attar, 0, 1.72], [giftCard, 'card-why', 2.3], [giftCard, 'card-use', 2.3]];
const items = PIECES.map(([make, name, width]) => { const g = cast(make(name)); g.width = width; scene.add(g); return g; });

/* ------------------------------------------------ three story cards: gold foil on midnight blue */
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
  const map = drawn(w, h, paint('#E4BC6E', (c) => { const g = c.createRadialGradient(w / 2, h * .45, 40, w / 2, h / 2, 720); g.addColorStop(0, '#14213F'); g.addColorStop(1, '#070F20'); c.fillStyle = g; c.fillRect(0, 0, w, h); for (let i = 0; i < 260; i++) { c.fillStyle = `rgba(214,224,255,${rnd() * .4})`; c.fillRect(rnd() * w, rnd() * h, 2, 2); } }));
  const foil = drawn(w, h, paint('rgb(0,70,255)', (c) => { c.fillStyle = 'rgb(0,175,0)'; c.fillRect(0, 0, w, h); }), false);
  return new T.MeshStandardMaterial({ map, roughnessMap: foil, metalnessMap: foil, roughness: 1, metalness: 1, envMapIntensity: 2.1, emissive: '#ffffff', emissiveMap: map, emissiveIntensity: .30 });
}
const BACK = (c, { w, h, line, spark, ring }) => { const x = w / 2, y = h / 2; for (let i = 0; i < 6; i++) ring(x, y, 70 + i * 40, i % 2 ? 2 : 4); for (let i = 0; i < 24; i++) { const a = i * Math.PI / 12; line(2, () => { c.moveTo(x + Math.cos(a) * 70, y + Math.sin(a) * 70); c.lineTo(x + Math.cos(a) * 270, y + Math.sin(a) * 270); }); } spark(x, y, 60); spark(x, 190, 34); spark(x, h - 190, 34); };
const cardBack = engraved(BACK);
const foiled = (n) => { const map = photo(n), foil = loader.load(`/media/sample5/${n}-foil.webp`); return new T.MeshStandardMaterial({ map, roughnessMap: foil, metalnessMap: foil, roughness: 1, metalness: 1, envMapIntensity: 1.35, color: '#C9D2F2', emissive: '#ffffff', emissiveMap: map, emissiveIntensity: .70 }); };
const cards = ['card-birth', 'card-moon', 'card-chapter'].map((art) => {
  const s = new T.Shape(), r = .15, w = CW / 2, h = CH / 2; s.moveTo(-w + r, -h); s.lineTo(w - r, -h); s.quadraticCurveTo(w, -h, w, -h + r); s.lineTo(w, h - r); s.quadraticCurveTo(w, h, w - r, h); s.lineTo(-w + r, h); s.quadraticCurveTo(-w, h, -w, h - r); s.lineTo(-w, -h + r); s.quadraticCurveTo(-w, -h, -w + r, -h);
  const face = new T.ShapeGeometry(s, 8), p = face.attributes.position, u = face.attributes.uv; for (let i = 0; i < u.count; i++) u.setXY(i, p.getX(i) / CW + .5, p.getY(i) / CH + .5);
  const g = new T.Group(), body = mesh(new T.ExtrudeGeometry(s, { depth: .03, bevelEnabled: false, curveSegments: 8 }), new T.MeshStandardMaterial({ color: '#C79A52', metalness: 1, roughness: .4 }), 0, 0, -.015);
  const back2 = mesh(face, cardBack, 0, 0, -.018); back2.rotation.y = Math.PI; g.add(body, mesh(face, foiled(art), 0, 0, .018), back2); scene.add(cast(g)); return g;
});

/* ------------------------------------------------ the box: ivory paper, gold foil, lid hinged at the back */
const BW = 3, BH = 1.12, TOP = BH / 2 + .075;
const KX = -1.13, KZ = 1.04;
const gift = new T.Group(), hinge = new T.Group(), bow = new T.Group(); scene.add(gift);
(() => {
  const press = (n, flip) => { const t = photo(n), f = loader.load(`/media/sample5/${n}-foil.webp`); if (flip) for (const q of [t, f]) { q.wrapS = T.RepeatWrapping; q.repeat.x = -1; } return new T.MeshStandardMaterial({ map: t, roughnessMap: f, metalnessMap: f, roughness: 1, metalness: .8, emissive: '#ffffff', emissiveMap: t, emissiveIntensity: .16, envMapIntensity: 1 }); };
  const top = press('box-top'), front = press('box-front'), sideM = press('box-front', true), board = new T.MeshStandardMaterial({ color: '#EBDCC2', roughness: .9 }), t = .07, h = BW / 2;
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
function tieBow(t) {
  bow.visible = t > 0; tails.forEach((m) => { m.visible = t > 0; }); if (t <= 0 || Math.abs(t - bowKey) < 1e-5) return; bowKey = t;
  loops.forEach((m) => {
    const s = m.s, x = Math.max(0, t - (s < 0 ? 0 : .07)), pull = Math.max(.02, 1 - Math.exp(-9 * x) * Math.cos(10 * x)), flop = .36 + .42 * Math.exp(-5 * x) * Math.cos(9 * x);
    lay(m, (q, o) => { const a = q * Math.PI * 2, c = (1 - Math.cos(a)) / 2; o.set(s * 1.05 * pull * Math.pow(c, .8), .07 + flop * c * Math.min(1, pull) - .27 * Math.sin(a) * (.35 + .65 * c) * Math.min(1, pull), .05 * s + .10 * c * s); }, (q, n, o) => o.set(.18 * s, .10, 1), (q) => (.20 + .36 * Math.pow(Math.sin(q * Math.PI), .7)) * lerp(.45, 1, Math.min(1, pull)), 0, .06);
  });
  tails.forEach((m) => {
    const s = m.s, x = Math.max(0, t - .05), out = clamp(1 - Math.pow(1 - clamp(x / .34), 2)), len = (s < 0 ? 1.22 : 1.38) * out + .02, swing = .55 * Math.exp(-5 * x) * Math.abs(Math.cos(9 * x)), dx = s < 0 ? -.34 : .58, edge = (BW / 2 + .055 - KZ), run = edge * Math.hypot(1, dx), N = V(0, 1, 0), F = V(0, 0, 1), b = .07;
    const place = (d, o) => { if (d < run - b) { const f = d / run; return o.set(KX + edge * dx * f, TOP + .05 + .05 * Math.sin(f * Math.PI), KZ + edge * f); } const e = d - run + b, bend = clamp(e / (2 * b)), a = bend * Math.PI / 2, fall = Math.max(0, e - 2 * b); return o.set(KX + edge * dx * (1 + .30 * e), TOP + .05 - b * (1 - Math.cos(a)) - fall * (1 - swing * .4), KZ + edge - b + b * Math.sin(a) * 1.4 + fall * (swing + .05)); };
    lay(m, (q, o) => place(q * len, o), (q, n, o) => { o.copy(N).lerp(F, smooth(run - b, run + b, q * len)); o.cross(n); }, (q) => .17 + .11 * q, .16, .05);
  });
}
/* shredded paper, so things land on something soft */
(() => {
  const g = new T.PlaneGeometry(.62, .055, 7, 1), a = g.attributes.position; for (let i = 0; i < a.count; i++) { const x = a.getX(i); a.setXYZ(i, x, a.getY(i) + .05 * Math.sin(x * 9), .05 * Math.cos(x * 14)); } g.computeVertexNormals();
  const n = 190, m = new T.InstancedMesh(g, new T.MeshStandardMaterial({ side: T.DoubleSide, roughness: .75 }), n), q = new T.Object3D(), tint = ['#F3E6CB', '#EBD6B0', '#F7EEDC', '#D9B98A', '#9A1A28'].map((c) => new T.Color(c));
  for (let i = 0; i < n; i++) { q.position.set((rnd() - .5) * 2.35, -.45 + rnd() * .13, (rnd() - .5) * 2.35); q.rotation.set(-Math.PI / 2 + (rnd() - .5) * .9, (rnd() - .5) * .7, rnd() * 6.3); q.updateMatrix(); m.setMatrixAt(i, q.matrix); m.setColorAt(i, tint[i % 9 === 0 ? 4 : i % 4]); }
  m.receiveShadow = true; gift.add(m);
})();

/* ------------------------------------------------ the sheet and the niche cut into it */
const paperShadow = new T.ShadowMaterial({ color: '#3A1610', opacity: .2 });
const sheet = mesh(new T.PlaneGeometry(1, 1), paperShadow); sheet.receiveShadow = true; sheet.renderOrder = -1; scene.add(sheet);
/* Invisible, but anything lying behind the page is hidden by it except through the opening */
const cover = mesh(sheet.geometry, new T.MeshBasicMaterial({ colorWrite: false, polygonOffset: true, polygonOffsetFactor: 1, polygonOffsetUnits: 1 })); cover.renderOrder = -2; scene.add(cover);
const nicheMat = new T.MeshStandardMaterial({ color: '#DDBC9F', roughness: 1, side: T.BackSide, envMapIntensity: 1.05 });
const niche = new T.Mesh(new T.BoxGeometry(1, 1, 1), nicheMat); niche.receiveShadow = true; scene.add(niche);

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
let W, H, asp, wide, HX, win, spots, deck, path, LEN, JOIN, rests, gap, dirty = true;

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
let detail = 1, slow = 0, seen = 0, lean = false, tick = 0;
const sharpen = () => { const full = clamp(devicePixelRatio || 1, 1.5, 2); renderer.setPixelRatio(Math.max(1.3, full * detail)); renderer.setSize(W, H, false); };
const pace = (ms) => { if (still || ms > 400) return; seen++; if (ms > 26) slow++; if (seen < 45) return; if (slow > 26) { if (!lean) { lean = true; renderer.shadowMap.autoUpdate = false; } else if (detail > .7) { detail *= .85; sharpen(); } } seen = slow = 0; };

function layout() {
  W = canvas.clientWidth; H = canvas.clientHeight; asp = W / H; wide = asp > 1.15; HX = 5 * asp;
  sharpen();
  camera.aspect = asp; camera.updateProjectionMatrix();
  const roomy = clamp((HX - 2.3) / 2.4), at = (k) => -k * STEP;

  const Q = wide ? { x: HX * .50, y: .30, s: Math.min(1.04, HX / 7.4) } : { x: HX * .22, y: 1.92, s: lerp(.60, .80, roomy) };
  const cs = wide ? Math.min(1.12, HX / 8.2) : Math.min(1.1, HX * .47);
  deck = wide ? [[.13, .80, .09], [.42, .35, -.03], [.71, -.10, -.09]].map(([x, y, r]) => ({ x: x * HX, y: y + .35, r, s: cs })) : [-1, 0, 1].map((x) => ({ x: x * Math.min(HX * .52, 2.1), y: 1.72, r: 0, s: cs }));
  const k = wide ? Math.min(1.02, HX / 7.9) : Math.min(.98, lerp(Math.min(.61, HX / 3.9), HX * .95 / 4.5, roomy));
  spots = (wide ? [[.13, -2.25], [.44, -2.3], [.25, 1.35], [.60, 1.5]] : [[-.40, lerp(-1.65, -2.1, roomy)], [.36, lerp(-1.75, -2.2, roomy)], [-.40, lerp(1.35, 1.2, roomy)], [.42, lerp(1.55, 1.4, roomy)]]).map(([x, y], i) => ({ x: x * HX, y, w: (i ? PIECES[i][2] : keep.width) * k * (wide ? 1 : i < 2 ? .95 : lerp(1.15, .98, roomy)) }));
  win = wide ? { x: HX * .44, y: -.10, w: Math.min(HX * .78, 6.4), h: 7.2, d: 6, s: Math.min(1, HX / 7) } : { x: 0, y: 1.42, w: Math.min(HX * 1.74, 6.6), h: 4.9, d: 5, s: Math.min(.95, HX / 3.05) };

  /* x, y, z, twist, width; the mark names where the tip rests in each scene */
  const P = [], marks = []; const add = (n, x, y, z, tw = 0, w = .74) => P.push({ p: V(x, at(n) + y, z), tw, w: w * lerp(wide ? 1 : .62, 1, wide ? 1 : roomy * .6) }), rest = () => marks.push(P.length - 1);
  for (let i = 0; i <= 13; i++) { const t = i / 13, a = lerp(Math.PI * 1.03, -Math.PI * .30, t); add(0, Q.x + Math.cos(a) * 1.75 * Q.s, Q.y + (1.45 + Math.sin(a) * 1.65) * Q.s, .9 + .4 * Math.sin(t * 4.5), .5 * Math.sin(t * 6 + .6), .98 * Q.s); }
  for (const [x, y, z] of [[.50, -.55, .75], [.14, -1.25, .8], [.02, -1.95, .95]]) add(0, Q.x + x * Q.s, Q.y + y * Q.s, z, .25, .96 * Q.s);
  rest(); gap = 1.12 * Q.s;
  add(0, Q.x, Q.y - 3.1 * Q.s, 1.1, .1, .9 * Q.s);
  const [a, b, c] = deck, e = CW * cs / 2, f = CH * cs / 2;
  if (wide) {
    add(0, Q.x - .3, -5.2, 1.1, .9); add(1, a.x + e * 1.5, 4.4, .9, 1.4); add(1, a.x - e * 1.1, 2.9, .5, .7); add(1, a.x - e * 1.7, a.y - .2, .5, .2); add(1, a.x, a.y - f * .5, .45, 0);
    add(1, b.x, b.y - f * .1, .45, 0); add(1, c.x, c.y + f * .3, .45, 0); add(1, c.x + e * 1.32, c.y - f * .4, .6, .5); add(1, c.x + e * 1.1, c.y - f - 1.25, 1.0, .5); add(1, c.x - e * .2, c.y - f - 1.65, 1.0, .1); rest();
    add(1, b.x - e * .4, c.y - f - 1.75, 1.0, .3); add(1, HX * .12, -4.8, 1.0, .9);
    add(2, HX * .50, 5.4, .8, 1.3); add(2, HX * .98, 3.9, .6, .7); add(2, HX * .84, 2.2, .5, .1); add(2, HX * .56, 1.1, .5, 0); add(2, HX * .26, .8, .5, -.1); add(2, HX * .01, .1, .5, .2); add(2, -HX * .06, -1.5, .5, .6); add(2, HX * .08, -2.8, .5, .3); add(2, HX * .30, -3.5, .5, 0); add(2, HX * .52, -3.85, .6, .1); add(2, HX * .68, -3.65, .8, .2); rest();
    add(2, HX * .84, -3.9, 1, .4); add(2, HX * .86, -6.0, 1.1, .9);
  } else {
    const [s2, s3, s0, s1] = spots, low = a.y - f - 1.2;
    add(0, Q.x + HX * .1, -3.0, 1, .8); add(0, HX * .78, -5.4, .8, 1.2); add(1, HX * 1.02, 4.2, .5, .7); add(1, c.x, c.y + f * .15, .4, 0); add(1, 0, b.y - f * .25, .4, 0); add(1, a.x, a.y, .4, 0); add(1, -HX * 1.06, a.y - f * .5, .6, .5); add(1, -HX * .86, low + .25, .9, .6); add(1, -HX * .34, low, 1.0, .2); rest();
    add(1, HX * .2, low - .1, 1, .3); add(1, HX * .95, -2.4, 1, .6); add(1, HX * .9, -4.6, 1, .8); add(1, 0, -5.9, 1, .8);
    add(2, -HX * 1.15, 4.6, .8, .7); add(2, -HX * 1.1, 2.6, .5, .4); add(2, s0.x, s0.y, .4, 0); add(2, s1.x, s1.y + .1, .4, 0); add(2, HX * 1.12, s1.y - 1.1, .5, .6); add(2, HX * 1.08, s3.y + .4, .5, .4); add(2, s3.x, s3.y, .4, 0); add(2, s2.x, s2.y - .1, .4, 0); add(2, -HX * 1.08, s2.y - .8, .5, .6); add(2, -HX * .92, -3.75, .8, .6); add(2, -HX * .40, -4.0, .8, .2); rest();
    add(2, HX * .1, -4.1, 1, .4); add(2, HX * .7, -6.2, 1, .9);
  }
  /* Above the box the fixed length hands over to the live one, which ends up tied round the gift */
  const joint = P.length; add(3, win.x + win.w * .30, 4.8, .9, .6, .44); add(3, win.x + win.w * (wide ? .43 : .42), 3.3, .9, .6, .44);

  const n = P.length; path = new T.CatmullRomCurve3(P.map((q) => q.p), false, 'centripetal'); path.arcLengthDivisions = (n - 1) * 24; path.cacheArcLengths = null; path.needsUpdate = true;
  const len = path.getLengths(); LEN = len[len.length - 1]; JOIN = len[joint * 24];
  lead.fixed = [joint - 1, joint, joint + 1].map((i) => P[i].p.clone()); lead.w = P[joint].w; lead.tw = P[joint].tw;
  lead.rest = [[.50, .10, .9], [.50, -.10, .9], [.47, -.27, 1.0], [.44, -.36, 1.0], [.38, -.34, .9]].map(([x, y, z]) => V(win.x + win.w * x, at(3) + win.y + win.h * y, z));
  ribbon.geometry.setDrawRange(0, Math.min(ROWS, Math.ceil(JOIN / LEN * ROWS) + 1) * ACROSS * 6);
  route(0, 9); rests = marks.map((m) => len[m * 24]).concat(JOIN + lead.hang);
  const point = V(), look = V(0, 0, 1), mix = (t, key) => { const q = Math.min(n - 1.0001, t * (n - 1)), i = Math.floor(q), g = q - i, h = g * g * (3 - 2 * g); return lerp(P[i][key], P[i + 1][key], h); };
  const T_ = Array.from({ length: ROWS + 1 }, (_, i) => path.getUtoTmapping(i / ROWS)), row = (t) => Math.round(t * ROWS);
  lay(ribbon, (t, o) => { path.getPoint(T_[row(t)], point); o.copy(point); }, (t, tn, o) => { const w = mix(T_[row(t)], 'tw'); o.crossVectors(tn, look).normalize().multiplyScalar(Math.cos(w)).addScaledVector(look, Math.sin(w)); }, (t) => mix(T_[row(t)], 'w'));
  const g = ribbon.geometry.attributes.along; for (let i = 0; i <= ROWS; i++) for (let j = 0; j <= ACROSS; j++) g.setXYZ(i * (ACROSS + 1) + j, i / ROWS * LEN, j / ACROSS * 2 - 1, mix(T_[i], 'w')); g.needsUpdate = true;

  const pt = (l) => l.map(([x, y]) => new T.Vector2(x, y)), Y = at(3) + win.y, hole = new T.Shape(pt([[-40, -60], [40, -60], [40, 20], [-40, 20]])), w2 = win.w / 2, h2 = win.h / 2;
  hole.holes.push(new T.Path(pt([[win.x - w2, Y - h2], [win.x - w2, Y + h2], [win.x + w2, Y + h2], [win.x + w2, Y - h2]])));
  sheet.geometry.dispose(); sheet.geometry = cover.geometry = new T.ShapeGeometry(hole);
  niche.scale.set(win.w, win.h, win.d); niche.position.set(win.x, Y, -win.d / 2);
  dirty = true;
}

/* ------------------------------------------------ frame */
let p = 0, pack = 0, mx = 0, my = 0, px = 0, py = 0, hover = -1, lift = [0, 0, 0, 0], intro = still ? 1 : 0;
/* The move from the third tile to the last does everything, on a clock of real seconds so that things fall, land and settle as they would */
const DUR = 6.8;
/* seconds into the move: [lets go, lands] for crystal, bottle and the two cards; then lid, ribbon, bow, seal, giving */
const FALL = [[1.10, 1.66], [1.34, 1.90], [1.60, 2.18], [1.84, 2.42]], TOPPLE = .34, LID = [2.28, 2.94], SWING = [2.62, 3.16], ROUND = [3.16, 5.02], TAIL = [4.34, 5.06], CINCH = [4.98, 5.14], BOW = 5.02, SEAL = [5.14, 5.56], GIVE = [5.72, 6.72];
/* how each piece lies in the box: middle, heading, size */
const lie = (n) => n ? keep.by : keep;
const boxPos = V(), tmp = V(), tmp2 = V();
const tagsA = [...document.querySelectorAll('.cap')];
const tones = { light: ['#FAF6EE', '#F1E9E4', '#F7EFE3', '#F4E9DC'], dark: ['#080B14', '#0C1326', '#1A0A17', '#120712'] };
const after = (s, t, len = .30) => { const x = (s - t) / len; return x > 0 && x < 1 ? Math.sin(x * Math.PI * 2) * (1 - x) * (1 - x) : 0; };
const knock = (s) => after(s, FALL[0][1]) * .8 + after(s, FALL[1][1]) * .8 + after(s, FALL[0][1] + TOPPLE) * .5 + after(s, FALL[1][1] + TOPPLE) * .5 + after(s, LID[1]) + after(s, SEAL[1]) * 1.1;
const TUCK = new T.Quaternion().setFromEuler(new T.Euler(Math.PI / 2, 0, 0)), Yup = V(0, 1, 0), Xup = V(1, 0, 0), heading = V(), axis = V();
const aim = new T.Quaternion(), tilt = new T.Quaternion(), dir = V();
/* front, waiting on the right, resting on the left: x, z, size, lean */
const ROLE = [[0, 1.7, 1, 0], [1, .55, .80, -.12], [-1, .55, .80, .12]];
let deckT = 0;
const label = (el, x, y, o) => { if (!el) return; el.style.opacity = o.toFixed(3); el.style.transform = `translate(-50%,0) translate(${((x / HX) * .5 + .5) * W}px,${(.5 - y / 10) * H}px)`; };
const settle = (o, q, t) => { o.quaternion.slerp(q, t); };

function compose(time) {
  const i = Math.min(2, Math.floor(clamp(p, 0, 3))), f = smooth(.06, .94, clamp(p, 0, 3) - i), dark = root.dataset.theme === 'dark', y3 = -3 * STEP;
  const M = clamp(p - 2), sec = M * DUR, camY = -(p > 2 ? 3 - Math.pow(1 - clamp((sec - .1) / 2.95), 2.4) : p) * STEP, give = clamp((sec - GIVE[0]) / (GIVE[1] - GIVE[0]));
  const tone = tones[dark ? 'dark' : 'light'], c1 = tmp.c1 || (tmp.c1 = new T.Color()), c2 = tmp.c2 || (tmp.c2 = new T.Color());
  root.style.setProperty('--page', `#${c1.set(tone[i]).lerp(c2.set(tone[i + 1]), f).getHexString()}`);
  paperShadow.opacity = dark ? .5 : .2; nicheMat.color.set(dark ? '#4A2B3F' : '#DDBC9F');

  /* ribbon down the page: its tip runs ahead of the reader, and on the last move comes to hang beside the box */
  const e = p - i, tip = i === 2 ? lerp(rests[2], rests[3], smooth(.1, 1.55, sec)) : lerp(rests[i], rests[i + 1], clamp(e * e * (3 - 2 * e))) * (p < .001 ? smooth(0, 1, clamp(intro / .8)) : 1);
  reveal.tip.value = tip > JOIN ? LEN + 9 : tip; reveal.head.value = -5; ribbon.visible = sec < SWING[0] + .06;

  /* story cards turn over as the ribbon reaches them */
  /* on a tall screen they take turns at the front, large enough to read */
  const turnT = deckT / 2.6, phase = Math.floor(turnT) + smooth(.70, 1, turnT % 1);
  cards.forEach((g, n) => {
    const d = deck[n], turn = smooth(.42 + n * .13, .78 + n * .13, p), away = smooth(1.15, 1.8, p), order = wide ? n : 2 - n, k = smooth(.42 + order * .13, .76 + order * .12, p);
    g.visible = p > .2 && p < 1.95; if (!g.visible) return label(tagsA[n], 0, 0, 0);
    g.position.set(d.x, -STEP + d.y + Math.sin(time * .8 + n * 1.6) * .06, 1.25 + Math.sin(k * Math.PI) * 1.5 + away * 1.2);
    g.scale.setScalar(d.s); g.rotation.set(-.05 - py * .18 + Math.sin(time * .6 + n) * .02, Math.PI * (1 - k) + px * .30 + Math.sin(time * .5 + n * 2) * .05 - away * .5, d.r);
    if (!wide) {
      const role = (((n - phase) % 3) + 3) % 3, j = Math.floor(role), m = role - j, A = ROLE[j], B = ROLE[(j + 1) % 3], mid = Math.sin(m * Math.PI), v = (key) => lerp(A[key], B[key], m), x = v(0) * deck[2].x, z = v(1) - (j === 1 ? mid * .7 : 0), sz = d.s * v(2), near = DIST / (DIST - z);
      g.position.x = x; g.position.z += z - 1.25; g.scale.setScalar(sz); g.rotation.z = v(3);
      return label(tagsA[n], 0, d.y - .22 - CH * d.s * .5 * near - .12, smooth(.84, .97, p) * (1 - smooth(1.02, 1.15, p)) * (1 - smooth(.06, .30, Math.min(role, 3 - role))));
    }
    label(tagsA[n], d.x * DIST / (DIST - 1.25), (d.y - CH * d.s * .5) * DIST / (DIST - 1.25) - .22, smooth(.84, .97, p) * (1 - smooth(1.02, 1.15, p)));
  });

  /* the box: knocked by what lands in it, lifted a little each time the ribbon passes beneath */
  const S = win.s, spring = give > 0 ? back(give) : 0, out = clamp(spring), GS = S * lerp(wide ? 1.06 : .95, 1, smooth(0, .75, give)), bz = lerp(-1.0, wide ? 6.0 : lerp(3.7, 5.2, clamp((HX - 2.3) / 2.4)), spring), pull = (DIST - bz) / DIST;
  const goes = clamp((sec - ROUND[0]) / (ROUND[1] - ROUND[0])), round = ROUTE.length * (1 - Math.pow(1 - goes, 1.35)), raise = ROUTE.under.map(([a, l]) => { const x = (round - a + .5) / (l + 1); return x > 0 && x < 1 ? Math.sin(x * Math.PI) : 0; }), jolt = knock(sec), tight = smooth(CINCH[0], CINCH[1], sec), squeeze = after(sec, CINCH[0], .34);
  gift.visible = p > 2.02;
  boxPos.set(lerp(win.x, (win.x - (wide ? .75 : 0)) * pull, spring), y3 + lerp(win.y - win.h * .25, (win.y - .05) * pull, spring) + Math.sin(time * 1.1) * .06 * out + (Math.max(raise[0], raise[1]) * .17 - jolt * .055) * S, bz);
  gift.position.copy(boxPos); gift.scale.set(GS * (1 + squeeze * .012), GS * (1 - squeeze * .035), GS * (1 + squeeze * .012));
  gift.rotation.set(lerp(.78, .92, spring) + py * .10 * (1 + out) - raise[1] * .05 + jolt * .008, lerp(.14, .42, clamp(spring)) + spring * Math.PI * 2 + px * .22 * (1 + out) + Math.sin(time * .6) * .03 * out, spring * -.10 + raise[0] * .045 + jolt * .012 + squeeze * .012);
  const swing = clamp((sec - LID[0]) / (LID[1] - LID[0])), since = Math.max(0, sec - LID[1]);
  hinge.rotation.x = -1.92 * (1 - Math.pow(swing, 2.7)) - (swing >= 1 ? .15 * Math.exp(-9 * since) * Math.abs(Math.sin(14 * since)) : 0);
  gift.updateMatrixWorld(true);

  /* one length of ribbon: it swings over, runs round the box both ways, its tail drops in after it, and it is drawn tight */
  const tie = smooth(SWING[0], SWING[1], sec); route(tie, sec);
  const reach = sec < ROUND[0] ? (sec < SWING[0] ? tip - JOIN : lerp(lead.hang, lead.span, Math.pow(clamp((sec - SWING[0]) / (ROUND[0] - SWING[0])), 1.7))) : lead.span + round * GS, tail = Math.pow(clamp((sec - TAIL[0]) / (TAIL[1] - TAIL[0])), 1.8) * (lead.span + ROUTE.knot * GS);
  drawLead(tail, reach, tie, 1 - tight, Math.min(sec, CINCH[1])); tieBow(sec - BOW);

  /* pieces: drift in, hang in the air, then draw together, fall as one column, and part only at the box */
  const colX = win.x + .05, span = wide ? 1 : .80;
  items.forEach((it, n) => {
    const s = spots[n], card = n > 1, come = smooth(1.18 + n * .09, 1.82 + n * .05, p), [f0, f1] = FALL[n], join = smooth(n * .05, .86 + n * .05, sec), t = clamp((sec - f0) / (f1 - f0)), past = sec - f1;
    it.visible = come > .002 && sec < LID[1] + .25; if (!it.visible) return;
    lift[n] += ((hover === n && M === 0 ? 1 : 0) - lift[n]) * .12;
    const z = 1.5 + (n % 2) * .5 + lift[n] * 1.4, near = (DIST - z) / DIST, away = 1 - come, hang = 1 - join, size = (card ? 1.06 : lie(n).w) * GS, photo_ = !n && keep.g.flat;
    it.position.set(s.x * near + away * (n % 2 ? 5 : -5), -2 * STEP + s.y * near + Math.sin(time * .9 + n * 1.7) * .10 * hang - away * 3, z + away * 4);
    let w = s.w * near / ((DIST - z) / (DIST - 1.5));
    if (join > 0) { const cz = 1.7 - n * .12, cn = (DIST - cz) / DIST; tmp.set(colX * cn, camY + ([-.5, 1.2, 2.9, 4.4][n] * span + (wide ? 0 : .7)) * cn, cz); it.position.lerp(tmp, join); w = lerp(w, size * 1.15, join); }
    it.rotation.set((card || photo_ ? -py * .2 : .16 - py * .2) * hang, (px * .30 + Math.sin(time * .5 + n * 1.3) * (card ? .16 : .24)) * hang + lift[n] * .15 + away * 1.1 + Math.sin(join * Math.PI) * .5 * (n % 2 ? -1 : 1), [.10, -.09, .07, -.07][n] * hang + Math.sin(time * .55 + n * 2) * .04 * hang + away * (n % 2 ? -.8 : .8));
    if (t > 0) {
      const home = card ? hinge.matrixWorld : gift.matrixWorld;
      if (card) { tmp.set(n === 2 ? -.28 : .26, n === 2 ? -.066 : -.088, (n === 2 ? 1.64 : 1.54) + (past > 0 ? .07 * Math.exp(-9 * past) * Math.abs(Math.sin(15 * past)) : 0)).applyMatrix4(home); aim.copy(hinge.getWorldQuaternion(aim)).multiply(TUCK).multiply(tilt.setFromAxisAngle(LOOK, n === 2 ? .07 : -.06)); }
      else if (photo_) {
        /* comes down on its feet, gives a little hop and settles back into the shredded paper */
        const a = keep.lean + (past > 0 ? .16 * Math.exp(-6 * past) * Math.sin(15 * past) : 0), hop = past > 0 && past < .24 ? Math.sin(past / .24 * Math.PI) * .10 : 0;
        tmp.q = tmp.q || new T.Quaternion(); tilt.setFromAxisAngle(Yup, keep.turn); tmp.q.setFromAxisAngle(Xup, -a); tilt.multiply(tmp.q); aim.copy(gift.quaternion).multiply(tilt);
        axis.copy(Yup).applyQuaternion(tilt); tmp.set(keep.x, -.40 + hop, keep.z + .45).addScaledVector(axis, keep.g.tall * keep.w / 2).applyMatrix4(home);
      }
      else {
        /* lands on its foot, tips over, and rocks to rest */
        const L = lie(n), q = n ? it : keep.g, half = q.half * L.w, rd = q.round * L.w, k = clamp(past / TOPPLE), rest = Math.max(0, past - TOPPLE), over = lerp(.16, 1, Math.pow(k, 2.1)) - (k >= 1 ? .09 * Math.exp(-7 * rest) * Math.abs(Math.sin(13 * rest)) : 0), a = over * Math.PI / 2, hop = past > 0 && past < .24 ? Math.sin(past / .24 * Math.PI) * .11 : 0;
        heading.set(Math.sin(L.turn), 0, -Math.cos(L.turn)); axis.copy(Yup).multiplyScalar(Math.cos(a)).addScaledVector(heading, Math.sin(a));
        tmp.set(L.x, -.43, L.z).addScaledVector(heading, -half).addScaledVector(axis, half); tmp.y += rd * Math.sin(a) + hop; tmp.applyMatrix4(home);
        aim.copy(gift.quaternion).multiply(tilt.setFromAxisAngle(Yup, -L.turn)).multiply(tmp.q || (tmp.q = new T.Quaternion())); tmp.q.setFromAxisAngle(Xup, -a); aim.copy(gift.quaternion).multiply(tilt).multiply(tmp.q);
      }
      dir.set(0, card ? 0 : 1, card ? 1 : 0).transformDirection(home);
      const g = card ? Math.pow(t, 1.6) : t * t, y = lerp(it.position.y, tmp.y, g), d = (y - tmp.y) / Math.max(.3, dir.y), turn = smooth(.10, card ? .55 : .85, g);
      const zz = lerp(it.position.z, Math.min(it.position.z, tmp.z + dir.z * d + .6 * Math.max(0, d - 2) + (card ? .55 * smooth(1.05, 2.0, d) : 0)), smooth(0, .12, g));
      it.position.set(lerp(it.position.x, tmp.x * (DIST - zz) / (DIST - tmp.z), smooth(.08, card ? .55 : .78, g)), y, zz);
      w = lerp(w, size, turn); it.quaternion.slerp(aim, turn);
    }
    it.scale.setScalar(w);
  });

  /* seal: the dot of the question. It leads the ribbon down the page, stays behind, and is the last thing to drop */
  along((i === 2 ? rests[2] : tip) + gap * lerp(1, .5, clamp(p - 2)) , seal.position); if (i === 2) along(rests[2] + gap, seal.position); seal.position.z += .35;
  let ss = lerp(1.0 * gap / 1.12, wide ? .80 : .62, smooth(0, .5, p));
  if (p < .5) ss *= Math.max(.001, back(clamp((intro - .72) / .28)));
  seal.rotation.set(-.12 + py * .3, px * .4, .1 - Math.min(p, 2) * Math.PI * 2);
  if (sec > SEAL[0]) {
    const t = clamp((sec - SEAL[0]) / (SEAL[1] - SEAL[0])), press = after(sec, SEAL[1], .26), q = seal.q || (seal.q = new T.Quaternion()), r = seal.r || (seal.r = new T.Quaternion().setFromEuler(new T.Euler(-Math.PI / 2 + .16, -.06, 0)));
    seal.position.set(KX, TOP + .31 - press * .07, KZ + .03).applyMatrix4(gift.matrixWorld); seal.position.y += 8.5 * (1 - t * t); seal.position.z += 1.1 * (1 - t); ss = .80 * GS;
    seal.quaternion.copy(gift.quaternion).multiply(q.copy(r)); if (t < 1) { seal.rotateX((1 - t) * 1.5); seal.rotateZ((1 - t) * -.9); }
  }
  seal.scale.setScalar(Math.max(.001, ss));

  sun.position.set(-7, camY + 9, 15); sun.target.position.set(0, camY, 0);
  camera.position.set(px * .5, camY - py * .3, DIST); camera.lookAt(px * .12, camY, 0);
}

/* ------------------------------------------------ four stops: one gesture, one scene */
const stops = [...document.querySelectorAll('.scene')];
let goal = 0, travelling = false, quiet = 0, arrived = 0;
const go = (n) => {
  n = clamp(n, 0, 3); goal = n; const to = stops[n].offsetTop;
  if (still) { scrollTo(0, to); return; }
  const from = scrollY, at0 = from / H, packing = n === 3 && at0 < 2.9, leaving = n < 3 && at0 > 2.5;
  /* the move to the last tile carries the whole packing, so it takes its time */
  travelling = true; const t0 = performance.now(), D = packing ? DUR * 1000 + Math.max(0, 2 - at0) * 700 : leaving ? 2400 : 1250;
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
$('theme').addEventListener('click', () => { root.dataset.theme = root.dataset.theme === 'dark' ? 'light' : 'dark'; try { localStorage.setItem('yn-sample6-theme', root.dataset.theme); } catch (e) { /* private mode */ } $('theme').setAttribute('aria-pressed', String(root.dataset.theme === 'dark')); dirty = true; });
$('theme').setAttribute('aria-pressed', String(root.dataset.theme === 'dark'));

let last = performance.now(), shownStop = -1;
function frame(now) {
  requestAnimationFrame(frame);
  if (document.hidden) return;
  pace(now - last); const dt = Math.min(.05, (now - last) / 1000); last = now;
  const target = clamp(scrollY / H, 0, 3);
  p = still ? Math.round(target) : p + (target - p) * (1 - Math.exp(-dt * 9)); if (Math.abs(target - p) < .0004) p = target;
  intro = Math.min(1, intro + dt / 2);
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
window.__scene = { get: () => ({ p, pack, samples: renderer.getContext().getParameter(renderer.getContext().SAMPLES), goal }), set: (a, b) => { p = a; pack = b; intro = 1; compose(1); renderer.render(scene, camera); }, info: () => renderer.info.render, solo: (n) => { compose(1); const was = scene.children.map((o) => o.visible); scene.children.forEach((o) => { if (!o.isLight) o.visible = o === items[n]; }); renderer.shadowMap.needsUpdate = true; renderer.render(scene, camera); scene.children.forEach((o, i) => { o.visible = was[i]; }); } };

/* Draw every scene once before the first is shown, so none of them hitches on arrival */
let begun = false;
const begin = () => {
  if (begun) return; begun = true; layout();
  if (!still) for (const [a, b] of [[.6, 0], [1, 0], [1.6, 0], [2, 0], [2.15, 0], [2.25, 0], [2.35, 0], [2.45, 0], [2.6, 0], [2.76, 0], [2.9, 0], [3, 0]]) { p = a; pack = b; compose(0); renderer.render(scene, camera); }
  p = still ? p : clamp(scrollY / H, 0, 3); pack = 0; last = performance.now(); compose(0); renderer.render(scene, camera);
  root.classList.add('live'); requestAnimationFrame(frame);
};
let rt; addEventListener('resize', () => { clearTimeout(rt); rt = setTimeout(() => { if (coarse && canvas.clientWidth === W) return; layout(); }, 80); });
T.DefaultLoadingManager.onLoad = begin; setTimeout(begin, 2500);
