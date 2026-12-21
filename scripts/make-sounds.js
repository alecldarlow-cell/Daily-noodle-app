#!/usr/bin/env node
/**
 * Renders the website's in-play tones for Tangle, Borders and Reckon (tracker AF-013) to
 * small WAV files the app plays through shared/sound (ADR-009). The notes are copied from
 * the site's engines, where each sound is a few Web Audio oscillators:
 *
 *   tone(f, t, dur, type, g): an oscillator of `type` at `f` Hz from `t` s, its gain from
 *   0.0001 rising exponentially to `g` over 12 ms, falling exponentially to 0.0001 at
 *   t + dur, stopped at t + dur + 0.05 s (Reckon: + 0.03 s).
 *
 * Here each oscillator is the same band-limited wave Web Audio plays (a sum of its
 * harmonics below Nyquist, peak-normalised as the spec does), under the same envelope,
 * mixed and written as 16-bit mono PCM at 22,050 Hz. Pure arithmetic, no randomness and
 * no dependencies, so the files come out the same every time:
 *
 *   node scripts/make-sounds.js          writes assets/sounds/<cue>.wav
 *   node scripts/make-sounds.js --check  fails if a committed file differs from what it renders
 *
 * Where a site sound depends on the play (Tangle's step rises with the path's length, its
 * word chime with the word's; Reckon's result with the answer's zone), there is one file
 * per value the site can play. Reckon's Lock in and its result 120 ms later (the page's
 * setTimeout) are one file per zone, so no timer is needed. Mini, Doku, Sweep, Path and
 * Link have no in-play sounds; their celebration jingle (`jingle`) is engines/finish.js
 * `JINGLE` (website PR #40, AF-013), played on a fresh win only. Since 21 Dec 2026 (website
 * PR #315, the "Marimba hop") that is a spec of mallet notes in a small room, not tones:
 * renderJingle() plays it as the site does with every note centred and no humanising, and
 * loudness() is how its gain was matched to the old jingle on a phone speaker.
 */
const fs = require('fs');
const path = require('path');

const ROOT = path.join(__dirname, '..');
const OUT = path.join(ROOT, 'assets/sounds');
const RATE = 22050;

/** engines/tangle.js and engines/borders.js stop an oscillator 50 ms after its fade; reckon.js 30 ms. */
const tone = (f, t, dur, type, g, tail = 0.05) => ({ f, t, dur, type, g, tail });
const reckonTone = (f, t, dur, type, vol) => tone(f, t, dur, type, vol, 0.03);
const semis = (base, n) => base * Math.pow(2, n / 12);

/** Every cue, by name: its tones, as the site's sfx / SND objects play them. */
const CUES = {};

// engines/tangle.js sfx
for (let k = 1; k <= 12; k++)
  CUES[`tangle-step-${k}`] = [tone(semis(392, k), 0, 0.08, 'sine', 0.05)];
for (let n = 3; n <= 8; n++)
  CUES[`tangle-word-${n}`] = [
    tone(semis(523, n), 0, 0.3, 'triangle', 0.14),
    tone(semis(784, n), 0.08, 0.42, 'triangle', 0.12),
  ];
CUES['tangle-meh'] = [tone(220, 0, 0.14, 'sine', 0.06)];
CUES['tangle-tick'] = [tone(880, 0, 0.05, 'square', 0.03)];
CUES['tangle-star'] = [523, 659, 784, 1047, 1319].map((f, i) =>
  tone(f, i * 0.08, 0.5, 'triangle', 0.11),
);
CUES['tangle-done'] = [784, 659, 523, 392].map((f, i) => tone(f, i * 0.12, 0.5, 'triangle', 0.12));

// engines/borders.js sfx (fail() is never called by the page, so it isn't rendered)
CUES['borders-right'] = [
  tone(659, 0, 0.35, 'triangle', 0.16),
  tone(988, 0.09, 0.5, 'triangle', 0.14),
];
CUES['borders-wrong'] = [tone(196, 0, 0.32, 'sine', 0.22), tone(147, 0.08, 0.4, 'sine', 0.16)];
CUES['borders-hint'] = [tone(523, 0, 0.18, 'sine', 0.08)];
CUES['borders-pass'] = [523, 659, 784, 1047].map((f, i) =>
  tone(f, i * 0.11, 0.6, 'triangle', 0.13),
);

