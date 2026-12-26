// Modul bersama: suara narasi, efek suara, simpanan, kualitas grafis.
export const isTouch = matchMedia('(pointer:coarse)').matches || navigator.maxTouchPoints > 1;
export const isMobile = /Android|iPhone|iPad|iPod|Mobile/i.test(navigator.userAgent) || (isTouch && Math.min(screen.width, screen.height) < 820);

// ---------- Kualitas grafis ----------
export function getQuality() {
  const s = localStorage.getItem('jdc_q');
  if (s === 'tinggi' || s === 'rendah') return s;
  return isMobile ? 'rendah' : 'tinggi';
}
export function setQuality(q) { localStorage.setItem('jdc_q', q); }

// ---------- Simpanan ----------
export function load(key, def) {
  try { const v = JSON.parse(localStorage.getItem(key) || 'null'); return v == null ? def : Object.assign(structuredClone(def), v); } catch (e) { return structuredClone(def); }
}
export function save(key, v) { try { localStorage.setItem(key, JSON.stringify(v)); } catch (e) { } }

// ---------- Narasi suara (Bahasa Indonesia) ----------
let voice = null, muted = localStorage.getItem('jdc_mute') === '1';
function pickVoice() {
  const vs = (window.speechSynthesis && speechSynthesis.getVoices()) || [];
  voice = vs.find(v => /^id[-_]/i.test(v.lang) && /google/i.test(v.name)) || vs.find(v => /^id[-_]/i.test(v.lang)) || vs.find(v => /indonesia/i.test(v.name)) || null;
}
if (window.speechSynthesis) { pickVoice(); speechSynthesis.onvoiceschanged = pickVoice; }
let bubbleEl = null, bubbleT = 0;
export function bubble(text, ms) {
  if (!bubbleEl) {
    bubbleEl = document.createElement('div'); bubbleEl.className = 'jdc-bubble';
    document.body.appendChild(bubbleEl);
  }
  bubbleEl.textContent = text; bubbleEl.classList.add('on');
  clearTimeout(bubbleT); bubbleT = setTimeout(() => bubbleEl.classList.remove('on'), ms || Math.max(3500, text.length * 85));
}
export function say(text, opt) {
  opt = opt || {};
  bubble(text);
  if (muted || !window.speechSynthesis) return;
  try {
    if (!opt.queue) speechSynthesis.cancel();
    const u = new SpeechSynthesisUtterance(text);
    u.lang = 'id-ID'; if (voice) u.voice = voice;
    u.rate = opt.rate || 0.92; u.pitch = opt.pitch || 1.12; u.volume = 1;
    speechSynthesis.speak(u);
  } catch (e) { }
}
export function isMuted() { return muted; }
export function setMuted(m) { muted = m; localStorage.setItem('jdc_mute', m ? '1' : '0'); if (m && window.speechSynthesis) speechSynthesis.cancel(); }

// ---------- Efek suara sintetis (tanpa file) ----------
let ac = null, master = null;
export function audio() {
  if (!ac) {
    const C = window.AudioContext || window.webkitAudioContext; if (!C) return null;
    ac = new C(); master = ac.createGain(); master.gain.value = muted ? 0 : 0.6; master.connect(ac.destination);
  }
  if (ac.state === 'suspended') ac.resume();
  return ac;
}
export function sfxVolume(v) { if (master) master.gain.value = v; }
function env(g, t, a, d, peak) { g.gain.setValueAtTime(0.0001, t); g.gain.exponentialRampToValueAtTime(peak, t + a); g.gain.exponentialRampToValueAtTime(0.0001, t + a + d); }
export function chirp(base) {
  const c = audio(); if (!c) return; const t = c.currentTime; base = base || 2600 + Math.random() * 1800;
  const n = 2 + (Math.random() * 4 | 0);
  for (let i = 0; i < n; i++) {
    const o = c.createOscillator(), g = c.createGain(), s = t + i * (0.09 + Math.random() * 0.05);
    o.type = 'sine'; o.frequency.setValueAtTime(base, s); o.frequency.exponentialRampToValueAtTime(base * (1.25 + Math.random() * 0.4), s + 0.05); o.frequency.exponentialRampToValueAtTime(base * 0.9, s + 0.08);
    env(g, s, 0.008, 0.07, 0.05 + Math.random() * 0.04); o.connect(g); g.connect(master); o.start(s); o.stop(s + 0.12);
  }
}
export function ding(f) {
  const c = audio(); if (!c) return; const t = c.currentTime; f = f || 880;
  [1, 1.5, 2].forEach((m, i) => { const o = c.createOscillator(), g = c.createGain(); o.type = 'triangle'; o.frequency.value = f * m; env(g, t + i * 0.07, 0.01, 0.5, 0.12); o.connect(g); g.connect(master); o.start(t + i * 0.07); o.stop(t + i * 0.07 + 0.6); });
}
export function fanfare() { [523, 659, 784, 1046].forEach((f, i) => setTimeout(() => ding(f), i * 160)); }
export function shutter() {
  const c = audio(); if (!c) return; const t = c.currentTime;
  const b = c.createBuffer(1, c.sampleRate * 0.12, c.sampleRate), d = b.getChannelData(0);
  for (let i = 0; i < d.length; i++) d[i] = (Math.random() * 2 - 1) * Math.pow(1 - i / d.length, 3);
  const s = c.createBufferSource(), f = c.createBiquadFilter(), g = c.createGain(); s.buffer = b; f.type = 'highpass'; f.frequency.value = 1800; g.gain.value = 0.5;
  s.connect(f); f.connect(g); g.connect(master); s.start(t);
}
// Suara angin / air lembut terus-menerus
export function ambience(kind) {
  const c = audio(); if (!c) return () => { };
  const len = c.sampleRate * 3, b = c.createBuffer(1, len, c.sampleRate), d = b.getChannelData(0);
  let last = 0; for (let i = 0; i < len; i++) { last = (last + 0.02 * (Math.random() * 2 - 1)) / 1.02; d[i] = last * 3.5; }
  const s = c.createBufferSource(); s.buffer = b; s.loop = true;
  const f = c.createBiquadFilter(); f.type = kind === 'air' ? 'bandpass' : 'lowpass'; f.frequency.value = kind === 'air' ? 900 : 500;
  const g = c.createGain(); g.gain.value = kind === 'air' ? 0.22 : 0.12;
  s.connect(f); f.connect(g); g.connect(master); s.start();
  return () => { try { s.stop(); } catch (e) { } };
}

