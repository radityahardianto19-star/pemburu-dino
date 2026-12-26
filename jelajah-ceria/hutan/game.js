import * as THREE from 'three';
import { GLTFLoader } from 'three/addons/loaders/GLTFLoader.js';
import { Sky } from 'three/addons/objects/Sky.js';
import { Water } from 'three/addons/objects/Water.js';
import { mergeGeometries } from 'three/addons/utils/BufferGeometryUtils.js';
import * as C from '../common.js';

const Q = C.getQuality(), HI = Q === 'tinggi';
const $ = id => document.getElementById(id);
const rnd = (a, b) => a + Math.random() * (b - a);
const clamp = (x, a, b) => Math.max(a, Math.min(b, x));
const sstep = (a, b, x) => { const t = clamp((x - a) / (b - a), 0, 1); return t * t * (3 - 2 * t); };
// angka acak tetap supaya hutan selalu sama
let seed = 7; const srnd = (a, b) => { seed = (seed * 16807) % 2147483647; return a + (seed / 2147483647) * (b - a); };

// ---------------- Medan ----------------
const POND = { x: -30, z: -34, r: 13 }; const SHORE = POND.r + 2.6;
const LIMIT = 70;
function H(x, z) {
  let h = Math.sin(x * 0.045 + 1.3) * Math.cos(z * 0.038 - 0.7) * 2.4 + Math.sin(x * 0.11 + z * 0.07) * 0.8 + Math.cos(z * 0.13 - x * 0.05) * 0.6 + Math.sin(x * 0.23) * Math.sin(z * 0.21) * 0.25;
  h *= 0.25 + 0.75 * sstep(6, 34, Math.hypot(x, z));
  const dp = Math.hypot(x - POND.x, z - POND.z);
  h = h + (-2.4 - h) * (1 - sstep(POND.r - 5, POND.r + 7, dp));
  const r = Math.hypot(x, z); if (r > LIMIT + 4) h += (r - LIMIT - 4) * 0.3;
  return h;
}

// ---------------- Renderer & scene ----------------
const renderer = new THREE.WebGLRenderer({ antialias: HI, powerPreference: 'high-performance' });
let PR = HI ? Math.min(devicePixelRatio, 1.75) : Math.min(devicePixelRatio, 1);
renderer.setPixelRatio(PR);
renderer.setSize(innerWidth, innerHeight);
renderer.toneMapping = THREE.ACESFilmicToneMapping; renderer.toneMappingExposure = 0.55;
renderer.shadowMap.enabled = true; renderer.shadowMap.type = HI ? THREE.PCFSoftShadowMap : THREE.PCFShadowMap;
document.body.prepend(renderer.domElement);
const scene = new THREE.Scene();
scene.fog = new THREE.FogExp2(0xb3cad0, HI ? 0.0085 : 0.012);
const camera = new THREE.PerspectiveCamera(55, innerWidth / innerHeight, 0.1, 420);

// Langit + matahari
const sky = new Sky(); sky.scale.setScalar(4000);
const su = sky.material.uniforms; su.turbidity.value = 5; su.rayleigh.value = 1.3; su.mieCoefficient.value = 0.004; su.mieDirectionalG.value = 0.85;
const sunDir = new THREE.Vector3().setFromSphericalCoords(1, THREE.MathUtils.degToRad(90 - 32), THREE.MathUtils.degToRad(150));
su.sunPosition.value.copy(sunDir);
scene.add(sky);
const pmrem = new THREE.PMREMGenerator(renderer);
{ const s2 = new THREE.Scene(); const sk2 = sky.clone(); s2.add(sk2); scene.environment = pmrem.fromScene(s2, 0, 0.1, 1000).texture; }
scene.environmentIntensity = 0.75;
const sun = new THREE.DirectionalLight(0xfff1d6, 2.7);
sun.castShadow = true; sun.shadow.mapSize.setScalar(HI ? 2048 : 1024);
const sc = sun.shadow.camera; sc.left = -28; sc.right = 28; sc.top = 28; sc.bottom = -28; sc.near = 1; sc.far = 140;
sun.shadow.bias = -0.0004; sun.shadow.normalBias = 0.04;
scene.add(sun, sun.target);
scene.add(new THREE.HemisphereLight(0xcfe6ff, 0x3a4a22, 0.35));

// ---------------- Pemuatan ----------------
const LD = C.loader({ icon: '🌳', text: 'Penjaga Hutan' });
const mgr = new THREE.LoadingManager();
mgr.onProgress = (u, a, b) => LD.set(a / b * 0.9, 'Memuat hutan… ' + a + '/' + b);
const tl = new THREE.TextureLoader(mgr), gl = new GLTFLoader(mgr);
const tex = (f, rep, srgb = true) => { const t = tl.load('../assets/' + f); t.wrapS = t.wrapT = THREE.RepeatWrapping; if (rep) t.repeat.set(rep, rep); if (srgb) t.colorSpace = THREE.SRGBColorSpace; t.anisotropy = HI ? 8 : 2; return t; };
const T = { grass: tex('grass.webp', 90), bark: tex('bark.webp'), leaf: tex('leaf.webp'), water: tex('waternormals.webp', 0, false) };
T.leaf.wrapS = T.leaf.wrapT = THREE.ClampToEdgeWrapping;
const M = {};
['fox', 'horse', 'parrot', 'stork', 'flamingo', 'fruit'].forEach(n => gl.load('../assets/' + n + '.glb', g => M[n] = g));

// ---------------- Membangun dunia ----------------
function buildTerrain() {
  const seg = HI ? 200 : 110, size = 280;
  const g = new THREE.PlaneGeometry(size, size, seg, seg); g.rotateX(-Math.PI / 2);
  const p = g.attributes.position, col = new Float32Array(p.count * 3), c = new THREE.Color();
  for (let i = 0; i < p.count; i++) {
    const x = p.getX(i), z = p.getZ(i), y = H(x, z); p.setY(i, y);
    const n = 0.5 + 0.5 * Math.sin(x * 0.07 + Math.cos(z * 0.05) * 2) * Math.cos(z * 0.09);
    c.setRGB(0.46 + n * 0.14, 0.58 + n * 0.12, 0.34 + n * 0.06);
    const dp = Math.hypot(x - POND.x, z - POND.z);
    if (dp < POND.r + 4) c.lerp(new THREE.Color(0.42, 0.36, 0.26), 1 - sstep(POND.r, POND.r + 4, dp));
    col.set([c.r, c.g, c.b], i * 3);
  }
  g.setAttribute('color', new THREE.BufferAttribute(col, 3)); g.computeVertexNormals();
  const m = new THREE.Mesh(g, new THREE.MeshStandardMaterial({ map: T.grass, vertexColors: true, roughness: 1, metalness: 0 }));
  m.receiveShadow = true; scene.add(m);
}