// engines/reckon.js SND: lock() then, 120 ms later, res(z)
const res = (z, at) => {
  if (z === 0)
    return [660, 830, 990, 1320].map((f, i) =>
      reckonTone(f, at + i * 0.07, 0.22, 'triangle', 0.09),
    );
  if (z <= 2)
    return [
      reckonTone(620, at, 0.14, 'triangle', 0.09),
      reckonTone(z === 1 ? 830 : 740, at + 0.09, 0.2, 'triangle', 0.08),
    ];
  if (z === 3) return [reckonTone(520, at, 0.2, 'triangle', 0.07)];
  return [reckonTone(150, at, 0.25, 'sine', 0.14)];
};
CUES['reckon-tick'] = [reckonTone(1500, 0, 0.025, 'triangle', 0.03)];
for (let z = 0; z <= 4; z++)
  CUES[`reckon-lock-${z}`] = [reckonTone(440, 0, 0.08, 'triangle', 0.09), ...res(z, 0.12)];
CUES['reckon-done'] = [523, 659, 784, 1047].map((f, i) =>
  reckonTone(f, i * 0.11, 0.35, 'triangle', 0.09),
);

// engines/finish.js JINGLE (AF-013; the "Marimba hop", Alec's pick on 21 Dec 2026, was six triangle
// tones). Not tone()s: each note is a mallet (four sine partials and a short filtered click), and the
// notes share a small room (a seeded-noise reverb). See renderJingle() below and the site's jingle().
const JINGLE = {
  // master gain, set so the jingle is as loud on a phone speaker as the old one (see loudness())
  gain: 0.235,
  // [Hz, start s, gain, decay s, pan (website only; the app is mono)]: G4 C5 E5 G5 up, then C3 C4 E5 G5 C6
  notes: [
    [392, 0, 0.28, 0.35, -0.3],
    [523.25, 0.08, 0.28, 0.35, -0.12],
    [659.25, 0.16, 0.28, 0.35, 0.1],
    [783.99, 0.24, 0.28, 0.35, 0.3],
    [130.81, 0.36, 0.2, 0.8, 0],
    [261.63, 0.36, 0.26, 0.8, 0],
    [659.25, 0.36, 0.18, 0.8, -0.15],
    [783.99, 0.36, 0.16, 0.8, 0.15],
    [1046.5, 0.36, 0.32, 0.9, 0.05],
  ],
  // a mallet's partials: [x frequency, x gain, x decay, + s, attack s], decay = x decay * note decay + s
  partials: [
    [1, 1, 1, 0, 0.004],
    [1.003, 0.4, 0.9, 0, 0.004],
    [3.93, 0.3, 0, 0.07, 0.002],
    [9.2, 0.08, 0, 0.025, 0.001],
  ],
  // the strike: [s of noise, band-pass at x the note, Q, x gain]
  click: [0.02, 2, 2, 0.6],
  // the room: [impulse s, level (per-sample amplitude x sqrt(rate)), low-pass Hz, noise seed]
  room: [1, 0.254, 4500, 20261221],
  // a linear fade to silence over [from, to] s: the whole jingle ends at `to`
  fade: [1, 1.09],
};
CUES['jingle'] = JINGLE;

/** The same 32-bit generator as the site's jingle (mulberry32), so the room is the same every time. */
function rng(seed) {
  let a = seed >>> 0;
  return () => {
    a = (a + 0x6d2b79f5) >>> 0;
    let t = a;
    t = Math.imul(t ^ (t >>> 15), t | 1);
    t ^= t + Math.imul(t ^ (t >>> 7), t | 61);
    return ((t ^ (t >>> 14)) >>> 0) / 4294967296;
  };
}

/** Web Audio's BiquadFilterNode (Audio EQ Cookbook, as the spec gives it), applied in place. */
function biquad(x, type, f, q, rate = RATE) {
  const w = (2 * Math.PI * f) / rate;
  const cos = Math.cos(w);
  // lowpass/highpass take Q in dB in Web Audio; bandpass takes it as is
  const alpha = Math.sin(w) / (2 * (type === 'bandpass' ? q : Math.pow(10, q / 20)));
  let b0, b1, b2;
  if (type === 'lowpass') [b0, b1, b2] = [(1 - cos) / 2, 1 - cos, (1 - cos) / 2];
  else if (type === 'highpass') [b0, b1, b2] = [(1 + cos) / 2, -(1 + cos), (1 + cos) / 2];
  else [b0, b1, b2] = [alpha, 0, -alpha];
  const a0 = 1 + alpha;
  const a1 = -2 * cos;
  const a2 = 1 - alpha;
  let x1 = 0;
  let x2 = 0;
  let y1 = 0;
  let y2 = 0;
  for (let i = 0; i < x.length; i++) {
    const y = (b0 * x[i] + b1 * x1 + b2 * x2 - a1 * y1 - a2 * y2) / a0;
    x2 = x1;
    x1 = x[i];
    y2 = y1;
    y1 = y;
    x[i] = y;
  }
  return x;
}

