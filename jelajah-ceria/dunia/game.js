import * as THREE from 'three';
import { GLTFLoader } from 'three/addons/loaders/GLTFLoader.js';
import { clone as skClone } from 'three/addons/utils/SkeletonUtils.js';
import * as C from '../common.js';

const HI = C.getQuality() === 'tinggi';
const $ = id => document.getElementById(id);
const rnd = (a, b) => a + Math.random() * (b - a);
const D2R = Math.PI / 180;

// ---------------- Data tempat (panorama foto asli, CC0 dari Poly Haven via Wikimedia Commons) ----------------
const WM = 'https://upload.wikimedia.org/wikipedia/commons/thumb/';
const PL = [
  { id: 'mutianyu', n: 'Tembok Besar China', c: 'China', f: '🇨🇳', lat: 40.43, lon: 116.57, h: 'b/b7', file: 'Mutianyu_%E2%80%93_Panorama_%28Greg_Zaal_via_Poly_Haven%29.jpg', a: ['bangau', 'kuda', 'rubah'], fact: 'Tembok Besar China sangat panjang, lebih dari dua puluh ribu kilometer. Tembok ini dibangun selama ratusan tahun untuk melindungi negeri.' },
  { id: 'nagoya', n: 'Kastil Nagoya', c: 'Jepang', f: '🇯🇵', lat: 35.185, lon: 136.9, h: '2/22', file: 'Nagoya_wall_path_%E2%80%93_Panorama_%28Greg_Zaal_via_Poly_Haven%29.jpg', a: ['bangau', 'rubah', 'beo'], fact: 'Di atap Kastil Nagoya ada hiasan emas berbentuk ikan berkepala harimau. Namanya shachihoko.' },
  { id: 'shanghai', n: 'Kota Shanghai', c: 'China', f: '🇨🇳', lat: 31.24, lon: 121.49, h: '8/88', file: 'Shanghai_bund_%E2%80%93_Panorama_%28Greg_Zaal_via_Poly_Haven%29.jpg', a: ['bangau', 'beo', 'rubah'], fact: 'Shanghai adalah salah satu kota terbesar di dunia. Gedung-gedungnya tinggi sekali, ada yang menembus awan.' },
  { id: 'venesia', n: 'Venesia', c: 'Italia', f: '🇮🇹', lat: 45.434, lon: 12.338, h: '4/43', file: 'Piazza_san_marco_%E2%80%93_Panorama_%28Greg_Zaal_and_Rico_Cilliers_via_Poly_Haven%29.jpg', a: ['flamingo', 'bangau', 'beo'], fact: 'Venesia adalah kota di atas air. Orang bepergian naik perahu, salah satunya perahu panjang bernama gondola.' },
  { id: 'roma', n: 'Circus Maximus, Roma', c: 'Italia', f: '🇮🇹', lat: 41.886, lon: 12.485, h: 'b/bc', file: 'Circus_maximus_1_%E2%80%93_Panorama_%28Greg_Zaal_and_Rico_Cilliers_via_Poly_Haven%29.jpg', a: ['kuda', 'bangau', 'rubah'], fact: 'Dahulu kala, di lapangan ini ada lomba kereta kuda. Penontonnya lebih dari seratus ribu orang!' },
  { id: 'berlin', n: 'Gedung Reichstag, Berlin', c: 'Jerman', f: '🇩🇪', lat: 52.519, lon: 13.376, h: 'a/a6', file: 'Reichstag_1_%E2%80%93_Panorama_%28Greg_Zaal_via_Poly_Haven%29.jpg', a: ['rubah', 'bangau', 'kuda'], fact: 'Gedung Reichstag di Berlin punya kubah kaca yang besar. Orang bisa berjalan naik di dalam kubahnya.' },
  { id: 'lauter', n: 'Sungai Lauter', c: 'Jerman', f: '🇩🇪', lat: 48.27, lon: 9.48, h: '7/75', file: 'Lauter_Waterfall_%E2%80%93_Panorama_%28Greg_Zaal_via_Poly_Haven%29.jpg', a: ['rubah', 'bangau', 'kuda'], fact: 'Sungai Lauter di Jerman airnya jernih. Sungai ini mengalir melewati hutan dan air terjun kecil.' },
  { id: 'salju', n: 'Hutan Bersalju', c: 'Eropa', f: '❄️', lat: 50.06, lon: 19.94, h: '8/8f', file: 'Snowy_forest_%E2%80%93_Panorama_%28Adrian_Kubasa_via_Poly_Haven%29.jpg', a: ['rubah', 'kuda', 'rubah'], fact: 'Saat musim dingin, salju menutupi hutan. Rubah punya bulu tebal supaya tetap hangat.' },
  { id: 'fishhoek', n: 'Pantai Fish Hoek', c: 'Afrika Selatan', f: '🇿🇦', lat: -34.137, lon: 18.43, h: '2/2f', file: 'Fish_hoek_beach_%E2%80%93_Panorama_%28Greg_Zaal_and_Rico_Cilliers_via_Poly_Haven%29.jpg', a: ['flamingo', 'bangau', 'rubah'], fact: 'Di laut dekat pantai ini kadang ada paus yang lewat. Tidak jauh dari sini juga ada pantai tempat penguin tinggal.' },
  { id: 'savana', n: 'Cagar Alam Crystal Springs', c: 'Afrika Selatan', f: '🇿🇦', lat: -24.9, lon: 30.78, h: '8/8c', file: 'Waterbuck_trail_%E2%80%93_Panorama_%28Greg_Zaal_via_Poly_Haven%29.jpg', a: ['kuda', 'bangau', 'rubah'], fact: 'Cagar alam adalah tempat hewan liar dilindungi, supaya mereka bisa hidup aman di alam.' },
  { id: 'sterkspruit', n: 'Air Terjun Sterkspruit', c: 'Afrika Selatan', f: '🇿🇦', lat: -29.0, lon: 29.4, h: '8/8c', file: 'Sterkspruit_falls_%E2%80%93_Panorama_%28Greg_Zaal_via_Poly_Haven%29.jpg', a: ['bangau', 'rubah', 'beo'], fact: 'Air terjun ini ada di pegunungan Drakensberg. Drakensberg artinya Gunung Naga!' },
];
const img = (p, w) => WM + p.h + '/' + p.file + '/' + w + 'px-' + p.file;
const AN = {
  beo: { e: '🦜', n: 'Burung Beo', m: 'parrot', fly: 1, size: 1.3, fact: 'Burung beo pintar meniru suara!' },
  bangau: { e: '🕊️', n: 'Bangau', m: 'stork', fly: 1, size: 2.2, fact: 'Bangau punya kaki panjang dan bisa terbang sangat jauh.' },
  flamingo: { e: '🦩', n: 'Flamingo', m: 'flamingo', fly: 1, size: 2.2, fact: 'Flamingo berwarna merah muda karena makanannya, dan suka berdiri dengan satu kaki.' },
  kuda: { e: '🐴', n: 'Kuda', m: 'horse', fly: 0, size: 1.7, fact: 'Kuda bisa tidur sambil berdiri!' },
  rubah: { e: '🦊', n: 'Rubah', m: 'fox', fly: 0, size: 1.25, fact: 'Rubah punya telinga tajam untuk mendengar suara yang sangat kecil.' },
};
const SAVE = 'dunia_v2';
const S = C.load(SAVE, { done: {}, photos: {} });

