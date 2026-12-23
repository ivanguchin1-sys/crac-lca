/* Crac: motor de la página. El scroll mueve la rodilla; los textos se disparan solos. */
(() => {
'use strict';
const D = document, H = D.documentElement, $ = s => D.querySelector(s), $$ = (s, r) => [...(r || D).querySelectorAll(s)];
const cl = (x, a = 0, b = 1) => x < a ? a : x > b ? b : x, mix = (a, b, k) => a + (b - a) * k, ss = (x, a, b) => { const k = cl((x - a) / (b - a)); return k * k * (3 - 2 * k); }, lin = (x, a, b) => cl((x - a) / (b - a));
const RM = matchMedia('(prefers-reduced-motion:reduce)').matches; if (RM) H.classList.add('rm');
const rnd = (() => { let s = 7; return () => (s = (s * 16807) % 2147483647) / 2147483647; })();

/* ---------- textos que se desgarran en fibras ---------- */
$$('[data-fx=tear]').forEach(el => {
  const h = el.innerHTML, n = el.classList.contains('xl') ? 7 : 6; el.classList.add('tear'); el.textContent = '';
  let a = [-30, -30];
  for (let i = 0; i < n; i++) {
    const m = (i + 1) / n * 100, b = i === n - 1 ? [130, 130] : [m + (rnd() - .5) * 9, m + (rnd() - .5) * 9], s = D.createElement('i'), d = i % 2 ? 1 : -1;
    s.innerHTML = h; if (i) s.setAttribute('aria-hidden', 'true');
    s.style.cssText = `clip-path:polygon(-9% ${a[0] - .35}%,109% ${a[1] - .35}%,109% ${b[1] + .35}%,-9% ${b[0] + .35}%);--a:${(d * (28 + rnd() * 62)).toFixed(1)}vw;--b:${(-d * (22 + rnd() * 50)).toFixed(1)}vw;--k:${(d * (18 + rnd() * 26)).toFixed(0)}deg;--dl:${(rnd() * 130 | 0)}ms`;
    el.append(s); a = b;
  }
});
/* fotos en tiras */
const strips = $$('.strips').map(el => {
  const n = 11; for (let i = 0; i < n; i++) { const s = D.createElement('i'), m = new Image(); m.alt = i ? '' : el.dataset.alt; m.decoding = 'async'; if (i) s.setAttribute('aria-hidden', 'true'); m.style.cssText = `width:${n * 100}%;left:${-i * 100}%`; s.style.cssText = `--y:${i % 2 ? 104 : -104}%;--dl:${Math.abs(i - 4) * 42}ms`; s.append(m); el.append(s); }
  return { el, sec: el.closest('section'), done: 0 };
});
$$('.cien .f').forEach(f => { for (let i = 0; i < 100; i++) { const b = D.createElement('i'); if (i < +f.dataset.y) b.className = 'y'; b.style.setProperty('--i', i); f.append(b); } });
$$('#si li').forEach((l, i) => l.style.setProperty('--i', i));

/* ---------- secciones ---------- */
let vw = innerWidth, vh = innerHeight, por = false;
const secs = $$('main>section').map(el => ({ el, id: el.id, top: 0, h: 1, p: 0, dk: 'dk' in el.dataset }));
const by = Object.fromEntries(secs.filter(s => s.id).map(s => [s.id, s]));
// f: la primera frase entra mientras la sección sube; la última se va con la página, así no quedan huecos
const beats = $$('[data-a]').map(el => { const a = el.dataset.a.split(' ').map(Number); return { el, s: by[el.closest('section').id], f: a[1] > a[0] && a[0] < .1 && !el.previousElementSibling?.matches('.full'), i: a[1] <= a[0] ? -9 : (k => k < .065 ? -.015 : k)(mix(a[0], a[1], .3)), o: a[2] >= .94 ? 9 : mix(a[2], a[3], .4), st: -1, n: $$('[data-n]', el) }; });

// cada frase se queda hasta que entra la siguiente: si frenás en cualquier punto, siempre hay algo para leer
beats.filter(b => b.el.classList.contains('beat')).forEach((b, k, L) => { const n = L[k + 1]; if (n && n.s === b.s && b.o < 2 && n.i > b.o) b.o = n.i; });

/* ---------- cámara y anatomía por scroll ---------- */
const DEF = { az: .5, el: .05, d: 7, tx: 0, ty: 0, tz: 0, ox: 0, oy: 0, pd: 1.35, pox: 0, poy: .2, roll: 0, wob: 1, flex: 5, val: 0, rot: 0, drw: 0, tilt: .5, mus: 0, exp: 0, ham: 0, qua: 0, pul: 0, ghost: 0, bone: 1, foot: 1, lig: 1, men: 1, crk: 0, mout: 0, hM: 0, hP: 0, hQ: 0, hH: 0, acl: 1, ten: .3, brk: 0, rec: 0, glo: 0, arad: 1, gra: 0, gpas: 0, gsel: 0, gx: 0, gy: 0, gz: 0, g0: 0, g1: 1, g2: 0, g3: 0, lgz: 0, drT: 0, drF: 0, tun: 0, scr: 0, pf: 1, pv: 0, vis: 1, k: 0, ink: 0, gait: 0, gs: 0, push: 0, twist: 0, jolt: 0 };
const N = Object.keys(DEF);
const KF = [
  ['crac', 0, { d: 5.6, az: -.6, el: .04, flex: 16, ox: .2, exp: 1, poy: .16, pd: 1.25 }],
  ['crac', .5, { d: 4.6, az: .1, flex: 42, ox: .24 }],
  ['crac', .95, { d: 9, az: -1.1, flex: 23, ox: .1, mus: 0 }],
  ['instante', -.09, { mus: 1, exp: 1, d: 11 }],
  ['instante', .05, { exp: 0, d: 10.5, az: -.75, ox: .16, el: 0, pd: 1.25, poy: .14, pox: .4 }],
  ['instante', .3, { d: 8.6, az: -.25 }],
  ['instante', .52, { d: 7.2, az: .12 }],
  ['instante', .74, { d: 6.6, az: .42, roll: .07, ox: .1 }],
  ['instante', 1, { d: 7.4, az: .5, roll: 0 }],
  ['adentro', .06, { pox: 0, d: 9.4, az: -.5, flex: 20, exp: 0, ox: 0, poy: .16 }],
  ['adentro', .34, { exp: 1, d: 6.4, az: -.95 }],
  ['adentro', .36, { mus: 0 }],
  ['adentro', .42, { d: 4.6, az: -.62, ghost: 0 }],
  ['adentro', .62, { ghost: .93, d: 3, az: -.46, flex: 15, glo: .2, ox: .16 }],
  ['adentro', .76, { d: 1.95, az: -.4, glo: .9, ty: .05, tz: -.05, ox: .3, pox: -.14, ten: .5, pd: 1.6 }],
  ['adentro', 1, { d: 1.75, az: -.22, glo: .35, ox: .2 }],
  ['romper', .05, { pox: 0,  d: 1.72, az: -.3, ox: 0, ten: .45, glo: 0, poy: .04, pd: 1.7 }],
  ['romper', .75, { d: 2.1, az: -.05 }],
  ['romper', 1, { d: 2.7, az: .35, brk: 1, rec: 1, vis: 1 }],
  ['prueba', 0, { vis: 0, d: 3.4 }],
  ['prueba', .96, { vis: 0, brk: 1, rec: 1 }],
  ['camino', -.2, { vis: 0, ink: 1, d: 4.2, az: -1.15, el: .02, ghost: .82, flex: 24, ty: 0, tz: 0, push: 1, poy: .06, pd: 1.45, ox: 0 }],
  ['camino', .04, { vis: 1, d: 3.3 }],
  ['camino', .9, { d: 3.4, az: -.95, push: 1 }],
  ['sin', 0, { push: 0, d: 6.5, az: -.3, ghost: .3, ox: .3, poy: .2 }],
  ['sin', .1, { d: 7.6, az: .7, ghost: 0, gait: 1, mus: 0, exp: 1, foot: 1 }],
  ['sin', .24, { d: 7.6, az: .95, gait: 1, ham: 0 }],
  ['sin', .33, { d: 7.8, az: 2.25, ham: 1, pul: 1, gait: .0, flex: 30, ox: .34 }],
  ['sin', .5, { d: 7, az: 2.05, ham: 1, pul: 1, flex: 48 }],
  ['sin', .6, { ham: 1, pul: 0, d: 8.6, az: 1.1, ox: .52, mus: 1, exp: 1, gait: 1, poy: .5, pox: .3, pd: 1.7 }],
  ['sin', .7, { exp: 0, ham: 1, d: 9.4, az: .9 }],
  ['sin', 1, { d: 9.4, az: .7, vis: 1, ham: 0 }],
  ['ellos', 0, { vis: 0, gait: 0, ink: 0 }],
  ['ellos', 1, { pox: 0, vis: 0, mus: 0, exp: 1, acl: 0, d: 3.4, az: -.2, el: .7, ghost: .93, flex: 12, ox: .32, poy: .22, pd: 1.4, tilt: .5 }],
  ['precio', .02, { vis: 1, hM: 0, d: 2.7, az: -.1, jolt: 0 }],
  ['precio', .1, { hM: .4, jolt: 1, crk: 0 }],
  ['precio', .22, { hM: 1, crk: 1, d: 2.15, az: .22, jolt: 1 }],
  ['precio', .3, { d: 2.3, jolt: 0 }],
  ['precio', .42, { d: 3.6, ox: .66, hM: .7, poy: .5, vis: .0 }],
  ['precio', .62, { acl: 1,  vis: 0, mus: 1, exp: 1, ghost: 0, el: .03, crk: 0, hM: 0, d: 9.5, az: .5, poy: .3 }],
  ['precio', .72, { vis: 1, ox: .42, gait: 1 }],
  ['precio', .82, { exp: 0, d: 8.8, az: .8 }],
  ['precio', 1, { d: 8.8, az: 1.1, vis: 1 }],
  ['operar', .02, { vis: 0, gait: 0 }],
  ['operar', .19, { vis: 0, mus: 0, exp: 1, d: 8.6, az: 2.7, el: .05, flex: 34, acl: 0, ox: .3, poy: .16, pd: 1.25, hH: 0 }],
  ['operar', .24, { vis: 1 }],
  ['operar', .3, { hH: 1, d: 6.8, az: 2.35 }],
  ['operar', .37, { hH: 1, d: 5.6, az: 1.7 }],
  ['operar', .41, { hH: 0, d: 4.6, az: .75, ghost: .5, tun: 1, flex: 30, ty: -.12, ox: .18, g0: 0, g1: 1 }],
  ['operar', .545, { drT: 1, d: 3.6, az: .5, el: .02 }],
  ['operar', .57, { az: -.7, ty: .1, drT: 1, ghost: .62 }],
  ['operar', .695, { drF: 1, d: 3.5, az: -1.0, el: .06 }],
  ['operar', .71, { gra: 1, gpas: .34, az: -.35, d: 3.6, ghost: .84, ty: 0, ox: .04 }],
  ['operar', .85, { gpas: 1, d: 2.9, az: -.55, scr: 0 }],
  ['operar', .96, { scr: 1, d: 3, az: -.2 }],
  ['operar', 1, { vis: 1, d: 3.2 }],
  ['injertos', -.35, { gsel: 0, bone: 1 }],
  ['injertos', .0, { gsel: 1, bone: 0, foot: 0, lig: 0, men: 0, tun: 0, scr: 0, d: 7, az: .3, el: 0, gx: 0, ox: .36, poy: .47, pd: 2.05, gpas: 1 }],
  ['injertos', 1, { gsel: 1, vis: 1 }],
  ['injertos', 1.4, { vis: 0 }],
  ['cien', -.5, { vis: 0, k: 0 }],
  ['cien', .16, { k: 1 }],
  ['cien', 1, { k: 1 }],
  ['meses', -.02, { ink: 1, k: 0, vis: 0, gsel: 0, bone: 1, lig: 1, men: 1, foot: 1, tun: 1, ghost: .8, gra: 1, scr: 1, d: 3.6, az: -.5, ox: .16, poy: .06, pd: 1.4, flex: 32, lgz: 0 }],
  ['meses', .05, { vis: 1, flex: 28 }],
  ['meses', .15, { flex: 1, d: 3.3, az: -.8, lgz: .25 }],
  ['meses', .22, { d: 5.4, az: .85, ghost: .6, gait: .8, lgz: .5 }],
  ['meses', .33, { gait: .8, d: 6, mus: 1, exp: 1, lgz: .8 }],
  ['meses', .44, { exp: 0, ghost: 0, d: 8.6, az: .5, gait: .15, qua: 0, lgz: 1, tun: 0, pul: 1, pd: 1.2 }],
  ['meses', .51, { pul: 0, d: 9.4, gait: 1, gs: 1, az: 1.05 }],
  ['meses', .64, { gait: 1, gs: 1.3, az: 1.35 }],
  ['meses', .7, { gait: .25, gs: .6, twist: 1, az: .2, d: 8.8 }],
  ['meses', .8, { twist: 1, az: -.3 }],
  ['meses', .86, { twist: 0, gait: 1, gs: 1.35, az: .9, d: 9.8 }],
  ['meses', 1, { gait: 1, gs: 1.35, az: 1.3, vis: 1 }],
  ['vuelta', -.04, { vis: 0, ink: 0 }],
  ['vuelta', 1, { vis: 0, ink: 0, gait: 0, gs: 0, mus: 0, exp: 1, ghost: .93, gra: 0, lig: 0, scr: 0, tun: 0, el: .85, d: 3.6, az: -.6, flex: 5, ox: .3, poy: .24, mout: 0, tilt: 0, pd: 1.4 }],
  ['tesoro', .04, { vis: 1, hM: 0 }],
  ['tesoro', .34, { mout: .8, d: 3, az: .1, hM: .3, el: .95 }],
  ['tesoro', .5, { hM: 1, mout: .45, ox: .46, bone: .0, d: 2.9, crk: .8, pd: 2.1, poy: .5 }],
  ['tesoro', .7, { hM: 1, crk: 1, az: .5 }],
  ['tesoro', .86, { mout: 0, crk: 0, hM: .25, bone: 1, ox: 0, el: .3, d: 3.3, az: -.2, lig: 1, gra: 1, poy: 0, pd: 1.4 }],
  ['tesoro', 1, { d: 4, ghost: .6 }],
  ['final', .1, { ghost: 0, d: 5.6, az: -.6, el: .05, flex: 18, tilt: .5, hM: 0, pv: 0, pf: 1, bone: 1, foot: 1, scr: 0 }],
  ['final', .3, { ox: .2, pv: 1, pf: 1, bone: 1, lig: 1, men: 1, gra: 1 }],
  ['final', .42, { bone: 0, lig: 0, men: 0, gra: 0, pf: .96 }],
  ['final', 1, { pf: .1, pv: .7, d: 6.4, az: .4, ox: .5 }],
  ['fin', .5, { pv: 0, vis: 0 }]
];
let KY = [], KV = [];
function keys() {
  let v = Object.assign({}, DEF); KY = []; KV = [];
  for (const [id, p, o] of KF) { const s = by[id]; v = Object.assign({}, v, o); KY.push(s.top + p * Math.max(s.h - vh, vh)); KV.push(N.map(n => v[n])); }
}
const S = Object.assign({}, DEF); let ki = 0;
function sample(y) {
  while (ki < KY.length - 2 && y > KY[ki + 1]) ki++; while (ki > 0 && y < KY[ki]) ki--;
  const a = KV[ki], b = KV[ki + 1], k = ss(y, KY[ki], Math.max(KY[ki] + 1, KY[ki + 1])); for (let i = 0; i < N.length; i++) S[N[i]] = a[i] === b[i] ? a[i] : mix(a[i], b[i], k);
}

/* ---------- palabra gigante elástica ---------- */
function Kin(el) {
  const word = el.dataset.w; let rows = [], F = 100;
  const probe = D.createElement('span'); probe.style.cssText = "position:absolute;visibility:hidden;font:900 200px/1 'Anybody',Impact,sans-serif;white-space:pre"; 
  const adv = {};
  this.fit = () => {
    el.append(probe); for (const c of new Set(word)) adv[c] = [50, 75, 100, 125, 150].map(w => { probe.textContent = c; probe.style.fontVariationSettings = `'wdth' ${w}`; return probe.getBoundingClientRect().width / 200; }); probe.remove();
    const parts = por ? [word.slice(0, 2), word.slice(2)] : [word]; el.textContent = ''; rows = parts.map(p => { const d = D.createElement('div'); const L = [...p].map(c => { const s = D.createElement('span'); s.textContent = c; d.append(s); return { s, a: adv[c], w: 0 }; }); el.append(d); return L; });
    const at = (a, w) => { const x = cl((w - 50) / 25, 0, 3.999), i = x | 0; return mix(a[i], a[i + 1], x - i); };
    F = Math.min(...rows.map(L => vw * 1.02 / L.reduce((q, l) => q + at(l.a, por ? 92 : 66), 0)), vh * (por ? .62 : 1.3)); el.style.fontSize = F + 'px'; this.t(0, .3);
  };
  this.t = (t, amp) => rows.forEach((L, r) => {
    const w = L.map((l, i) => 1 + amp * Math.sin(t * 1.5 + i * 1.9 + r * 2.4)), sum = w.reduce((a, b) => a + b, 0), tot = vw * 1.02 / F;
    L.forEach((l, i) => { const q = tot * w[i] / sum, a = l.a; let k = 0; while (k < 3 && q > a[k + 1]) k++; const v = Math.round(cl(50 + 25 * (k + (q - a[k]) / Math.max(.001, a[k + 1] - a[k])), 50, 150) * 2) / 2; if (v !== l.w) { l.w = v; l.s.style.fontVariationSettings = `'wdth' ${v}`; } });
  });
  this.boom = e => rows.forEach((L, r) => L.forEach((l, i) => { const c = i - (L.length - 1) / 2, y = rows.length > 1 ? (r - .5) * 2 : (i % 2 ? 1 : -1); l.s.style.transform = e < .001 ? '' : `translate3d(${c * e * 52}vw,${y * e * 46}vh,0) rotate(${(i % 2 ? 1 : -1) * e * 38}deg) scale(${1 + e * .5})`; }));
}
const kC = new Kin($('#k-crac')), kR = new Kin($('#roto'));

function layout() {
  vw = H.clientWidth; vh = innerHeight; por = vh > vw * 1.05; const y0 = scrollY;
  for (const s of secs) { const r = s.el.getBoundingClientRect(); s.top = r.top + y0; s.h = r.height; }
  keys(); kC.fit(); kR.fit(); if (gl) KNEE.size(q);
}

/* ---------- sonido, apagado hasta que lo prendas ---------- */
let ac = null, snd = false, creak = null;
const noise = d => { const b = ac.createBuffer(1, ac.sampleRate * d, ac.sampleRate), c = b.getChannelData(0); for (let i = 0; i < c.length; i++) c[i] = (Math.random() * 2 - 1); const s = ac.createBufferSource(); s.buffer = b; return s; };
const env = (g, a, d, v) => { const n = ac.currentTime; g.gain.setValueAtTime(.0001, n); g.gain.exponentialRampToValueAtTime(v, n + a); g.gain.exponentialRampToValueAtTime(.0001, n + a + d); };
function hit(kind) {
  if (!snd || !ac) return; const g = ac.createGain(); g.connect(ac.destination);
  if (kind === 'pop') { const o = ac.createOscillator(), n = noise(.5), f = ac.createBiquadFilter(), g2 = ac.createGain(); f.type = 'bandpass'; f.frequency.value = 1900; f.Q.value = .7; o.frequency.setValueAtTime(210, ac.currentTime); o.frequency.exponentialRampToValueAtTime(34, ac.currentTime + .35); env(g, .002, .7, .9); o.connect(g); g2.connect(ac.destination); env(g2, .001, .13, .8); n.connect(f).connect(g2); o.start(); o.stop(ac.currentTime + .8); n.start(); }
  else if (kind === 'thud') { const o = ac.createOscillator(); o.frequency.setValueAtTime(120, ac.currentTime); o.frequency.exponentialRampToValueAtTime(38, ac.currentTime + .2); env(g, .003, .35, .6); o.connect(g); o.start(); o.stop(ac.currentTime + .5); }
  else if (kind === 'rip') { const n = noise(.35), f = ac.createBiquadFilter(); f.type = 'bandpass'; f.Q.value = 1.4; f.frequency.setValueAtTime(700, ac.currentTime); f.frequency.exponentialRampToValueAtTime(3200, ac.currentTime + .22); env(g, .03, .22, .1); n.connect(f).connect(g); n.start(); }
  else { const o = ac.createOscillator(); o.type = 'triangle'; o.frequency.value = 520; env(g, .002, .06, .12); o.connect(g); o.start(); o.stop(ac.currentTime + .1); }
}
function strain(f) {
  if (!snd || !ac) return; if (!creak) { const o = ac.createOscillator(), l = ac.createBiquadFilter(), g = ac.createGain(); o.type = 'sawtooth'; l.type = 'lowpass'; l.frequency.value = 420; g.gain.value = 0; o.connect(l).connect(g).connect(ac.destination); o.start(); creak = { o, g }; }
  creak.g.gain.setTargetAtTime(f > .01 && f < 1 ? .05 + f * .11 : 0, ac.currentTime, .05); creak.o.frequency.setTargetAtTime(38 + f * f * 120 + Math.random() * 14 * f, ac.currentTime, .03);
}
$('#snd').onclick = e => { snd = !snd; e.currentTarget.setAttribute('aria-pressed', snd); if (snd) { try { ac = ac || new AudioContext(); ac.resume().catch(() => {}); hit('tick'); } catch (_) { snd = false; } } else if (creak) creak.g.gain.value = 0; };

/* ---------- romperlo ---------- */
const br = { f: 0, hold: false, auto: false, on: false, t: 0 }, hold = $('#hold'), fmt = n => n.toLocaleString('es-AR');
let shake = 0, flash = 0;
const press = v => { if (br.on) return; br.hold = v; hold.classList.toggle('on', v); };
hold.addEventListener('pointerdown', e => { if (e.button) return; try { hold.setPointerCapture(e.pointerId); } catch (_) {} press(true); });
['pointerup', 'pointercancel', 'lostpointercapture', 'blur'].forEach(n => hold.addEventListener(n, () => press(false)));
hold.addEventListener('contextmenu', e => e.preventDefault());
hold.addEventListener('keydown', e => { if (e.key === ' ' || e.key === 'Enter') { e.preventDefault(); if (!e.repeat) press(true); } });
hold.addEventListener('keyup', e => { if (e.key === ' ' || e.key === 'Enter') { e.preventDefault(); press(false); } });
hold.addEventListener('click', e => { if (!e.detail && !br.hold) br.auto = true; });
function snap() { br.on = true; br.t = 0; br.f = 1; br.hold = br.auto = false; hold.classList.remove('on'); shake = RM ? 0 : 1.5; flash = RM ? 0 : 1; hit('pop'); try { navigator.vibrate && navigator.userActivation && navigator.userActivation.hasBeenActive && navigator.vibrate([90, 40, 200]); } catch (_) {} by.romper.el.style.setProperty('--bg', 'var(--sangre)'); curO = null; }
function mend() { br.on = br.auto = br.hold = false; br.f = br.t = 0; by.romper.el.style.setProperty('--bg', 'var(--coagulo)'); curO = null; }
$('#again').onclick = () => { mend(); const s = by.romper; scrollTo({ top: s.top + (s.h - vh) * .2, behavior: 'instant' }); setTimeout(() => hold.focus({ preventScroll: true }), 420); };

/* ---------- dividir ---------- */
const spl = { on: 0, x: .5, u: .5, touched: false, a: { acl: 1, brk: 1, rec: 1, gra: 0, tun: 0, scr: 0, drT: 0, drF: 0 }, b: { acl: 0, brk: 0, gra: 1, gpas: 1, tun: 1, drT: 1, drF: 1, scr: 1, g0: 0, g1: 1 } }, grab = $('#grab');
grab.addEventListener('pointerdown', e => { spl.touched = true; grab.setPointerCapture(e.pointerId); spl.u = cl(e.clientX / vw, .04, .96); });
grab.addEventListener('pointermove', e => { if (grab.hasPointerCapture(e.pointerId)) spl.u = cl(e.clientX / vw, .04, .96); });
grab.addEventListener('keydown', e => { const d = { ArrowLeft: -.06, ArrowRight: .06 }[e.key]; if (d) { e.preventDefault(); spl.touched = true; spl.u = cl(spl.u + d, .04, .96); } });

/* ---------- injertos ---------- */
const GR = [
  ['Tendón rotuliano', 'Hueso con hueso.', [['1/3', 'del tendón de adelante, con un taco de hueso en cada punta.'], ['7,7', 'de cada 100 se rompen en 10 años.'], ['63', 'de cada 100 sienten dolor al arrodillarse, 20 años después.']]],
  ['Isquiotibiales', 'Dos tendones, un cordón.', [['2', 'tendones de atrás del muslo, plegados.'], ['13', 'de cada 100 se rompen en 10 años.'], ['20', 'de cada 100 sienten dolor al arrodillarse, 20 años después.']]],
  ['Cuádriceps', 'El más grueso.', [['÷4', 'el riesgo de dolor donde te cortan, comparado con el rotuliano.'], ['4,7', 'de cada 100 se vuelven a operar en 2 años, en Dinamarca.'], ['?', 'Es el que menos años de seguimiento tiene.']]],
  ['Donante', 'De otra persona.', [['0', 'tendones tuyos. Se recupera más liviano.'], ['25', 'de cada 100 fallan en gente joven y muy activa.'], ['9,6', 'fallan si esa misma gente usa un tendón propio.']]]
];
GR[3][2][0][1] = 'tendones tuyos. Nada duele donde nadie cortó.';
const gw = [0, 1, 0, 0]; let gi = 0;
const tabs = $('#tabs'), gbox = $('#gi');
const pick = (i, quiet) => {
  gi = i; [...tabs.children].forEach((b, j) => { b.setAttribute('aria-selected', j === i); b.tabIndex = j === i ? 0 : -1; });
  const [, h, L] = GR[i]; gbox.innerHTML = `<div class="sw" style="display:grid;gap:inherit"><h3 class="l">${h}</h3><dl>${L.map(([a, b]) => `<div><dt>${a}</dt><dd>${b}</dd></div>`).join('')}</dl></div>`; if (!quiet) hit('rip');
};
GR.forEach((g, i) => { const b = D.createElement('button'); b.type = 'button'; b.setAttribute('role', 'tab'); b.textContent = g[0]; b.onclick = () => pick(i); tabs.append(b); });
tabs.addEventListener('keydown', e => { const d = { ArrowRight: 1, ArrowLeft: -1 }[e.key]; if (d) { e.preventDefault(); pick((gi + d + 4) % 4); tabs.children[gi].focus(); } });
pick(0, true);

/* ---------- 100 rodillas ---------- */
const OP = [[81, 'Hacer algún deporte', 'vuelven a hacer algún deporte.'], [65, 'Volver a su nivel', 'vuelven al nivel que tenían antes.'], [55, 'Competir', 'vuelven a competir.'], [15, 'Romperse otra vez', 'se rompen otro cruzado: 7 el injerto, 8 el de la otra rodilla.'], [23, 'Menos de 25 años y de vuelta al deporte', 'se rompen otro cruzado si tienen menos de 25 y vuelven al deporte.']];
let cT = 81, cV = 0; const cn = $('#cn'), ops = $('#op');
const opt = i => { cT = OP[i][0]; [...ops.children].forEach((b, j) => b.setAttribute('aria-pressed', j === i)); $('#ct').textContent = OP[i][2]; if (gl) KNEE.setHundred(cT); };
OP.forEach((o, i) => { const b = D.createElement('button'); b.type = 'button'; b.textContent = o[1]; b.onclick = () => { opt(i); hit('rip'); }; ops.append(b); });

/* ---------- copiar ---------- */
$('#copy').onclick = async e => {
  const b = e.currentTarget, L = $$('#preg li'), t = L.map(l => '- ' + l.textContent).join('\n');
  try { await navigator.clipboard.writeText(t); b.textContent = 'Copiadas'; } catch (_) { const r = D.createRange(); r.selectNodeContents($('#preg')); const s = getSelection(); s.removeAllRanges(); s.addRange(r); b.textContent = 'Quedaron seleccionadas'; }
  setTimeout(() => b.textContent = 'Copiar las preguntas', 2200);
};

/* ---------- bucle ---------- */
let anc = null, rzP = false, gl = false, live = false, q = 1.5, qMax = 1.5, T = 0, last = 0, ys = scrollY, mx = 0, my = 0, px = 0, py = 0, intro = 0, ph = 0, dkO = null, curO = null, nvO = null, visO = -1, hitQ = false, fA = 16, fN = 0, fT = 0;
addEventListener('pointermove', e => { if (e.pointerType === 'mouse') { px = e.clientX / vw * 2 - 1; py = e.clientY / vh * 2 - 1; } }, { passive: true });
const set = (e, k, v) => { const c = e._c || (e._c = {}); if (c[k] !== v) { c[k] = v; k[0] === '-' ? e.style.setProperty(k, v) : e.style[k] = v; } }, txt = (e, v) => { if (e._t !== v) { e._t = v; e.textContent = v; } };
const el = Object.fromEntries(['ms', 'm1', 'm2', 'm3', 'm4', 'rA', 'rB', 'nw', 'kg', 'roto', 'flash', 'scan', 'pd', 'ring', 'lado', 'pip', 'paso', 'mes', 'gl'].map(i => [i, D.getElementById(i)]));
const xs = [el.lado, grab, $('.sA'), $('.sB')], msB = $('#ms b'), nwB = $('#nw b'), mesB = $('#mes b'), t1 = $('#mri img'), fig = $('#mri figure'), pips = $$('#pip img'), pas = $$('#paso i'), hdr = $('header'), navs = $$('header nav a'), labs = $$('.lab');
const NAV = { instante: 0, adentro: 0, romper: 0, prueba: 0, sin: 1, ellos: 1, precio: 1, operar: 2, injertos: 3, meses: 4, vuelta: 4 };
const gaitF = f => 4 + 15 * Math.exp(-(((f - .15) / .085) ** 2)) + 58 * Math.exp(-(((f - .72) / .115) ** 2));
const MO = [[.03, 0], [.19, .9], [.34, 1.6], [.51, 3], [.67, 6], [.84, 9], [1, 9]];
const LP = { femur: [.33, .27, .1], tibia: [.27, -.27, .12], meni: [.34, -.035, .06], lca: null }, out = { x: 0, y: 0 };

function count(b, n) { const t0 = performance.now(); cancelAnimationFrame(b._r); (function go(t) { const k = cl((t - t0 - 250) / 1100), e = 1 - Math.pow(1 - k, 4); b.textContent = '+' + Math.round(n * e); if (k < 1) b._r = requestAnimationFrame(go); })(t0); }

function dom(dt) {
  const near = y => y > -vh * .02; let cur = secs[0];
  for (const s of secs) { s.p = (ys - s.top) / Math.max(1, s.h - vh); s.v = ys > s.top - vh && ys < s.top + s.h; if (ys + 34 >= s.top) cur = s; }
  if (!rzP) { const o = scrollY - cur.top, t = cur.h > vh * 1.05; anc = { s: cur, h: cur.h, t, p: o / (t ? cur.h - vh : cur.h) }; }
  if (cur.dk !== dkO) { dkO = cur.dk; hdr.classList.toggle('dk', dkO); }
  if (cur !== curO) { curO = cur; hdr.style.setProperty('--hb', getComputedStyle(cur.el).backgroundColor); }
  const nv = NAV[cur.id]; if (nv !== nvO) { nvO = nv; navs.forEach((a, i) => i === nv ? a.setAttribute('aria-current', 'true') : a.removeAttribute('aria-current')); if (nv != null && navs[nv].parentNode.scrollWidth > navs[nv].parentNode.clientWidth) navs[nv].parentNode.scrollTo({ left: navs[nv].offsetLeft - 30, behavior: 'smooth' }); }
  for (const s of strips) if (!s.done) { const r = by[s.sec.id]; if (ys > r.top - vh * 3) { s.done = 1; const m = s.el.dataset.src; $$('img', s.el).forEach(i => i.src = m); } }
  for (const b of beats) {
    if (b.el === el.rA || b.el === el.nw || b.el === hold) { if (br.on) { if (b.st !== 1) { b.st = 1; b.el.classList.remove('in'); b.el.classList.add('past'); } continue; } }
    const p = b.s.p, st = (b.f ? ys < b.s.top - vh * .22 : p < b.i) || !live || b.s.top - ys > vh * .55 ? 0 : p > b.o ? 1 : 2; if (st === b.st) continue;
    b.el.classList.toggle('in', st === 2); b.el.classList.toggle('past', st === 1); if (st === 2 && b.st >= 0) { b.n.forEach(x => count(x, +x.dataset.n)); if (b.el.classList.contains('beat')) hit('rip'); } b.st = st;
  }
  el.rB.classList.toggle('in', br.on && br.t > (RM ? 0 : .6) && by.romper.v); 

  let s = by.crac; if (s.v) { fN % 2 || kC.t(RM ? 0 : T, .34 + .2 * cl(s.p)); kC.boom(ss(s.p, .38, .98)); }
  s = by.instante; if (s.v) {
    const k = lin(s.p, .1, .72); txt(msB, String(Math.round(k * 40)).padStart(2, '0')); set(el.ms, '--w', Math.round(50 + k * 62));
    txt(el.m1, Math.round(23 + 24 * k) + '°'); txt(el.m2, Math.round(12 * k) + '°'); txt(el.m3, Math.round(8 * k) + '°'); txt(el.m4, (3.2 * k).toFixed(1).replace('.', ',') + ' × tu peso');
    if (k >= 1 && !hitQ) { hitQ = true; if (!RM) { shake = Math.max(shake, .8); flash = Math.max(flash, .5); } hit('thud'); } if (k < .9) hitQ = false;
  }
  s = by.adentro; const la = ss(s.p, .7, .76) * (1 - ss(s.p, .94, .99));
  s = by.romper; if (s.v) {
    set(hold, '--o', (100 - br.f * 100).toFixed(1)); txt(nwB, fmt(Math.round(br.f * 2160))); txt(el.kg, Math.round(br.f * 220) + ' kilos colgando');
    const e = br.on ? 1 - Math.exp(-br.t * 5) : 0; set(el.roto, 'opacity', br.on ? 1 : 0); if (br.on) { fN % 2 || kR.t(RM ? 0 : T * 1.4, .25 + .5 * Math.exp(-br.t * 1.6)); set(el.roto, 'transform', `scale(${(2.4 - 1.4 * e).toFixed(3)})`); }
  }
  s = by.prueba; if (s.v) {
    const a = ss(s.p, .02, .26), c = ss(s.p, .63, .74), z = ss(s.p, .34, .5), w = por ? 1.12 : 1.5; set(t1, 'clipPath', `inset(0 0 ${((1 - a) * 100).toFixed(2)}% 0)`); set(el.pd, 'clipPath', `inset(0 0 ${((1 - c) * 100).toFixed(2)}% 0)`);
    const sc = a < 1 ? a : c > 0 && c < 1 ? c : -1; set(el.scan, 'opacity', sc < 0 ? 0 : 1); if (sc >= 0) set(el.scan, 'top', (sc * 100).toFixed(2) + '%');
    set(el.ring, '--o', (1 - ss(s.p, .42, .54)).toFixed(3)); set(fig, 'transform', `translate3d(${por ? 0 : mix(12, 17, z)}vw,${por ? mix(-6, -4, z) : 0}vh,0) scale(${mix(1, w, z).toFixed(3)})`); set(fig, 'transformOrigin', '58% 46%');
  }
  s = by.camino; spl.on = s.p > -.45 && s.p < 1.12 ? 1 : 0; if (s.v) {
    const u = spl.touched || RM ? spl.u : .5 + (por ? .1 : .2) * Math.sin(T * .9), e = ss(s.p, .88, 1.05); spl.x += (mix(u, 1.04, e) - spl.x) * (1 - Math.exp(-dt * 11)); const x = (spl.x * 100).toFixed(2) + '%'; for (const e of xs) set(e, '--x', x); grab.setAttribute('aria-valuenow', Math.round(cl(spl.x) * 100));
  }
  s = by.operar; if (s.v) {
    const st = [[.24, .39], [.40, .545], [.56, .695], [.71, .85], [.86, .96]]; pas.forEach((b, i) => set(b, '--k', lin(s.p, st[i][0], st[i][1]).toFixed(3)));
    const o = ss(s.p, .725, .75); set(el.pip, 'opacity', o.toFixed(2)); set(el.pip, 'transform', `scale(${(.3 + .7 * o).toFixed(3)}) rotate(${((1 - o) * -50).toFixed(1)}deg)`); const a = ss(s.p, .775, .79), b = ss(s.p, .865, .885); [1, a, b].forEach((v, i) => set(pips[i], 'opacity', v.toFixed(2)));
  }
  s = by.cien; if (s.v) { const g = s.p > -.25 ? cT : 0; cV += (g - cV) * (1 - Math.exp(-dt * 7)); txt(cn, String(Math.round(cV))); }
  s = by.meses; if (s.v) { let i = 0; while (i < MO.length - 2 && s.p > MO[i + 1][0]) i++; const m = mix(MO[i][1], MO[i + 1][1], lin(s.p, MO[i][0], MO[i + 1][0])); txt(mesB, String(Math.floor(m + .001))); set(el.mes, '--w', Math.round(50 + m * 7.5 + (m % 1) * 14)); }
  set(el.flash, 'opacity', flash > .01 ? (flash * .92).toFixed(2) : 0); flash *= Math.exp(-dt * 6.5);
  return la;
}

function knee(dt, la) {
  sample(ys); const w = window.KNEE, R = by.romper, I = by.instante;
  if (intro < 1) { intro = Math.min(1, intro + dt / (RM ? .01 : 2.6)); if (by.crac.v) { S.pf = ss(intro, 0, .72); S.pv = 1 - ss(intro, .78, 1); const b = ss(intro, .62, .92); S.bone *= b; S.lig *= b; S.men *= b; S.acl *= b; S.az += (1 - ss(intro, 0, 1)) * 2.4; S.d *= 1 + (1 - ss(intro, 0, .9)) * .5; } }
  // el instante: números y rodilla dicen lo mismo
  const wi = ss(I.p, -.05, .06) * (1 - ss(I.p, 1, 1.06)); if (wi > 0) { const k = lin(I.p, .1, .72); S.flex = mix(S.flex, 23 + 24 * k, wi); S.val = 12 * k * wi; S.rot = 8 * k * wi; }
  // caminar
  if (S.gait > .01 && !RM) { ph = (ph + dt * (.72 + .55 * S.gs)) % 1; const f = gaitF(ph) * (1 + .35 * S.gs), hip = (24 + 9 * S.gs) * Math.cos(6.28318 * (ph - .02)) + 6; const g = S.gait; S.flex = mix(S.flex, f, g); S.tilt = mix(S.tilt, hip / Math.max(3, S.flex), g); S.ty += Math.abs(Math.sin(6.28318 * ph)) * .16 * S.gs * g; }
  if (S.twist > .01 && !RM) { const a = Math.sin(T * 3.1); S.rot += a * 9 * S.twist; S.az += Math.sin(T * 1.55) * .5 * S.twist; S.flex = mix(S.flex, 34 + 14 * Math.cos(T * 3.1), S.twist); S.roll += a * .06 * S.twist; }
  if (S.jolt > .01) { const c = (T * .75) % 1, j = Math.exp(-(((c - .3) / .09) ** 2)); S.drw += j * .13 * S.jolt; S.rot += j * 9 * S.jolt; if (!RM) shake = Math.max(shake, j * .12 * S.jolt); }
  if (S.pul > .01) S.pul *= .45 + .55 * Math.max(0, Math.sin(T * 4.2));
  if (S.push > .01) { const c = (T * .62) % 1, j = ss(c, .12, .3) * (1 - ss(c, .55, .8)); spl.a.drw = j * .15 * S.push; spl.b.drw = j * .02 * S.push; spl.a.ink = 1; spl.b.ink = 0; S.drw += spl.a.drw; }
  // romper
  if (R.p > -.6 && R.p <= 1.02) {
    if (br.auto) br.hold = true; if (!br.on) { br.f = cl(br.f + dt * (br.hold ? .42 : -.9)); strain(br.f); if (br.f >= 1 || R.p > .58) snap(); }
    const f = br.f; if (!br.on) { S.ten = .45 + f * .55; S.brk = ss(f, .66, 1) * .5; S.rec = ss(f, .7, 1) * .25; S.drw += f * .07; S.d *= 1 - f * .16; if (!RM) shake = Math.max(shake, f * f * .16); S.glo = f * .8; }
    else { br.t += dt; const e = 1 - Math.exp(-br.t * 9); S.ten = 1; S.brk = 1; S.rec = e * (1 + .35 * Math.exp(-br.t * 4) * Math.sin(br.t * 26)); S.d *= mix(.84, 1.28, 1 - Math.exp(-br.t * 4)); S.drw += .07 * Math.exp(-br.t * 3); S.glo = Math.exp(-br.t * 2); }
    w.burst(br.on && br.t < 7 ? br.t : -1);
  } else { w.burst(-1); if (creak) creak.g.gain.value = 0; }
  // injertos elegidos
  const J = by.injertos; if (J.p > -.3 && J.p < 2) { const e = 1 - Math.exp(-dt * 6), b = ss(J.p, -.25, 0); for (let i = 0; i < 4; i++) { gw[i] += ((i === gi ? 1 : 0) - gw[i]) * e; S['g' + i] = mix(i === 1 ? 1 : 0, gw[i], b); } }
  const v = cl(Math.max(S.vis, S.k > .005 ? 1 : 0)), vv = v < .01 ? 0 : +v.toFixed(2); const was = visO; visO = vv;
  if (S.vis > .01 && S.k > .005) S.vis = S.k > .3 ? 0 : S.vis;
  if (vv || was) {
    w.frame(S, dt, T, RM ? 0 : mx, RM ? 0 : my, shake, spl.on && S.vis > .01 ? spl : null);
    for (const l of labs) { set(l, 'opacity', por && l.dataset.k !== 'lca' ? '0' : la.toFixed(2)); if (la > .01) { const k = l.dataset.k, P = w.P; if (k === 'lca') w.project(tmp.copy(P.F0).lerp(P.T0, .5), null, out); else w.project(tmp.set(...LP[k]), k === 'femur' ? null : 'T', out); l.style.transform = `translate3d(${out.x.toFixed(1)}px,${out.y.toFixed(1)}px,0)`; } }
  } else for (const l of labs) set(l, 'opacity', '0');
}
let tmp;
function tick(now) {
  requestAnimationFrame(tick); const raw = now - last, dt = Math.min(.05, Math.max(.001, raw / 1000)); last = now; T += dt; fN++;
  const sy = scrollY; let d = sy - ys; if (Math.abs(d) > vh * 2.2) ys = sy - Math.sign(d) * vh * .9; ys += (sy - ys) * (RM ? 1 : 1 - Math.exp(-dt * 8)); if (Math.abs(sy - ys) < .4) ys = sy;
  mx += (px - mx) * (1 - Math.exp(-dt * 4)); my += (py - my) * (1 - Math.exp(-dt * 4));
  if (by.romper.p < -.55 && (br.on || br.f)) mend();
  const la = dom(dt); if (gl) { knee(dt, la); } shake *= Math.exp(-dt * 4.2); if (shake < .004) shake = 0;
  // resolución según la placa de video
  if (gl && visO > 0 && raw < 200) { fA += (raw - fA) * .06; fT += raw; if (fT > 900) { fT = 0; let n = q; if (fA > 23 && q > .7) n = Math.max(.7, q * .86); else if (fA < 14 && q < qMax) n = Math.min(qMax, q * 1.08); if (Math.abs(n - q) > .02) { q = n; KNEE.size(q); fA = 17; } } }
}

/* ---------- arranque ---------- */
const load = s => new Promise((ok, no) => { const e = D.createElement('script'); e.src = s; e.onload = ok; e.onerror = () => no(new Error(s)); D.head.append(e); });
const LD = $('#load b'); let lw = 50, lt = 50, lr = 0; (function grow() { lw += (lt - lw) * .09; LD.style.setProperty('--w', lw.toFixed(1)); if (!lr) requestAnimationFrame(grow); })();
async function boot() {
  const files = ['https://cdnjs.cloudflare.com/ajax/libs/three.js/0.158.0/three.min.js', 'geo1.js', 'geo2.js', 'geo3.js', 'geo4.js', 'scene.js'];
  const fonts = Promise.race([D.fonts ? Promise.all([D.fonts.load("900 40px Anybody"), D.fonts.load("600 18px 'Hanken Grotesk'")]).catch(() => {}) : 0, new Promise(r => setTimeout(r, 3500))]);
  try {
    for (const f of files) { await load(f); lt += 11; }
    KNEE.init(el.gl); tmp = new THREE.Vector3(); qMax = Math.min(devicePixelRatio || 1, vw < 820 ? 1.7 : 1.6); q = Math.min(qMax, 1.25); gl = true; const rest = () => new Promise(r => setTimeout(r, 30)); await rest(); KNEE.size(.5); KNEE.compile(); KNEE.setHundred(81, true);
    // la placa dibuja una vez cada pieza antes de abrir, así no hay tirones al bajar
    const warm = [{}, { mus: 1, ham: 1, exp: .5 }, { ghost: .9, glo: 1, ten: .8 }, { ghost: .9, brk: 1, rec: 1, burst: .3 }, { acl: 0, ghost: .6, tun: 1, drT: .5 }, { acl: 0, ghost: .6, tun: 1, drT: 1, drF: .5 }, { acl: 0, ghost: .8, ink: 1, tun: 1, drT: 1, drF: 1, gra: 1, gpas: 1, scr: 1 }, { gsel: 1, gra: 1, bone: 0, lig: 0, men: 0, g0: 1, g1: 0 }, { crk: 1, hM: 1, mout: .5, bone: 0, acl: 0 }, { pv: 1, pf: .5, bone: .5, lig: .5, men: .5 }, { mus: 1, hH: 1, hP: 1, qua: 1 }, { vis: 0, k: 1 }];
    for (const w of warm) { lt = Math.min(150, lt + 5); KNEE.burst(w.burst || -1); KNEE.frame(Object.assign({}, DEF, w), .02, 1, 0, 0, 0, null); await rest(); }
    KNEE.frame(Object.assign({}, DEF, { ghost: .8 }), .02, 1, 0, 0, 0, spl.on ? null : Object.assign({}, spl, { on: 1 })); KNEE.burst(-1); lt = 150; await rest(); KNEE.size(q);
  } catch (e) { console.warn('Sin 3D:', e.message); gl = false; H.classList.add('nogl'); }
  await fonts; layout(); opt(0); lr = 1; live = true; ys = scrollY; last = performance.now(); H.classList.add('ready'); requestAnimationFrame(tick);
}
// al girar el celular o cambiar la ventana, seguís en la misma parte
let rz; addEventListener('resize', () => {
  if (!live) return; if (H.clientWidth !== vw || Math.abs(innerHeight - vh) > 130 || vw > 820) rzP = true; clearTimeout(rz);
  rz = setTimeout(() => { if (!rzP) return; layout(); if (anc && Math.abs(anc.s.h - anc.h) > 1) { const s = anc.s; ys = s.top + anc.p * (anc.t ? Math.max(1, s.h - vh) : s.h); scrollTo({ top: ys, behavior: 'instant' }); } rzP = false; }, 120);
});
new ResizeObserver(() => { if (live) { const y0 = scrollY; for (const s of secs) { const r = s.el.getBoundingClientRect(); s.top = r.top + y0; s.h = r.height; } keys(); } }).observe($('main'));
boot();
})();