const blockers = []; // {x,z,r}
function okSpot(x, z, minCenter = 13) {
  if (Math.hypot(x, z) < minCenter) return false;
  if (Math.hypot(x - POND.x, z - POND.z) < POND.r + 3) return false;
  for (const s of SPOTS) if (Math.hypot(x - s[0], z - s[1]) < 7) return false;
  return true;
}
const SPOTS = [[20, 8], [-22, 20], [6, -16], [-12, -26], [0, 0]];

let grassMat = null;
function buildGrass() {
  const count = HI ? 70000 : 16000, R = HI ? 58 : 42;
  const GH = 0.34; const bg = new THREE.PlaneGeometry(0.06, GH, 1, 4); bg.translate(0, GH / 2, 0);
  const bp = bg.attributes.position, bc = new Float32Array(bp.count * 3);
  for (let i = 0; i < bp.count; i++) { const t = bp.getY(i) / GH; bp.setX(i, bp.getX(i) * (1 - t * 0.9)); const k = 0.35 + 0.65 * t; bc.set([0.30 * k + 0.05, 0.50 * k + 0.06, 0.16 * k + 0.02], i * 3); }
  bg.setAttribute('color', new THREE.BufferAttribute(bc, 3)); bg.computeVertexNormals();
  grassMat = new THREE.MeshStandardMaterial({ vertexColors: true, side: THREE.DoubleSide, roughness: 0.9 });
  grassMat.onBeforeCompile = sh => {
    sh.uniforms.uTime = { value: 0 }; grassMat.userData.sh = sh;
    sh.vertexShader = 'uniform float uTime;\n' + sh.vertexShader.replace('#include <begin_vertex>', `#include <begin_vertex>
      float hh = position.y/0.34; vec4 wp = instanceMatrix*vec4(0.,0.,0.,1.);
      float w = sin(uTime*1.6 + wp.x*0.33 + wp.z*0.21)*0.6 + sin(uTime*3.3 + wp.x*1.7 + wp.z*0.9)*0.2;
      transformed.x += w*hh*hh*0.16; transformed.z += w*hh*hh*0.07;
      vNormal = normalize(mix(vNormal, vec3(0.,1.,0.), 0.6));`);
  };
  const im = new THREE.InstancedMesh(bg, grassMat, count);
  const m = new THREE.Matrix4(), q = new THREE.Quaternion(), s = new THREE.Vector3(), v = new THREE.Vector3(), e = new THREE.Euler(), c = new THREE.Color();
  let n = 0, tries = 0;
  while (n < count && tries < count * 3) {
    tries++;
    const a = Math.random() * Math.PI * 2, r = Math.sqrt(Math.random()) * R, x = Math.cos(a) * r, z = Math.sin(a) * r;
    if (Math.hypot(x - POND.x, z - POND.z) < SHORE - 0.6) continue;
    v.set(x, H(x, z) - 0.02, z); e.set(rnd(-0.25, 0.25), Math.random() * 6.3, rnd(-0.25, 0.25)); q.setFromEuler(e);
    const sc = rnd(0.6, 1.25) * (0.55 + 0.45 * sstep(4, 18, Math.hypot(x, z))); s.set(sc, sc * rnd(0.8, 1.3), sc); m.compose(v, q, s); im.setMatrixAt(n, m);
    c.setHSL(rnd(0.2, 0.27), rnd(0.45, 0.65), rnd(0.75, 1.05)); im.setColorAt(n, c); n++;
  }
  im.count = n; im.receiveShadow = true; im.frustumCulled = false; scene.add(im);
}