// ---------------- Renderer ----------------
const renderer = new THREE.WebGLRenderer({ antialias: true });
renderer.setPixelRatio(Math.min(devicePixelRatio, HI ? 2 : 1.5));
renderer.setSize(innerWidth, innerHeight);
renderer.toneMapping = THREE.ACESFilmicToneMapping; renderer.toneMappingExposure = 1;
document.body.prepend(renderer.domElement);
const cv = renderer.domElement;
const pmrem = new THREE.PMREMGenerator(renderer);
const tl = new THREE.TextureLoader(); tl.setCrossOrigin('anonymous');
const gl = new GLTFLoader();
const models = {};
const modelP = Promise.all(Object.values(AN).map(a => a.m).filter((v, i, s) => s.indexOf(v) === i).map(m => new Promise(r => gl.load('../assets/' + m + '.glb', g => { models[m] = g; r(); }, null, () => r()))));

// ================= BUMI =================
const gScene = new THREE.Scene();
const gCam = new THREE.PerspectiveCamera(40, innerWidth / innerHeight, 0.1, 100);
const pitch = new THREE.Group(), yaw = new THREE.Group(); pitch.add(yaw); gScene.add(pitch);
const tx = f => { const t = tl.load('../assets/' + f); t.colorSpace = THREE.SRGBColorSpace; t.anisotropy = 8; return t; };
const earth = new THREE.Mesh(new THREE.SphereGeometry(1, 96, 64), new THREE.MeshPhongMaterial({ map: tx('earth.webp'), specularMap: tl.load('../assets/earth_spec.webp'), specular: new THREE.Color(0x335577), shininess: 18 }));
yaw.add(earth);
const clouds = new THREE.Mesh(new THREE.SphereGeometry(1.012, 64, 48), new THREE.MeshLambertMaterial({ alphaMap: tl.load('../assets/clouds.webp'), transparent: true, depthWrite: false, opacity: 0.85 }));
yaw.add(clouds);
const atm = new THREE.Mesh(new THREE.SphereGeometry(1.13, 64, 48), new THREE.ShaderMaterial({
  side: THREE.BackSide, transparent: true, depthWrite: false, blending: THREE.AdditiveBlending,
  vertexShader: 'varying vec3 vN; varying vec3 vV; void main(){ vec4 mv=modelViewMatrix*vec4(position,1.); vN=normalize(normalMatrix*normal); vV=normalize(-mv.xyz); gl_Position=projectionMatrix*mv; }',
  fragmentShader: 'varying vec3 vN; varying vec3 vV; void main(){ float f=pow(clamp(1.0+dot(vN,vV)*1.0,0.,1.),3.0); gl_FragColor=vec4(0.35,0.65,1.0,1.0)*f*1.4; }'
}));
gScene.add(atm);
{ // bintang
  const n = 2500, p = new Float32Array(n * 3); for (let i = 0; i < n; i++) { const v = new THREE.Vector3().randomDirection().multiplyScalar(rnd(30, 60)); p.set([v.x, v.y, v.z], i * 3); }
  const g = new THREE.BufferGeometry(); g.setAttribute('position', new THREE.BufferAttribute(p, 3));
  gScene.add(new THREE.Points(g, new THREE.PointsMaterial({ color: 0xffffff, size: 0.09, sizeAttenuation: true, transparent: true, opacity: 0.8 })));
}
const gSun = new THREE.DirectionalLight(0xffffff, 2.6); gSun.position.set(-3, 1.5, 4); gScene.add(gSun, new THREE.AmbientLight(0x6688aa, 0.55));
function ll(lat, lon, r = 1) { const phi = (90 - lat) * D2R, th = (lon + 180) * D2R; return new THREE.Vector3(-r * Math.sin(phi) * Math.cos(th), r * Math.cos(phi), r * Math.sin(phi) * Math.sin(th)); }
const pins = PL.map(p => {
  const m = new THREE.Mesh(new THREE.SphereGeometry(0.014, 12, 8), new THREE.MeshBasicMaterial({ color: 0xffd54f }));
  m.position.copy(ll(p.lat, p.lon, 1.005)); yaw.add(m);
  const el = document.createElement('div'); el.className = 'pin'; el.innerHTML = '<b>' + p.f + '</b><span> ' + p.n + '</span>'; el.onclick = () => go(p); document.body.appendChild(el);
  return { p, m, el };
});
const baseDist = () => Math.max(3.4, 1.3 / (Math.tan(20 * D2R) * (innerWidth / innerHeight)));
let gYaw = -2.2, gPitch = 0.45, gDist = baseDist(), gAuto = true, gAnim = null;
gCam.position.set(0, 0, gDist);
function drawCards() {
  $('cards').innerHTML = PL.map((p, i) => '<div class="card' + (S.done[p.id] ? ' done' : '') + '" data-i="' + i + '" style="background-image:url(\'' + img(p, 330) + '\')"><i>' + (S.done[p.id] ? '✅' : p.f) + '</i><span>' + p.n + '</span></div>').join('');
  $('cards').querySelectorAll('.card').forEach(c => c.onclick = () => go(PL[+c.dataset.i]));
  pins.forEach(x => x.el.classList.toggle('done', !!S.done[x.p.id]));
}