/** In-place radix-2 FFT (inverse when `inv`), for the room's convolution. */
function fft(re, im, inv) {
  const n = re.length;
  for (let i = 1, j = 0; i < n; i++) {
    let bit = n >> 1;
    for (; j & bit; bit >>= 1) j ^= bit;
    j ^= bit;
    if (i < j) {
      [re[i], re[j]] = [re[j], re[i]];
      [im[i], im[j]] = [im[j], im[i]];
    }
  }
  for (let len = 2; len <= n; len <<= 1) {
    const ang = ((inv ? 2 : -2) * Math.PI) / len;
    for (let i = 0; i < n; i += len)
      for (let k = 0; k < len / 2; k++) {
        const wr = Math.cos(ang * k);
        const wi = Math.sin(ang * k);
        const ar = re[i + k + len / 2];
        const ai = im[i + k + len / 2];
        const tr = ar * wr - ai * wi;
        const ti = ar * wi + ai * wr;
        re[i + k + len / 2] = re[i + k] - tr;
        im[i + k + len / 2] = im[i + k] - ti;
        re[i + k] += tr;
        im[i + k] += ti;
      }
  }
  if (inv) for (let i = 0; i < n; i++) re[i] /= n;
}

/** `x` convolved with `h`, cut to x's length (the jingle ends with the fade anyway). */
function convolve(x, h) {
  let n = 1;
  while (n < x.length + h.length) n <<= 1;
  const ar = new Float64Array(n);
  const ai = new Float64Array(n);
  const br = new Float64Array(n);
  const bi = new Float64Array(n);
  ar.set(x);
  br.set(h);
  fft(ar, ai, false);
  fft(br, bi, false);
  for (let i = 0; i < n; i++) {
    const r = ar[i] * br[i] - ai[i] * bi[i];
    ai[i] = ar[i] * bi[i] + ai[i] * br[i];
    ar[i] = r;
  }
  fft(ar, ai, true);
  return ar.slice(0, x.length);
}

/** An exponential attack then decay, as setValueAtTime(0.0001) + two exponentialRampToValueAtTime. */
function envelope(x, attack, dur, g) {
  const lo = 0.0001;
  if (x <= attack) return lo * Math.pow(g / lo, x / attack);
  if (x <= dur) return g * Math.pow(lo / g, (x - attack) / (dur - attack));
  return lo;
}

/** The jingle, mono, as the site plays it with every note centred and no humanising. */
function renderJingle(spec, rate = RATE) {
  const len = Math.round(spec.fade[1] * rate);
  const dry = new Float64Array(len);
  spec.notes.forEach(([f, t, g, d], k) => {
    const from = Math.round(t * rate);
    for (const [xf, xg, xd, plus, attack] of spec.partials) {
      const dur = xd * d + plus;
      const to = Math.min(len, from + Math.ceil((dur + 0.05) * rate));
      for (let i = from; i < to; i++) {
        const x = (i - from) / rate;
        dry[i] += Math.sin(2 * Math.PI * f * xf * x) * envelope(x, attack, dur, g * xg);
      }
    }
    const [secs, xf, q, xg] = spec.click;
    const r = rng(spec.room[3] + k + 1);
    const noise = new Float64Array(Math.floor(rate * secs));
    for (let i = 0; i < noise.length; i++) noise[i] = (r() * 2 - 1) * (1 - i / noise.length);
    biquad(noise, 'bandpass', f * xf, q, rate);
    for (let i = 0; i < noise.length && from + i < len; i++) dry[from + i] += noise[i] * g * xg;
  });
  const [secs, level, lp, seed] = spec.room;
  const r = rng(seed);
  const n = Math.round(secs * rate);
  const ir = new Float64Array(n);
  for (let i = 0; i < n; i++)
    ir[i] = ((r() * 2 - 1) * Math.pow(1 - i / n, 3) * level) / Math.sqrt(rate);
  const wet = biquad(convolve(dry, ir), 'lowpass', lp, 1, rate);
  const [f0, f1] = spec.fade;
  const out = new Float64Array(len);
  for (let i = 0; i < len; i++) {
    const s = i / rate;
    const fade = s <= f0 ? 1 : Math.max(0, (f1 - s) / (f1 - f0));
    out[i] = (dry[i] + wet[i]) * spec.gain * fade;
  }
  return out;
}

/**
 * How loud a cue sounds on a phone speaker: the loudest 400 ms of it, in dB RMS, after a
 * 280 Hz high-pass (most phone speakers give next to nothing below about 250 Hz).
 */