function treeGeoms(kind) {
  const hgt = kind === 1 ? 9 : 7;
  const trunk = new THREE.CylinderGeometry(0.16, 0.36, hgt, 9, 6); trunk.translate(0, hgt / 2, 0);
  const tp = trunk.attributes.position; // sedikit bengkok
  for (let i = 0; i < tp.count; i++) { const y = tp.getY(i); tp.setX(i, tp.getX(i) + Math.sin(y * 0.6) * 0.12); }
  const uv = trunk.attributes.uv; for (let i = 0; i < uv.count; i++) uv.setXY(i, uv.getX(i) * 2, uv.getY(i) * 4);
  trunk.computeVertexNormals();
  const cards = [], center = new THREE.Vector3(0, hgt - 1.6, 0), rx = kind === 1 ? 1.7 : 2.4, ry = kind === 1 ? 3 : 1.9;
  const nc = kind === 1 ? 32 : 28;
  for (let i = 0; i < nc; i++) {
    const p = new THREE.PlaneGeometry(3.1, 3.1);
    p.rotateX(rnd(-1.4, 1.4)); p.rotateY(rnd(0, 6.3)); p.rotateZ(rnd(-0.6, 0.6));
    const u = rnd(0, 6.3), w = rnd(-1, 1), k = Math.sqrt(1 - w * w) * rnd(0.55, 1);
    p.translate(center.x + Math.cos(u) * k * rx, center.y + w * ry, center.z + Math.sin(u) * k * rx);
    cards.push(p);
  }
  const leaves = mergeGeometries(cards);
  const lp = leaves.attributes.position, ln = leaves.attributes.normal, t = new THREE.Vector3();
  for (let i = 0; i < lp.count; i++) { t.set(lp.getX(i), lp.getY(i) - center.y, lp.getZ(i)).normalize(); ln.setXYZ(i, t.x, t.y * 0.8 + 0.2, t.z); }
  return { trunk, leaves };
}
function buildTrees() {
  const barkMat = new THREE.MeshStandardMaterial({ map: T.bark, color: 0x9a8a78, roughness: 0.95 });
  const leafMat = new THREE.MeshStandardMaterial({ map: T.leaf, alphaTest: 0.45, side: THREE.DoubleSide, roughness: 0.75, color: 0xffffff });
  leafMat.onBeforeCompile = sh => { // daun bergoyang pelan
    sh.uniforms.uTime = { value: 0 }; leafMat.userData.sh = sh;
    sh.vertexShader = 'uniform float uTime;\n' + sh.vertexShader.replace('#include <begin_vertex>', `#include <begin_vertex>
      vec4 wp = instanceMatrix*vec4(0.,0.,0.,1.); float k = max(position.y-3.0,0.)*0.025;
      transformed.x += sin(uTime*1.1 + wp.x*0.2 + position.y)*k; transformed.z += cos(uTime*0.9 + wp.z*0.2 + position.x)*k;`);
  };
  const depth = new THREE.MeshDepthMaterial({ depthPacking: THREE.RGBADepthPacking, map: T.leaf, alphaTest: 0.45 });
  const count = HI ? 260 : 140;
  const pos = [[-24.5, 19.2, 1.35, 0.4, 0]];
  let tries = 0;
  while (pos.length < count && tries < 6000) {
    tries++;
    const a = srnd(0, 6.283), r = srnd(16, 125), x = Math.cos(a) * r, z = Math.sin(a) * r;
    if (!okSpot(x, z, 16)) continue;
    if (pos.some(p => Math.hypot(p[0] - x, p[1] - z) < 4.2)) continue;
    pos.push([x, z, srnd(0.75, 1.45), srnd(0, 6.3), srnd(0, 1) < 0.35 ? 1 : 0]);
  }
  for (const kind of [0, 1]) {
    const g = treeGeoms(kind), list = pos.filter(p => p[4] === kind);
    const it = new THREE.InstancedMesh(g.trunk, barkMat, list.length), il = new THREE.InstancedMesh(g.leaves, leafMat, list.length);
    const m = new THREE.Matrix4(), q = new THREE.Quaternion(), c = new THREE.Color();
    list.forEach((p, i) => {
      q.setFromAxisAngle(new THREE.Vector3(0, 1, 0), p[3]);
      m.compose(new THREE.Vector3(p[0], H(p[0], p[1]) - 0.2, p[1]), q, new THREE.Vector3(p[2], p[2] * srnd(0.9, 1.15), p[2]));
      it.setMatrixAt(i, m); il.setMatrixAt(i, m);
      c.setHSL(srnd(0.2, 0.3), srnd(0.25, 0.5), srnd(0.62, 0.95)); il.setColorAt(i, c);
      if (Math.hypot(p[0], p[1]) < LIMIT + 6) blockers.push({ x: p[0], z: p[1], r: 0.55 * p[2] });
    });
    it.castShadow = il.castShadow = true; it.receiveShadow = il.receiveShadow = true; il.customDepthMaterial = depth;
    scene.add(it, il);
  }
  // semak
  const bush = []; for (let i = 0; i < 7; i++) { const p = new THREE.PlaneGeometry(1.4, 1.4); p.rotateX(rnd(-1.2, 1.2)); p.rotateY(rnd(0, 6.3)); p.translate(rnd(-0.5, 0.5), rnd(0.35, 0.8), rnd(-0.5, 0.5)); bush.push(p); }
  const bg = mergeGeometries(bush), bn = bg.attributes.normal, bpp = bg.attributes.position;
  for (let i = 0; i < bn.count; i++) { const t = new THREE.Vector3(bpp.getX(i), bpp.getY(i) - 0.3, bpp.getZ(i)).normalize(); bn.setXYZ(i, t.x, t.y, t.z); }
  const nb = HI ? 260 : 120, ib = new THREE.InstancedMesh(bg, leafMat, nb), m = new THREE.Matrix4(), c = new THREE.Color();
  for (let i = 0; i < nb; i++) {
    let x, z, k = 0; do { const a = srnd(0, 6.283), r = srnd(10, 80); x = Math.cos(a) * r; z = Math.sin(a) * r; k++; } while (!okSpot(x, z, 10) && k < 30);
    const s = srnd(0.7, 1.6); m.compose(new THREE.Vector3(x, H(x, z) - 0.1, z), new THREE.Quaternion().setFromAxisAngle(new THREE.Vector3(0, 1, 0), srnd(0, 6)), new THREE.Vector3(s, s, s));
    ib.setMatrixAt(i, m); c.setHSL(srnd(0.18, 0.3), 0.45, srnd(0.6, 0.9)); ib.setColorAt(i, c);
  }
  ib.castShadow = true; ib.receiveShadow = true; ib.customDepthMaterial = depth; scene.add(ib);
}