// ================= PANORAMA =================
const pScene = new THREE.Scene();
const pCam = new THREE.PerspectiveCamera(70, innerWidth / innerHeight, 0.1, 1000);
const sphGeo = new THREE.SphereGeometry(500, 96, 48); sphGeo.scale(-1, 1, 1);
const sphere = new THREE.Mesh(sphGeo, new THREE.MeshBasicMaterial({ color: 0x777777, toneMapped: false })); pScene.add(sphere);
const pLight = new THREE.DirectionalLight(0xffffff, 1.6); pLight.position.set(3, 6, 2); pScene.add(pLight, new THREE.HemisphereLight(0xffffff, 0x444433, 0.6));
const shadowTex = (() => { const c = document.createElement('canvas'); c.width = c.height = 128; const x = c.getContext('2d'); const g = x.createRadialGradient(64, 64, 4, 64, 64, 62); g.addColorStop(0, 'rgba(0,0,0,.55)'); g.addColorStop(1, 'rgba(0,0,0,0)'); x.fillStyle = g; x.fillRect(0, 0, 128, 128); return new THREE.CanvasTexture(c); })();
let lon = 0, lat = 0, fov = 70, cur = null, hidden = [], mixers = [], findT = 0, panoTex = null, gyro = null;
const EYE = 1.6;