function loudness(samples, rate = RATE) {
  const x = biquad(Float64Array.from(samples), 'highpass', 280, -3, rate);
  const w = Math.round(0.4 * rate);
  let best = 0;
  let sum = 0;
  for (let i = 0; i < x.length; i++) {
    sum += x[i] * x[i];
    if (i >= w) sum -= x[i - w] * x[i - w];
    best = Math.max(best, sum / Math.min(i + 1, w));
  }
  return 10 * Math.log10(best);
}

/** Web Audio's built-in waves as Fourier sine series (the spec's PeriodicWave coefficients). */
function coeff(type, n) {
  if (type === 'sine') return n === 1 ? 1 : 0;
  if (type === 'square') return n % 2 ? 4 / (n * Math.PI) : 0;
  if (type === 'triangle')
    return n % 2 ? (8 * Math.sin((n * Math.PI) / 2)) / (n * Math.PI) ** 2 : 0;
  throw new Error(`unknown wave ${type}`);
}

/** One oscillator's wave, band-limited below Nyquist and scaled to a peak of 1. */
function wave(type, f) {
  const harmonics = [];
  for (let n = 1; n * f < RATE / 2; n++) {
    const b = coeff(type, n);
    if (b) harmonics.push([n, b]);
  }
  const at = (ph) => harmonics.reduce((s, [n, b]) => s + b * Math.sin(n * ph), 0);
  let peak = 0;
  for (let i = 0; i < 2048; i++) peak = Math.max(peak, Math.abs(at((2 * Math.PI * i) / 2048)));
  return (ph) => at(ph) / peak;
}

/** The gain envelope at time `x` after the tone's start (the engines' two exponential ramps). */
function gain(x, dur, g) {
  const lo = 0.0001;
  if (x <= 0.012) return lo * Math.pow(g / lo, x / 0.012);
  if (x <= dur) return g * Math.pow(lo / g, (x - 0.012) / (dur - 0.012));
  return lo;
}

/** A cue's samples, mixed. */
function render(tones) {
  const end = Math.max(...tones.map((t) => t.t + t.dur + t.tail));
  const len = Math.ceil(end * RATE);
  const out = new Float64Array(len);
  for (const t of tones) {
    const w = wave(t.type, t.f);
    const from = Math.round(t.t * RATE);
    const to = Math.min(len, Math.ceil((t.t + t.dur + t.tail) * RATE));
    for (let i = from; i < to; i++) {
      const x = (i - from) / RATE;
      out[i] += w(2 * Math.PI * t.f * x) * gain(x, t.dur, t.g);
    }
  }
  return out;
}

/** 16-bit mono PCM WAV bytes. */
function wav(samples) {
  const data = Buffer.alloc(samples.length * 2);
  samples.forEach((s, i) =>
    data.writeInt16LE(Math.round(Math.max(-1, Math.min(1, s)) * 32767), i * 2),
  );
  const h = Buffer.alloc(44);
  h.write('RIFF', 0, 'ascii');
  h.writeUInt32LE(36 + data.length, 4);
  h.write('WAVE', 8, 'ascii');
  h.write('fmt ', 12, 'ascii');
  h.writeUInt32LE(16, 16);
  h.writeUInt16LE(1, 20); // PCM
  h.writeUInt16LE(1, 22); // mono
  h.writeUInt32LE(RATE, 24);
  h.writeUInt32LE(RATE * 2, 28);
  h.writeUInt16LE(2, 32);
  h.writeUInt16LE(16, 34);
  h.write('data', 36, 'ascii');
  h.writeUInt32LE(data.length, 40);
  return Buffer.concat([h, data]);
}

/** Every cue's WAV bytes, by file name. */
function renderAll() {
  const files = {};
  for (const [name, cue] of Object.entries(CUES))
    files[`${name}.wav`] = wav(Array.isArray(cue) ? render(cue) : renderJingle(cue));
  return files;
}

module.exports = { CUES, JINGLE, RATE, renderAll, render, renderJingle, loudness };

if (require.main === module) {
  const files = renderAll();
  if (process.argv.includes('--check')) {
    const bad = Object.keys(files).filter((f) => {
      const p = path.join(OUT, f);
      return !fs.existsSync(p) || !fs.readFileSync(p).equals(files[f]);
    });
    if (bad.length) {
      console.error(`Differ from what make-sounds renders: ${bad.join(', ')}`);
      process.exit(1);
    }
    console.log(`${Object.keys(files).length} sounds match.`);
  } else {
    fs.mkdirSync(OUT, { recursive: true });
    for (const [f, b] of Object.entries(files)) fs.writeFileSync(path.join(OUT, f), b);
    const kb = Object.values(files).reduce((s, b) => s + b.length, 0) / 1024;
    console.log(
      `Wrote ${Object.keys(files).length} sounds (${kb.toFixed(0)} KB) to assets/sounds.`,
    );
  }
}