function buildRocksFlowers() {
  const rg = new THREE.IcosahedronGeometry(1, 3), rp = rg.attributes.position;
  for (let i = 0; i < rp.count; i++) { const x = rp.getX(i), y = rp.getY(i), z = rp.getZ(i); const k = 1 + 0.18 * Math.sin(x * 3.1 + y * 2.3) + 0.1 * Math.sin(z * 5.7 + x * 4.1); rp.setXYZ(i, x * k, y * k * 0.62, z * k); }
  rg.computeVertexNormals();
  const n = 46, ir = new THREE.InstancedMesh(rg, new THREE.MeshStandardMaterial({ color: 0x8b8a82, roughness: 0.92, map: T.bark }), n), m = new THREE.Matrix4(), c = new THREE.Color();
  for (let i = 0; i < n; i++) {
    let x, z; if (i < 14) { const a = (i / 14) * 6.283 + srnd(-0.2, 0.2); x = POND.x + Math.cos(a) * (POND.r + srnd(0.5, 2.5)); z = POND.z + Math.sin(a) * (POND.r + srnd(0.5, 2.5)); }
    else { let k = 0; do { const a = srnd(0, 6.283), r = srnd(12, 90); x = Math.cos(a) * r; z = Math.sin(a) * r; k++; } while (!okSpot(x, z, 12) && k < 30); }
    const s = i < 14 ? srnd(0.35, 0.9) : srnd(0.4, 1.8);
    m.compose(new THREE.Vector3(x, H(x, z) - 0.15 * s, z), new THREE.Quaternion().setFromEuler(new THREE.Euler(srnd(0, 0.4), srnd(0, 6), 0)), new THREE.Vector3(s, s, s));
    ir.setMatrixAt(i, m); c.setHSL(0.1, 0.06, srnd(0.7, 1)); ir.setColorAt(i, c);
    if (Math.hypot(x, z) < LIMIT) blockers.push({ x, z, r: s * 0.9 });
  }
  ir.castShadow = ir.receiveShadow = true; scene.add(ir);
  // bunga kecil
  const fg = new THREE.SphereGeometry(0.06, 6, 4); fg.translate(0, 0.32, 0);
  const sg = new THREE.CylinderGeometry(0.008, 0.008, 0.32, 3); sg.translate(0, 0.16, 0);
  const nf = HI ? 1400 : 500, ifl = new THREE.InstancedMesh(fg, new THREE.MeshStandardMaterial({ roughness: 0.6 }), nf), ist = new THREE.InstancedMesh(sg, new THREE.MeshStandardMaterial({ color: 0x3e6b2a }), nf);
  const cols = [0xffe14a, 0xffffff, 0xc58cff, 0xff8fb3, 0xffa040];
  for (let i = 0; i < nf; i++) {
    let x, z; const cx = srnd(-45, 45), cz = srnd(-45, 45); x = cx + srnd(-3, 3); z = cz + srnd(-3, 3);
    if (Math.hypot(x - POND.x, z - POND.z) < POND.r + 1) { x += 30; }
    const s = srnd(0.7, 1.3); m.compose(new THREE.Vector3(x, H(x, z), z), new THREE.Quaternion(), new THREE.Vector3(s, s, s));
    ifl.setMatrixAt(i, m); ist.setMatrixAt(i, m); ifl.setColorAt(i, c.set(cols[(srnd(0, 5) | 0)]));
  }
  scene.add(ifl, ist);
}

let water = null;
function buildWater() {
  const g = new THREE.CircleGeometry(POND.r + 4, 64);
  if (HI) {
    water = new Water(g, { textureWidth: 512, textureHeight: 512, waterNormals: T.water, sunDirection: sunDir.clone(), sunColor: 0xfff3d6, waterColor: 0x1f4d45, distortionScale: 1.4, fog: true, alpha: 0.95 });
    water.material.uniforms.size.value = 3;
  } else {
    T.water.repeat.set(4, 4);
    water = new THREE.Mesh(g, new THREE.MeshStandardMaterial({ color: 0x2c5a52, roughness: 0.06, metalness: 0.2, normalMap: T.water, normalScale: new THREE.Vector2(0.4, 0.4), envMapIntensity: 1.4 }));
  }
  water.rotation.x = -Math.PI / 2; water.position.set(POND.x, -0.85, POND.z); scene.add(water);
}

// ---------------- Kilau / penanda ----------------
function glowTex() {
  const cv = document.createElement('canvas'); cv.width = cv.height = 128; const x = cv.getContext('2d');
  const g = x.createRadialGradient(64, 64, 0, 64, 64, 64); g.addColorStop(0, 'rgba(255,255,220,1)'); g.addColorStop(0.25, 'rgba(255,240,150,.6)'); g.addColorStop(1, 'rgba(255,220,100,0)');
  x.fillStyle = g; x.fillRect(0, 0, 128, 128); const t = new THREE.CanvasTexture(cv); t.colorSpace = THREE.SRGBColorSpace; return t;
}
const GLOW = glowTex();
function sparkle(size) { const s = new THREE.Sprite(new THREE.SpriteMaterial({ map: GLOW, blending: THREE.AdditiveBlending, depthWrite: false, transparent: true, fog: false })); s.scale.setScalar(size); return s; }
const beam = new THREE.Mesh(new THREE.CylinderGeometry(0.6, 1.1, 40, 24, 1, true), new THREE.ShaderMaterial({
  transparent: true, depthWrite: false, blending: THREE.AdditiveBlending, side: THREE.DoubleSide,
  uniforms: { t: { value: 0 } },
  vertexShader: 'varying float vy; void main(){ vy=position.y/40.+0.5; gl_Position=projectionMatrix*modelViewMatrix*vec4(position,1.); }',
  fragmentShader: 'uniform float t; varying float vy; void main(){ float a=(1.-vy)*(0.35+0.15*sin(t*3.+vy*12.)); gl_FragColor=vec4(1.,0.86,0.35,a*0.55); }'
}));
beam.position.y = 20; beam.visible = false;
const beamG = new THREE.Group(); beamG.add(beam); scene.add(beamG);

// ---------------- Karakter ----------------
function fitModel(gltf, size, axis = 'len') {
  const root = gltf.scene; const b = new THREE.Box3().setFromObject(root), s = b.getSize(new THREE.Vector3());
  const k = size / (axis === 'h' ? s.y : Math.max(s.x, s.z)); root.scale.setScalar(k);
  root.traverse(o => { if (o.isMesh) { o.castShadow = true; o.receiveShadow = true; if (o.material) { o.material.envMapIntensity = 0.8; } } });
  const g = new THREE.Group(); g.add(root); return g;
}
const mixers = [];
function animate(obj, clip, ts = 1) { const mx = new THREE.AnimationMixer(obj); const a = mx.clipAction(clip); a.timeScale = ts; a.play(); mixers.push(mx); return { mx, a }; }

let fox, foxAct = {}, foxCur = null;
const P = { x: 0, z: 4, rot: Math.PI, vx: 0, vz: 0, target: null };
function setFoxAnim(n, speed) {
  const a = foxAct[n]; if (!a) return;
  if (foxCur !== a) { a.reset().play(); if (foxCur) foxCur.crossFadeTo(a, 0.25, false); foxCur = a; }
  if (speed) a.timeScale = speed;
}