function fit(g, size, axisH) { const s = skClone(g.scene); const b = new THREE.Box3().setFromObject(s), v = b.getSize(new THREE.Vector3()); s.scale.setScalar(size / (axisH ? v.y : Math.max(v.x, v.z))); const o = new THREE.Group(); o.add(s); return o; }
function placeAnimals(p) {
  hidden.forEach(h => pScene.remove(h.o)); hidden = []; mixers = [];
  const base = rnd(0, 360);
  p.a.forEach((k, i) => {
    const A = AN[k], g = models[A.m]; if (!g) return;
    const o = fit(g, A.size, k === 'kuda');
    o.traverse(m => { if (m.isMesh) m.material = m.material.clone(); });
    const ang = (base + i * 120 + rnd(-25, 25)) * D2R, dist = A.fly ? rnd(7, 10) : rnd(6.5, 9);
    const hx = Math.sin(ang) * dist, hz = -Math.cos(ang) * dist;
    const hy = A.fly ? rnd(0.6, 2.6) : -EYE;
    o.position.set(hx, hy, hz);
    if (!A.fly) { const sh = new THREE.Mesh(new THREE.PlaneGeometry(A.size * 1.1, A.size * 1.1), new THREE.MeshBasicMaterial({ map: shadowTex, transparent: true, depthWrite: false })); sh.rotation.x = -Math.PI / 2; sh.position.y = 0.02; o.add(sh); }
    pScene.add(o);
    const mx = new THREE.AnimationMixer(o.children[0]); const clips = g.animations;
    const clip = k === 'rubah' ? (clips.find(c => c.name === 'Walk') || clips[0]) : clips[0];
    const act = mx.clipAction(clip); act.timeScale = k === 'kuda' ? 0.6 : (k === 'rubah' ? 0.8 : rnd(0.8, 1.1)); act.play(); mixers.push(mx);
    hidden.push({ k, o, A, hx, hy, hz, ang, ph: rnd(0, 6.3), found: false, away: 0 });
  });
  drawFound();
}
function drawFound() { $('found').innerHTML = hidden.map(h => '<div class="' + (h.found ? 'ok' : '') + '">' + (h.found ? h.A.e : '❔') + '</div>').join(''); }