// ---------- Gaya bersama ----------
const css = `
.jdc-bubble{position:fixed;left:50%;top:max(12px,env(safe-area-inset-top));transform:translate(-50%,-160%);max-width:min(560px,88vw);background:rgba(255,255,255,.95);color:#1f2a1f;font:700 clamp(16px,2.4vw,21px)/1.35 system-ui,sans-serif;padding:12px 18px;border-radius:18px;box-shadow:0 8px 30px rgba(0,0,0,.35);z-index:50;transition:transform .35s cubic-bezier(.2,1.4,.4,1);text-align:center;pointer-events:none}
.jdc-bubble.on{transform:translate(-50%,0)}
@media (max-width:640px){.jdc-bubble{top:calc(max(10px,env(safe-area-inset-top)) + 66px);font-size:16px}}
.jdc-btn{border:0;border-radius:18px;background:rgba(255,255,255,.92);color:#1b3a20;font:800 18px system-ui,sans-serif;min-width:56px;min-height:56px;padding:0 14px;box-shadow:0 4px 14px rgba(0,0,0,.3);cursor:pointer;display:inline-flex;align-items:center;justify-content:center;gap:6px;-webkit-tap-highlight-color:transparent}
.jdc-btn:active{transform:scale(.94)}
.jdc-big{font-size:22px;min-height:68px;padding:0 26px;border-radius:22px;background:linear-gradient(#ffd54f,#ffb300);color:#4e2a00}
.jdc-load{position:fixed;inset:0;z-index:60;display:flex;flex-direction:column;align-items:center;justify-content:center;gap:16px;background:radial-gradient(circle at 50% 40%,#2f5d34,#0d1f10);color:#fff;font:800 20px system-ui,sans-serif;text-align:center;transition:opacity .6s}
.jdc-load .bar{width:min(360px,70vw);height:14px;border-radius:9px;background:rgba(0,0,0,.35);overflow:hidden;border:2px solid rgba(255,255,255,.5)}
.jdc-load .bar i{display:block;height:100%;width:2%;background:linear-gradient(90deg,#c6ff00,#ffeb3b);transition:width .25s}
`;
const st = document.createElement('style'); st.textContent = css; document.head.appendChild(st);

export function loader(title) {
  const el = document.createElement('div'); el.className = 'jdc-load';
  el.innerHTML = '<div style="font-size:54px">' + (title.icon || '') + '</div><div>' + title.text + '</div><div class="bar"><i></i></div><div class="m" style="font-size:14px;opacity:.8;font-weight:600">Menyiapkan…</div>';
  document.body.appendChild(el);
  const bar = el.querySelector('i'), m = el.querySelector('.m');
  return {
    set(p, msg) { bar.style.width = Math.round(p * 100) + '%'; if (msg) m.textContent = msg; },
    done() { el.style.opacity = 0; setTimeout(() => el.remove(), 650); },
    el
  };
}