const animals = {};
function makeAnimals() {
  fox = fitModel(M.fox, 1.2); scene.add(fox);
  const fm = new THREE.AnimationMixer(fox); mixers.push(fm);
  M.fox.animations.forEach(c => foxAct[c.name] = fm.clipAction(c));
  setFoxAnim('Survey');
  const mk = (name, size, axis, ts) => { const o = fitModel(M[name], size, axis); scene.add(o); const an = animate(o.children[0], M[name].animations[0], ts); return { o, an }; };
  animals.kuda = mk('horse', 1.7, 'h', 1); animals.kuda.an.a.timeScale = 0; // berdiri diam
  animals.beo = mk('parrot', 0.55, 'len', 1);
  animals.bangau = mk('stork', 1.3, 'len', 1);
  animals.flamingo = [0, 1, 2].map(() => mk('flamingo', 1.2, 'len', rnd(0.8, 1.2)));
  animals.kuda.o.position.set(20, H(20, 8), 8); animals.kuda.o.rotation.y = -2.2;
  animals.beo.o.position.set(-22.6, H(-24.5, 19.2) + 6.4, 19.8);
  animals.bangau.o.position.set(6, H(6, -16) + 1.2, -16);
}

// buah hasil pindai
const FRUIT = { apple: 'Apel', mango: 'Mangga', melon: 'Melon', lemon: 'Lemon', pear: 'Pir', avocado: 'Alpukat' };
const FRUIT_E = { apple: '🍎', mango: '🥭', melon: '🍈', lemon: '🍋', pear: '🍐', avocado: '🥑' };
const fruitProto = {};
function prepFruit() {
  M.fruit.scene.traverse(o => { if (o.isMesh) { const n = (o.name || o.parent.name || '').toLowerCase(); const k = Object.keys(FRUIT).find(f => n.indexOf(f) >= 0); if (k && !fruitProto[k]) fruitProto[k] = o; } });
  Object.values(fruitProto).forEach(o => { o.geometry.computeBoundingBox(); });
}
const fruits = [];
function spawnFruit(kind, x, z) {
  const src = fruitProto[kind]; if (!src) return;
  const g = new THREE.Group(); const m = new THREE.Mesh(src.geometry, src.material); m.castShadow = true;
  const bb = src.geometry.boundingBox, s = bb.getSize(new THREE.Vector3()), k = (kind === 'melon' ? 0.34 : 0.24) / Math.max(s.x, s.y, s.z);
  m.scale.setScalar(k); m.position.copy(bb.getCenter(new THREE.Vector3()).multiplyScalar(-k)); g.add(m);
  const sp = sparkle(1.3); g.add(sp);
  g.position.set(x, H(x, z) + 0.45, z); scene.add(g);
  fruits.push({ g, kind, x, z, t: Math.random() * 6 });
}