// ---------------- Pindah layar ----------------
let mode = 'globe';
function fade(on) { $('fade').style.opacity = on ? 1 : 0; }
function go(p) {
  if (mode !== 'globe' || gAnim) return;
  C.audio(); C.ding(660);
  const v = ll(p.lat, p.lon); const a = -Math.atan2(v.x, v.z), b = Math.atan2(v.y, Math.hypot(v.x, v.z));
  let da = a - gYaw; da = Math.atan2(Math.sin(da), Math.cos(da));
  gAnim = { t: 0, y0: gYaw, y1: gYaw + da, p0: gPitch, p1: b, d0: gDist, p };
  gAuto = false; C.say('Ayo terbang ke ' + p.n + '!');
}
async function enter(p) {
  fade(true); $('loading').style.display = 'block';
  await modelP;
  cur = p; findT = 0;
  const low = await new Promise(r => tl.load(img(p, 960), t => r(t), null, () => r(null)));
  if (!low) { $('loading').textContent = 'Butuh internet untuk membuka tempat ini 🙏'; setTimeout(() => { $('loading').style.display = 'none'; $('loading').textContent = 'Terbang ke sana… ✈️'; fade(false); gAnim = null; }, 2500); return; }
  setPano(low, true);
  placeAnimals(p);
  lon = hidden.length ? (hidden[0].ang / D2R + 180) % 360 : 0; lat = 0; fov = 70;
  mode = 'pano'; uiMode();
  $('loading').style.display = 'none'; fade(false);
  C.say('Selamat datang di ' + p.n + ', ' + p.c + '! Ada tiga hewan yang bersembunyi. Geser layar untuk melihat sekeliling, lalu ketuk hewannya untuk memotret.');
  stopAmb = C.ambience(/air|pantai|sungai|venesia|fish/i.test(p.id + p.n) ? 'air' : 'angin');
  tl.load(img(p, HI ? 3840 : 1920), t => { if (cur === p) setPano(t, false); });
}
let stopAmb = () => { };
function setPano(t, env) {
  t.colorSpace = THREE.SRGBColorSpace; t.anisotropy = 8; t.minFilter = THREE.LinearFilter; t.generateMipmaps = false;
  if (panoTex && panoTex !== t) panoTex.dispose(); panoTex = t;
  sphere.material.map = t; sphere.material.color.set(0xffffff); sphere.material.needsUpdate = true;
  if (env) { if (pScene.environment) pScene.environment.dispose(); pScene.environment = pmrem.fromEquirectangular(t).texture; }
}
function leave() {
  fade(true); stopAmb();
  setTimeout(() => { mode = 'globe'; cur = null; gAnim = null; gDist = baseDist(); gAuto = true; uiMode(); drawCards(); fade(false); C.say('Mau ke mana lagi? Pilih tempat di bumi!'); }, 600);
}
function uiMode() {
  const g = mode === 'globe';
  $('cards').style.display = g ? 'flex' : 'none'; $('pano-ui').style.display = g ? 'none' : 'block';
  $('title').textContent = g ? '🌍 Jelajah Dunia' : (cur.f + ' ' + cur.n);
  pins.forEach(x => x.el.style.display = g ? '' : 'none');
  $('bInfo').style.display = g ? 'none' : ''; $('bGyro').style.display = !g && C.isTouch ? '' : 'none';
  $('credit').textContent = g ? 'Peta bumi: NASA' : 'Foto panorama: Poly Haven (CC0) via Wikimedia Commons';
  if (g && gyro) toggleGyro();
}