// ---------------- Misi ----------------
const SAVE = 'hutan_v2';
const S = C.load(SAVE, { step: 0, friends: {}, known: {}, have: {} });
const FR = [['kuda', '🐴', 'Kuda'], ['beo', '🦜', 'Burung Beo'], ['bangau', '🕊️', 'Bangau'], ['flamingo', '🦩', 'Flamingo']];
function drawFriends() { $('friends').innerHTML = FR.map(f => '<div class="' + (S.friends[f[0]] ? 'ok' : '') + '" title="' + f[2] + '">' + f[1] + '</div>').join(''); }
function drawFruit() {
  const need = MIS[S.step] && MIS[S.step].need; const el = $('fruit');
  if (need) { el.style.display = 'block'; el.textContent = FRUIT_E[need[0]] + ' ' + Math.min(S.have[need[0]] || 0, need[1]) + ' / ' + need[1]; }
  else el.style.display = 'none';
}
const STORK_PATH = [[6, -16], [-4, -10], [-12, -20], [-20, -24]];
const MIS = [
  { say: 'Halo! Kamu Rubah Kecil, penjaga hutan. Ayo bantu teman-teman hewan!', auto: 1 },
  { say: 'Kuda sedang lapar. Cari tiga apel merah yang berkilau, lalu bawa ke kuda.', need: ['apple', 3], spawn: [[14, 18], [26, 0], [9, 2]], to: [20, 8], friend: 'kuda', done: 'Terima kasih! Kuda sudah kenyang dan kuat lagi. Kuda suka sekali makan apel.' },
  { say: 'Burung beo di pohon tinggi ingin makan mangga. Cari dua mangga untuknya.', need: ['mango', 2], spawn: [[-14, 26], [-28, 12]], to: [-22, 20], friend: 'beo', done: 'Hore! Burung beo senang. Burung beo bisa meniru suara, lho!' },
  { say: 'Bangau ingin menunjukkan kolam rahasia. Ayo ikuti bangau!', follow: 1, friend: 'bangau', done: 'Kita sampai di kolam rahasia!' },
  { say: 'Lihat, ada flamingo di kolam! Dekati tepi kolam pelan-pelan.', to: [POND.x + SHORE + 1.2, POND.z + 4], friend: 'flamingo', done: 'Flamingo jadi temanmu! Warnanya merah muda karena makanannya.' },
  { say: 'Hebat! Semua teman sudah kamu bantu. Ayo kembali ke padang rumput di tengah hutan.', to: [0, 0], finale: 1 },
  { say: 'Hutan jadi senang! Sekarang jelajahi hutan dan kumpulkan buah-buahan untuk teman-temanmu.', free: 1 }
];
let storkI = 0, idle = 0, lastSay = '';
function target() {
  const m = MIS[S.step]; if (!m) return null;
  if (m.need && (S.have[m.need[0]] || 0) < m.need[1]) { const f = fruits.find(f => f.kind === m.need[0]); return f ? [f.x, f.z] : null; }
  if (m.follow) return STORK_PATH[storkI];
  if (m.free) { let best = null, bd = 1e9; fruits.forEach(f => { const d = Math.hypot(f.x - P.x, f.z - P.z); if (d < bd) { bd = d; best = [f.x, f.z]; } }); return best; }
  return m.to || null;
}
function speak(t) { lastSay = t; idle = 0; C.say(t); }
function startStep() {
  const m = MIS[S.step]; if (!m) return; drawFruit();
  speak(m.say);
  if (m.spawn) { const k = m.need[0]; const have = S.have[k] || 0; m.spawn.slice(have).forEach(p => spawnFruit(k, p[0], p[1])); }
  if (m.follow) { storkI = 0; }
  if (m.free) { for (let i = 0; i < 10; i++) freeFruit(); }
  if (m.auto) setTimeout(() => next(), 5200);
}
function freeFruit() { const ks = Object.keys(FRUIT); let x, z, k = 0; do { const a = rnd(0, 6.283), r = rnd(6, LIMIT - 6); x = Math.cos(a) * r; z = Math.sin(a) * r; k++; } while ((Math.hypot(x - POND.x, z - POND.z) < POND.r + 2 || blockers.some(b => Math.hypot(b.x - x, b.z - z) < b.r + 0.8)) && k < 40); spawnFruit(ks[(Math.random() * ks.length) | 0], x, z); }
function next() { S.step++; C.save(SAVE, S); startStep(); }
function befriend(k, msg) {
  S.friends[k] = true; C.save(SAVE, S); drawFriends(); C.fanfare(); speak(msg);
  const f = $('flash'); f.style.opacity = 0.35; setTimeout(() => f.style.opacity = 0, 120);
}
function checkMission(dt) {
  const m = MIS[S.step]; if (!m) return;
  // ambil buah
  for (let i = fruits.length - 1; i >= 0; i--) {
    const f = fruits[i]; if (Math.hypot(f.x - P.x, f.z - P.z) < 1.3) {
      scene.remove(f.g); fruits.splice(i, 1); S.have[f.kind] = (S.have[f.kind] || 0) + 1; S.known[f.kind] = (S.known[f.kind] || 0) + 1; C.save(SAVE, S);
      C.ding(m.free ? 990 : 880); drawFruit();
      if (m.need && f.kind === m.need[0]) { const h = S.have[f.kind]; speak(h >= m.need[1] ? FRUIT[f.kind] + '! Sudah cukup. Sekarang bawa ke ' + (m.friend === 'kuda' ? 'kuda' : 'burung beo') + '.' : FRUIT[f.kind] + '! Satu lagi… ' + h + ' dari ' + m.need[1] + '.'); }
      else if (m.free) { C.say(FRUIT[f.kind] + '!'); freeFruit(); }
    }
  }
  const tg = target();
  if (m.need && (S.have[m.need[0]] || 0) >= m.need[1] && m.to && Math.hypot(m.to[0] - P.x, m.to[1] - P.z) < 3.2) {
    S.have[m.need[0]] -= m.need[1]; befriend(m.friend, m.done); celebrate(m.friend); next(); return;
  }
  if (m.follow) {
    const p = STORK_PATH[storkI];
    if (Math.hypot(p[0] - P.x, p[1] - P.z) < 3.5) {
      storkI++; C.ding(700 + storkI * 120);
      if (storkI >= STORK_PATH.length) { befriend('bangau', m.done); next(); return; }
      C.say(['Bagus! Terus ikuti bangau.', 'Sedikit lagi!', 'Hampir sampai!'][Math.min(storkI - 1, 2)]);
    }
  }
  if (!m.need && !m.follow && m.to && Math.hypot(m.to[0] - P.x, m.to[1] - P.z) < 3.5) {
    if (m.friend) { befriend(m.friend, m.done); next(); return; }
    if (m.finale) { C.fanfare(); celebrate('all'); next(); return; }
  }
  idle += dt; if (idle > 28 && lastSay) { speak(lastSay); }
  return tg;
}
function clearSpots() {
  const pts = [...SPOTS, ...STORK_PATH]; MIS.forEach(m => { (m.spawn || []).forEach(p => pts.push(p)); if (m.to) pts.push(m.to); });
  for (let i = blockers.length - 1; i >= 0; i--) { const b = blockers[i]; if (Math.abs(b.x + 24.5) < 0.1 && Math.abs(b.z - 19.2) < 0.1) continue; if (pts.some(p => Math.hypot(p[0] - b.x, p[1] - b.z) < b.r + 1.8)) blockers.splice(i, 1); }
}
let party = 0;
function celebrate(who) { party = 6; if (who === 'kuda' || who === 'all') { animals.kuda.an.a.timeScale = 1; } }

// ---------------- Kontrol ----------------
const keys = {};
addEventListener('keydown', e => { keys[e.key.toLowerCase()] = true; });
addEventListener('keyup', e => { keys[e.key.toLowerCase()] = false; });
let camYaw = 0, camPitch = 0.32, camDist = 6.2, joy = null, drag = null;
const joyEl = $('joy'), joyIn = joyEl.firstElementChild;
const cv = renderer.domElement;
cv.addEventListener('pointerdown', e => {
  C.audio();
  if (e.pointerType === 'touch' && e.clientX < innerWidth * 0.45 && e.clientY > innerHeight * 0.35 && !joy) {
    joy = { id: e.pointerId, x: e.clientX, y: e.clientY, dx: 0, dy: 0 }; joyEl.style.display = 'block'; joyEl.style.left = e.clientX + 'px'; joyEl.style.top = e.clientY + 'px'; P.target = null; return;
  }
  drag = { id: e.pointerId, x: e.clientX, y: e.clientY, sx: e.clientX, sy: e.clientY, t: performance.now() };
});
addEventListener('pointermove', e => {
  if (joy && e.pointerId === joy.id) { let dx = e.clientX - joy.x, dy = e.clientY - joy.y; const l = Math.hypot(dx, dy), mx = 55; if (l > mx) { dx *= mx / l; dy *= mx / l; } joy.dx = dx / mx; joy.dy = dy / mx; joyIn.style.transform = 'translate(' + dx + 'px,' + dy + 'px)'; return; }
  if (drag && e.pointerId === drag.id) { camYaw -= (e.clientX - drag.x) * 0.006; camPitch = clamp(camPitch + (e.clientY - drag.y) * 0.004, 0.08, 0.95); drag.x = e.clientX; drag.y = e.clientY; }
});
function endP(e) {
  if (joy && e.pointerId === joy.id) { joy = null; joyEl.style.display = 'none'; joyIn.style.transform = ''; return; }
  if (drag && e.pointerId === drag.id) {
    if (Math.hypot(e.clientX - drag.sx, e.clientY - drag.sy) < 12 && performance.now() - drag.t < 450) tapMove(e.clientX, e.clientY);
    drag = null;
  }
}
addEventListener('pointerup', endP); addEventListener('pointercancel', endP);
addEventListener('wheel', e => { camDist = clamp(camDist + e.deltaY * 0.004, 3.5, 11); }, { passive: true });
const ray = new THREE.Raycaster();
function tapMove(x, y) {
  ray.setFromCamera(new THREE.Vector2(x / innerWidth * 2 - 1, -(y / innerHeight) * 2 + 1), camera);
  const o = ray.ray.origin.clone(), d = ray.ray.direction;
  for (let t = 0; t < 120; t += 0.4) { o.addScaledVector(d, 0.4); if (o.y < H(o.x, o.z)) { P.target = [o.x, o.z]; return; } }
}
$('hint').textContent = C.isTouch ? 'Geser jempol di kiri untuk berjalan, atau ketuk tanah.' : 'Klik tanah untuk berjalan, atau pakai tombol panah. Geser layar untuk memutar kamera.';
setTimeout(() => $('hint').style.display = 'none', 15000);