// ---------------- Kontrol ----------------
let drag = null, pinch = null; const ptrs = new Map();
cv.addEventListener('pointerdown', e => { C.audio(); ptrs.set(e.pointerId, { x: e.clientX, y: e.clientY }); if (ptrs.size === 2) { const [a, b] = [...ptrs.values()]; pinch = { d: Math.hypot(a.x - b.x, a.y - b.y), f: fov, g: gDist }; drag = null; } else drag = { x: e.clientX, y: e.clientY, sx: e.clientX, sy: e.clientY, t: performance.now(), vx: 0, vy: 0 }; gAuto = false; });
addEventListener('pointermove', e => {
  if (!ptrs.has(e.pointerId)) return; ptrs.set(e.pointerId, { x: e.clientX, y: e.clientY });
  if (pinch && ptrs.size === 2) { const [a, b] = [...ptrs.values()]; const k = pinch.d / Math.max(20, Math.hypot(a.x - b.x, a.y - b.y)); if (mode === 'pano') fov = THREE.MathUtils.clamp(pinch.f * k, 35, 85); else gDist = THREE.MathUtils.clamp(pinch.g * k, 1.8, baseDist() * 1.4); return; }
  if (!drag) return; const dx = e.clientX - drag.x, dy = e.clientY - drag.y; drag.x = e.clientX; drag.y = e.clientY; drag.vx = dx; drag.vy = dy;
  if (mode === 'pano') { if (!gyro) { lon -= dx * fov / innerHeight * 0.9; lat = THREE.MathUtils.clamp(lat + dy * fov / innerHeight * 0.9, -70, 70); } }
  else { gYaw += dx * 0.005; gPitch = THREE.MathUtils.clamp(gPitch + dy * 0.004, -1.2, 1.2); }
});
function up(e) {
  ptrs.delete(e.pointerId); if (ptrs.size < 2) pinch = null;
  if (drag && Math.hypot(e.clientX - drag.sx, e.clientY - drag.sy) < 14 && performance.now() - drag.t < 500 && mode === 'pano') tap(e.clientX, e.clientY);
  if (drag && mode === 'pano' && !gyro) inertia = { vx: drag.vx, vy: drag.vy };
  if (ptrs.size === 0) drag = null;
}
let inertia = null;
addEventListener('pointerup', up); addEventListener('pointercancel', up);
addEventListener('wheel', e => { if (mode === 'pano') fov = THREE.MathUtils.clamp(fov + e.deltaY * 0.03, 35, 85); else gDist = THREE.MathUtils.clamp(gDist + e.deltaY * 0.002, 1.8, baseDist() * 1.4); }, { passive: true });
addEventListener('keydown', e => { if (mode !== 'pano') return; if (e.key === 'ArrowLeft') lon -= 6; if (e.key === 'ArrowRight') lon += 6; if (e.key === 'ArrowUp') lat = Math.min(70, lat + 5); if (e.key === 'ArrowDown') lat = Math.max(-70, lat - 5); });

// sensor gerak HP
function onOri(e) { if (e.alpha == null) return; gyro.a = e.alpha; gyro.b = e.beta; gyro.g = e.gamma; }
function toggleGyro() {
  if (gyro) { removeEventListener('deviceorientation', onOri); gyro = null; $('bGyro').style.opacity = 1; return; }
  const startG = () => { gyro = { a: 0, b: 90, g: 0, off: null }; addEventListener('deviceorientation', onOri); $('bGyro').style.opacity = 0.55; C.say('Gerakkan HP-mu untuk melihat sekeliling!'); };
  if (window.DeviceOrientationEvent && DeviceOrientationEvent.requestPermission) DeviceOrientationEvent.requestPermission().then(s => { if (s === 'granted') startG(); });
  else startG();
}
$('bGyro').onclick = toggleGyro;
const zee = new THREE.Vector3(0, 0, 1), eul = new THREE.Euler(), q0 = new THREE.Quaternion(), q1 = new THREE.Quaternion(-Math.sqrt(0.5), 0, 0, Math.sqrt(0.5));
function gyroQuat(q) {
  const orient = (screen.orientation && screen.orientation.angle) || window.orientation || 0;
  eul.set(gyro.b * D2R, gyro.a * D2R, -gyro.g * D2R, 'YXZ'); q.setFromEuler(eul); q.multiply(q1); q.multiply(q0.setFromAxisAngle(zee, -orient * D2R));
}