// ---------------- Tombol ----------------
$('bHome').onclick = () => location.href = '../';
$('bSay').onclick = () => { C.audio(); speak(lastSay || MIS[S.step].say); };
const muteIcon = () => $('bMute').textContent = C.isMuted() ? '🔇' : '🎵';
$('bMute').onclick = () => { C.setMuted(!C.isMuted()); C.sfxVolume(C.isMuted() ? 0 : 0.6); muteIcon(); }; muteIcon();
$('bQ').onclick = () => { C.setQuality(HI ? 'rendah' : 'tinggi'); C.bubble(HI ? 'Grafis ringan (lebih lancar). Memuat ulang…' : 'Grafis tinggi (lebih indah). Memuat ulang…'); setTimeout(() => location.reload(), 900); };
$('bQ').textContent = HI ? '✨' : '⚡';
$('bAlbum').onclick = () => {
  $('agF').innerHTML = FR.map(f => '<div class="' + (S.friends[f[0]] ? '' : 'no') + '"><b>' + f[1] + '</b>' + f[2] + '</div>').join('');
  $('agB').innerHTML = Object.keys(FRUIT).map(k => '<div class="' + (S.known[k] ? '' : 'no') + '"><b>' + FRUIT_E[k] + '</b>' + FRUIT[k] + (S.known[k] ? ' ×' + S.known[k] : '') + '</div>').join('');
  $('album').style.display = 'flex';
};
$('bAlbumX').onclick = () => $('album').style.display = 'none';

// ---------------- Loop ----------------
const clock = new THREE.Clock(); let time = 0, chirpT = 2, fpsAcc = 0, fpsN = 0;
const arrow = $('arrow'), tmpV = new THREE.Vector3();
function moveFox(dt) {
  let mx = 0, mz = 0, run = false;
  if (keys['w'] || keys['arrowup']) mz -= 1; if (keys['s'] || keys['arrowdown']) mz += 1; if (keys['a'] || keys['arrowleft']) mx -= 1; if (keys['d'] || keys['arrowright']) mx += 1;
  if (keys['shift']) run = true;
  if (joy) { mx = joy.dx; mz = joy.dy; run = Math.hypot(mx, mz) > 0.85; }
  let len = Math.hypot(mx, mz);
  if (len > 0.05) { P.target = null; const s = Math.sin(camYaw), c = Math.cos(camYaw); const wx = mx * c + mz * s, wz = -mx * s + mz * c; mx = wx; mz = wz; }
  else if (P.target) { mx = P.target[0] - P.x; mz = P.target[1] - P.z; len = Math.hypot(mx, mz); if (len < 0.4) { P.target = null; mx = mz = 0; } else { mx /= len; mz /= len; run = len > 6; len = 1; } }
  const sp = len > 0.05 ? (run ? 4.6 : 2.3) * Math.min(1, len) : 0;
  if (sp > 0) {
    const l = Math.hypot(mx, mz); P.x += mx / l * sp * dt; P.z += mz / l * sp * dt;
    const want = Math.atan2(mx, mz); let d = want - P.rot; d = Math.atan2(Math.sin(d), Math.cos(d)); P.rot += d * Math.min(1, dt * 10);
    setFoxAnim(run ? 'Run' : 'Walk', run ? 1.1 : sp / 2.3 * 1.2);
    if (!drag) { let dy = (P.rot + Math.PI) - camYaw; dy = Math.atan2(Math.sin(dy), Math.cos(dy)); camYaw += dy * Math.min(1, dt * 1.6); }
  } else setFoxAnim('Survey', 1);
  // tabrakan lembut
  for (const b of blockers) { const dx = P.x - b.x, dz = P.z - b.z, d = Math.hypot(dx, dz), r = b.r + 0.35; if (d < r && d > 0.001) { P.x = b.x + dx / d * r; P.z = b.z + dz / d * r; } }
  const dp = Math.hypot(P.x - POND.x, P.z - POND.z), pr = SHORE; if (dp < pr) { P.x = POND.x + (P.x - POND.x) / dp * pr; P.z = POND.z + (P.z - POND.z) / dp * pr; }
  const r = Math.hypot(P.x, P.z); if (r > LIMIT) { P.x *= LIMIT / r; P.z *= LIMIT / r; if (Math.random() < 0.01) C.bubble('Hutannya terlalu lebat di sana. Ayo kembali!'); }
  fox.position.set(P.x, H(P.x, P.z), P.z); fox.rotation.y = P.rot;
}
function loop() {
  requestAnimationFrame(loop);
  const dt = Math.min(clock.getDelta(), 0.05); time += dt;
  if (started) moveFox(dt);
  mixers.forEach(m => m.update(dt));
  if (grassMat && grassMat.userData.sh) grassMat.userData.sh.uniforms.uTime.value = time;
  if (leafSh()) leafSh().uniforms.uTime.value = time;
  if (water && water.material.uniforms && water.material.uniforms.time) water.material.uniforms.time.value += dt * 0.5; else if (water) { T.water.offset.x += dt * 0.01; T.water.offset.y += dt * 0.006; }
  // buah berputar
  fruits.forEach(f => { f.t += dt; f.g.children[0].rotation.y += dt; f.g.position.y = H(f.x, f.z) + 0.42 + Math.sin(f.t * 2.2) * 0.07; f.g.children[1].material.opacity = 0.65 + Math.sin(f.t * 4) * 0.3; });
  // hewan
  if (animals.beo) {
    const b = animals.beo.o; if (S.friends.beo) { b.position.set(P.x + Math.cos(time * 0.9) * 3, H(P.x, P.z) + 3 + Math.sin(time * 2) * 0.4, P.z + Math.sin(time * 0.9) * 3); b.rotation.y = -time * 0.9; animals.beo.an.a.timeScale = 1; }
    else { animals.beo.an.a.timeScale = 0.15; }
    const k = animals.kuda.o; if (S.friends.kuda) { const a = time * 0.35; k.position.set(20 + Math.cos(a) * 7, 0, 8 + Math.sin(a) * 7); k.position.y = H(k.position.x, k.position.z); k.rotation.y = -a; animals.kuda.an.a.timeScale = 0.75; }
    const st = animals.bangau.o, m = MIS[S.step];
    if (m && m.follow) { const p = STORK_PATH[storkI] || STORK_PATH[STORK_PATH.length - 1]; tmpV.set(p[0], H(p[0], p[1]) + 1.6 + Math.sin(time * 2) * 0.3, p[1]); st.position.lerp(tmpV, Math.min(1, dt * 1.4)); st.rotation.y = Math.atan2(P.x - st.position.x, P.z - st.position.z); }
    else if (S.friends.bangau) { const a = time * 0.4 + 2; st.position.set(POND.x + Math.cos(a) * 9, 5 + Math.sin(time) * 0.5, POND.z + Math.sin(a) * 9); st.rotation.y = -a; }
    else { st.position.y = H(st.position.x, st.position.z) + 1.4 + Math.sin(time * 2) * 0.25; }
    animals.flamingo.forEach((f, i) => { const a = time * (0.3 + i * 0.05) + i * 2.1, rr = 5 + i * 2; f.o.position.set(POND.x + Math.cos(a) * rr, 1.6 + i * 0.7 + Math.sin(time * 1.3 + i) * 0.3, POND.z + Math.sin(a) * rr); f.o.rotation.y = -a; });
  }
  // penanda tujuan
  const tg = started ? checkMission(dt) : null;
  if (tg) {
    beam.visible = true; beamG.position.set(tg[0], H(tg[0], tg[1]), tg[1]); beam.material.uniforms.t.value = time;
    const ang = Math.atan2(tg[0] - P.x, tg[1] - P.z); const rel = ang - (camYaw + Math.PI);
    arrow.style.transform = 'rotate(' + (-rel * 180 / Math.PI) + 'deg)'; arrow.style.opacity = Math.hypot(tg[0] - P.x, tg[1] - P.z) < 4 ? 0.25 : 0.95;
  } else { beam.visible = false; arrow.style.opacity = 0; }
  if (party > 0) { party -= dt; fox.position.y += Math.abs(Math.sin(time * 9)) * 0.35; }
  // kamera
  const fy = H(P.x, P.z);
  const cx = P.x + Math.sin(camYaw) * Math.cos(camPitch) * camDist, cz = P.z + Math.cos(camYaw) * Math.cos(camPitch) * camDist;
  let cy = fy + 1.1 + Math.sin(camPitch) * camDist; cy = Math.max(cy, H(cx, cz) + 0.6);
  camera.position.lerp(tmpV.set(cx, cy, cz), Math.min(1, dt * 6)); camera.lookAt(P.x, fy + 0.7, P.z);
  // bayangan ikut pemain
  sun.position.set(P.x + sunDir.x * 60, fy + sunDir.y * 60, P.z + sunDir.z * 60); sun.target.position.set(P.x, fy, P.z);
  // suara burung
  if (started) { chirpT -= dt; if (chirpT < 0) { chirpT = rnd(2.5, 8); C.chirp(); } }
  renderer.render(scene, camera);
  // turunkan resolusi bila lambat
  fpsAcc += dt; fpsN++; if (fpsAcc > 3) { const fps = fpsN / fpsAcc; fpsAcc = 0; fpsN = 0; if (fps < 26 && PR > 0.7) { PR = Math.max(0.7, PR - 0.2); renderer.setPixelRatio(PR); } }
}
let leafShRef = null; function leafSh() { return leafShRef; }

addEventListener('resize', () => { camera.aspect = innerWidth / innerHeight; camera.updateProjectionMatrix(); renderer.setSize(innerWidth, innerHeight); });

let started = false;
mgr.onLoad = () => {
  try {
    LD.set(0.93, 'Menanam pohon…');
    buildTerrain(); buildGrass(); buildTrees(); buildRocksFlowers(); buildWater();
    scene.traverse(o => { if (o.isInstancedMesh && o.material.userData && o.material.map === T.leaf) { /* ref diambil saat compile */ } });
    clearSpots(); makeAnimals(); prepFruit(); drawFriends();
    // ambil referensi shader daun setelah kompilasi pertama
    renderer.compile(scene, camera);
    scene.traverse(o => { if (o.material && o.material.userData && o.material.userData.sh && o.material !== grassMat) leafShRef = o.material.userData.sh; });
    camera.position.set(0, 6, 14); camera.lookAt(0, 0, 0);
    // tempatkan buah misi yang tersimpan & hewan teman
    if (S.step >= MIS.length) S.step = MIS.length - 1;
    fox.position.set(P.x, H(P.x, P.z), P.z);
    LD.set(1, 'Siap!'); LD.done();
    $('start').style.display = 'flex';
    loop();
  } catch (e) { console.error(e); LD.set(1, 'Maaf, terjadi kesalahan: ' + e.message); }
};
$('bStart').onclick = () => {
  C.audio(); C.ambience('angin'); $('start').style.display = 'none'; started = true;
  startStep();
};
window.__game = { scene, camera, renderer, P, S };