// ---------------- Memotret hewan ----------------
const ray = new THREE.Raycaster(), tv = new THREE.Vector3();
function tap(x, y) {
  let best = null, bd = 1e9;
  hidden.forEach(h => {
    if (h.found) return;
    tv.copy(h.o.position); if (!h.A.fly) tv.y += h.A.size * 0.45; tv.project(pCam);
    if (tv.z > 1) return; const sx = (tv.x + 1) / 2 * innerWidth, sy = (1 - tv.y) / 2 * innerHeight, d = Math.hypot(sx - x, sy - y);
    const tol = Math.max(70, innerHeight * 0.11 * (70 / fov)); if (d < tol && d < bd) { bd = d; best = h; }
  });
  if (!best) return;
  best.found = true; best.away = 0.01;
  C.shutter(); const f = $('flash'); f.style.opacity = 0.85; setTimeout(() => f.style.opacity = 0, 90);
  S.photos[best.k] = (S.photos[best.k] || 0) + 1; C.save(SAVE, S); drawFound(); findT = 0;
  const left = hidden.filter(h => !h.found).length;
  setTimeout(() => { C.ding(880); C.say('Cekrek! ' + best.A.n + '! ' + best.A.fact + (left ? ' Masih ada ' + left + ' lagi.' : '')); }, 250);
  if (!left) setTimeout(done, 4200);
}
function done() {
  S.done[cur.id] = Date.now(); C.save(SAVE, S); C.fanfare();
  $('dFlag').textContent = cur.f; $('dName').textContent = cur.n + ', ' + cur.c; $('dFact').textContent = cur.fact; $('mDone').style.display = 'flex';
  setTimeout(() => C.say('Hebat! Kamu sudah menjelajahi ' + cur.n + '. ' + cur.fact), 600);
}
$('bBack').onclick = () => { $('mDone').style.display = 'none'; leave(); };
$('bStay').onclick = () => { $('mDone').style.display = 'none'; };
$('bInfo').onclick = () => cur && C.say(cur.n + ', ' + cur.c + '. ' + cur.fact);
$('bHome').onclick = () => { if (mode === 'pano') leave(); else location.href = '../'; };
const mi = () => $('bMute').textContent = C.isMuted() ? '🔇' : '🎵';
$('bMute').onclick = () => { C.setMuted(!C.isMuted()); C.sfxVolume(C.isMuted() ? 0 : 0.6); mi(); }; mi();
$('bPass').onclick = () => {
  $('pPlaces').innerHTML = PL.map(p => '<div class="' + (S.done[p.id] ? '' : 'no') + '"><img src="' + img(p, 330) + '" alt="">' + p.f + ' ' + p.n + '</div>').join('');
  $('pAnimals').innerHTML = Object.entries(AN).map(([k, a]) => '<div class="' + (S.photos[k] ? '' : 'no') + '" data-k="' + k + '"><b>' + a.e + '</b>' + a.n + (S.photos[k] ? ' ×' + S.photos[k] : '') + '</div>').join('');
  $('pAnimals').querySelectorAll('[data-k]').forEach(d => d.onclick = () => { const a = AN[d.dataset.k]; if (S.photos[d.dataset.k]) C.say(a.n + '. ' + a.fact); });
  $('mPass').style.display = 'flex';
};
$('bPassX').onclick = () => $('mPass').style.display = 'none';

// ---------------- Loop ----------------
const clock = new THREE.Clock(); let time = 0; const edge = $('edge'), gq = new THREE.Quaternion();
function loop() {
  requestAnimationFrame(loop);
  const dt = Math.min(clock.getDelta(), 0.05); time += dt;
  if (mode === 'globe') {
    if (gAnim) {
      gAnim.t += dt / 2.2; const t = Math.min(1, gAnim.t), e = t < 0.5 ? 2 * t * t : 1 - Math.pow(-2 * t + 2, 2) / 2;
      gYaw = gAnim.y0 + (gAnim.y1 - gAnim.y0) * e; gPitch = gAnim.p0 + (gAnim.p1 - gAnim.p0) * e; gDist = gAnim.d0 + (1.45 - gAnim.d0) * Math.max(0, (t - 0.35) / 0.65) ** 2;
      if (t >= 1 && !gAnim.entered) { gAnim.entered = true; enter(gAnim.p); }
    } else if (gAuto) gYaw += dt * 0.05;
    yaw.rotation.y = gYaw; pitch.rotation.x = gPitch; clouds.rotation.y += dt * 0.01;
    gCam.position.set(0, 0, gDist); gCam.lookAt(0, 0, 0);
    renderer.render(gScene, gCam);
    // label
    pins.forEach(x => {
      x.m.getWorldPosition(tv); const facing = tv.clone().normalize().dot(gCam.position.clone().normalize());
      tv.project(gCam); const vis = facing > 0.25 && !gAnim && (1 - tv.y) / 2 * innerHeight < innerHeight - 150;
      x.el.style.opacity = vis ? Math.min(1, (facing - 0.25) * 4) : 0; x.el.style.pointerEvents = vis ? 'auto' : 'none';
      x.el.classList.toggle('full', facing > 0.965 || gDist < 2.3); x.el.style.zIndex = 8 + Math.round(facing * 10);
      x.el.style.left = ((tv.x + 1) / 2 * innerWidth) + 'px'; x.el.style.top = ((1 - tv.y) / 2 * innerHeight - 8) + 'px';
      x.m.scale.setScalar(1 + Math.sin(time * 4) * 0.25);
    });
    edge.style.display = 'none';
  } else {
    if (inertia && !drag) { lon -= inertia.vx * fov / innerHeight * 0.9; lat = THREE.MathUtils.clamp(lat + inertia.vy * fov / innerHeight * 0.9, -70, 70); inertia.vx *= 0.9; inertia.vy *= 0.9; if (Math.abs(inertia.vx) + Math.abs(inertia.vy) < 0.1) inertia = null; }
    pCam.fov = fov; pCam.updateProjectionMatrix();
    if (gyro) { gyroQuat(gq); pCam.quaternion.copy(gq); }
    else { const phi = (90 - lat) * D2R, th = lon * D2R; pCam.lookAt(500 * Math.sin(phi) * Math.sin(th), 500 * Math.cos(phi), -500 * Math.sin(phi) * Math.cos(th)); }
    mixers.forEach(m => m.update(dt));
    hidden.forEach(h => {
      h.ph += dt;
      if (h.away) { h.away += dt; h.o.position.y += dt * (h.A.fly ? 3 : 0); if (!h.A.fly) { h.o.position.x += Math.sin(h.ang) * dt * 3; h.o.position.z -= Math.cos(h.ang) * dt * 3; } h.o.traverse(m => { if (m.material) { m.material.transparent = true; m.material.opacity = Math.max(0, 1 - h.away / 2.5); } }); if (h.away > 2.6) h.o.visible = false; return; }
      if (h.A.fly) { const r = 1.6; h.o.position.set(h.hx + Math.cos(h.ph * 0.5) * r, h.hy + Math.sin(h.ph * 1.3) * 0.5, h.hz + Math.sin(h.ph * 0.5) * r); h.o.rotation.y = -h.ph * 0.5 + Math.PI; }
      else { const s = Math.sin(h.ph * 0.25) * 1.6; const tx = Math.cos(h.ang); const tz = Math.sin(h.ang); h.o.position.set(h.hx + tx * s, h.hy, h.hz + tz * s); h.o.rotation.y = Math.atan2(tx, tz) * 1 + (Math.cos(h.ph * 0.25) > 0 ? 0 : Math.PI); }
    });
    // petunjuk arah bila lama belum ketemu
    findT += dt; const rest = hidden.filter(h => !h.found);
    if (rest.length && findT > 16) {
      const h = rest[0]; tv.copy(h.o.position).project(pCam); const behind = tv.z > 1; let sx = tv.x, sy = tv.y; if (behind) { sx = -sx; sy = -sy; }
      const on = !behind && Math.abs(sx) < 0.85 && Math.abs(sy) < 0.85;
      if (!on) { const a = Math.atan2(sy, sx), mxX = innerWidth / 2 - 50, mxY = innerHeight / 2 - 90, k = Math.min(mxX / Math.abs(Math.cos(a) || 1e-3), mxY / Math.abs(Math.sin(a) || 1e-3));
        edge.style.display = 'block'; edge.style.left = (innerWidth / 2 + Math.cos(a) * k) + 'px'; edge.style.top = (innerHeight / 2 - Math.sin(a) * k) + 'px'; edge.style.transform = 'rotate(' + (-a * 180 / Math.PI) + 'deg) scale(' + (1 + Math.sin(time * 6) * 0.08) + ')';
        if (findT > 16 && findT - dt <= 16) C.say('Coba lihat ke arah panah kuning!'); }
      else edge.style.display = 'none';
    } else edge.style.display = 'none';
    renderer.render(pScene, pCam);
  }
}
addEventListener('resize', () => { [gCam, pCam].forEach(c => { c.aspect = innerWidth / innerHeight; c.updateProjectionMatrix(); }); renderer.setSize(innerWidth, innerHeight); });
drawCards(); uiMode(); loop();
setTimeout(() => C.bubble('Pilih tempat di bumi, atau ketuk kartu di bawah! 🌍', 6000), 800);
window.__game = { PL, S, go, enter, get hidden() { return hidden; }, setLon: v => lon = v };
