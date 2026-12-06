// 昭和图形音效合成：零依赖，纯 JS 生成 44.1kHz 单声道。
// 词表 = references/motion-and-cuts.md「声音」一节。film.js 用 film.sfx(t, 名) / film.bed(起, 止, 名) 登记；
// 引擎还会自动登记：色场切断 → clack，持满一拍的大字切断 → thud，换装裱 → paper。
import { writeFile } from 'node:fs/promises';

export const RATE = 44100;
const TAU = Math.PI * 2;
function rng(seed = 1) { let s = seed >>> 0 || 1; return () => { s = (Math.imul(s, 1664525) + 1013904223) >>> 0; return s / 4294967296 * 2 - 1; }; }
const buf = dur => new Float32Array(Math.max(1, Math.round(dur * RATE)));
const env = (i, n, a, r) => { const t = i / RATE, e = n / RATE; return Math.min(1, t / Math.max(a, 1e-4), (e - t) / Math.max(r, 1e-4)); };
function lowpass(x, c) { const a = 1 - Math.exp(-TAU * c / RATE); let y = 0; for (let i = 0; i < x.length; i++) { y += a * (x[i] - y); x[i] = y; } return x; }
function highpass(x, c) { const a = 1 - Math.exp(-TAU * c / RATE); let l = 0; for (let i = 0; i < x.length; i++) { l += a * (x[i] - l); x[i] -= l; } return x; }
function bandpass(x, lo, hi) { return lowpass(highpass(x, lo), hi); }
function addInto(t, s, at, g = 1) { const o = Math.round(at * RATE); for (let i = 0; i < s.length; i++) { const j = o + i; if (j >= 0 && j < t.length) t[j] += s[i] * g; } }

/** 盖章：木柄落在纸上 —— 低频闷击 + 短促纸面噪声。 */
export function stamp(amp = 1) {
  const x = buf(.35), r = rng(3), n = x.length;
  for (let i = 0; i < n; i++) { const t = i / RATE; x[i] = (Math.sin(TAU * (90 - 40 * t) * t) * Math.exp(-t * 26) * .9 + r() * Math.exp(-t * 60) * .5) * amp; }
  return lowpass(x, 2200);
}
/** 翻纸 / 纸滑过：带通噪声，起伏两下。 */
export function paper(dur = .45, amp = .7) {
  const x = buf(dur), r = rng(5), n = x.length;
  for (let i = 0; i < n; i++) { const u = i / n; x[i] = r() * Math.sin(Math.PI * u) ** 1.5 * (.6 + .4 * Math.sin(TAU * 3 * u)) * amp; }
  return bandpass(x, 1800, 7000);
}
/** 拍子木：两块硬木相击，干脆的高频敲击（色场切断）。 */
export function clack(amp = .9) {
  const x = buf(.22), r = rng(9), n = x.length;
  for (let i = 0; i < n; i++) { const t = i / RATE; x[i] = (Math.sin(TAU * 1250 * t) * .6 + Math.sin(TAU * 2930 * t) * .3 + r() * .4 * Math.exp(-t * 300)) * Math.exp(-t * 38) * amp; }
  return highpass(x, 400);
}
/** 铃（座钟的磬）：结论、盖棺定论。 */
export function rin(f = 1320, dur = 2.2, amp = .45) {
  const x = buf(dur), n = x.length, parts = [[1, 1, 1], [2.71, .45, 1.8], [5.2, .2, 3]];
  for (let i = 0; i < n; i++) { const t = i / RATE; let v = 0; for (const [k, g, d] of parts) v += Math.sin(TAU * f * k * t + k) * g * Math.exp(-t * d * 2 / dur); x[i] = v * amp * .5 * env(i, n, .002, .25); }
  return x;
}
/** 重落：大字、色场持满一拍。 */
export function thud(amp = 1) {
  const x = buf(.6), n = x.length;
  for (let i = 0; i < n; i++) { const t = i / RATE; x[i] = Math.sin(TAU * (62 - 22 * t) * t) * Math.exp(-t * 7) * amp; }
  return lowpass(x, 500);
}
export function whoosh(dur = .5, amp = .6) {
  const x = buf(dur), r = rng(11), n = x.length;
  for (let i = 0; i < n; i++) { const u = i / n; x[i] = r() * Math.sin(Math.PI * u) ** 2 * amp; }
  return bandpass(x, 500, 3500);
}
/** 打字机 / 算盘：清单逐条出现时用。 */
export function tick(amp = .6) {
  const x = buf(.06), r = rng(13), n = x.length;
  for (let i = 0; i < n; i++) { const t = i / RATE; x[i] = (r() * .6 + Math.sin(TAU * 3400 * t) * .4) * Math.exp(-t * 140) * amp; }
  return highpass(x, 1200);
}
/** 贴纸 / 角标弹出。 */
export function pop(amp = .5) {
  const x = buf(.12), n = x.length;
  for (let i = 0; i < n; i++) { const t = i / RATE; x[i] = Math.sin(TAU * (500 + 2600 * t) * t) * Math.exp(-t * 45) * amp; }
  return x;
}
/** 底：暖色调低垫音（钢琴般的大三和弦，非常轻）。 */
export function room(dur, amp = 1) {
  const x = buf(dur), n = x.length, fs = [130.8, 164.8, 196, 261.6];
  for (let i = 0; i < n; i++) { const t = i / RATE; let v = 0; for (const f of fs) v += Math.sin(TAU * f * t) + .3 * Math.sin(TAU * f * 2.001 * t); x[i] = v / fs.length * (.8 + .2 * Math.sin(TAU * .15 * t)) * env(i, n, 1.2, 1.5) * amp * .3; }
  return lowpass(x, 1500);
}
/** 底：琴（拨弦小动机，四拍一循环）。 */
export function koto(dur, amp = 1) {
  const x = buf(dur), notes = [293.7, 329.6, 392, 440, 392, 329.6];
  for (let k = 0, t = .2; t < dur - .8; k++, t += .75) {
    const f = notes[k % notes.length], n = Math.round(1.2 * RATE), period = Math.max(2, Math.round(RATE / f)), r = rng(17 + k);
    const line = Float32Array.from({ length: period }, () => r()), s = new Float32Array(n);
    for (let i = 0; i < n; i++) { const j = i % period; s[i] = line[j]; line[j] = (line[j] + line[(j + 1) % period]) * .497; }
    addInto(x, s, t, amp * (k % 4 === 0 ? 1 : .7));
  }
  return lowpass(x, 3000);
}

export const NAMES = ['stamp', 'paper', 'clack', 'rin', 'thud', 'whoosh', 'tick', 'pop'];
export const BEDS = ['room', 'koto'];
const GAIN = { stamp: .8, paper: .35, clack: .5, rin: .35, thud: .7, whoosh: .35, tick: .35, pop: .35, room: .6, koto: .5 };
export function render(cue) {
  const len = Math.max(.1, (cue.until ?? cue.at + 1) - cue.at);
  switch (cue.name) {
    case 'stamp': return stamp(); case 'paper': return paper(cue.dur ?? .45); case 'clack': return clack();
    case 'rin': return rin(cue.f ?? 1320); case 'thud': return thud(); case 'whoosh': return whoosh(cue.dur ?? .5);
    case 'tick': return tick(); case 'pop': return pop(); case 'room': return room(len); case 'koto': return koto(len);
    default: throw new Error(`没有这个音效：${cue.name}。可用 ${[...NAMES, ...BEDS].join(' ')}`);
  }
}
export async function mixToWav(cues, duration, path, { bedGain = 1 } = {}) {
  const out = buf(duration);
  for (const c of cues) addInto(out, render(c), c.at, (c.gain ?? GAIN[c.name] ?? .5) * (BEDS.includes(c.name) ? bedGain : 1));
  let peak = 0;
  for (let i = 0; i < out.length; i++) { out[i] = Math.tanh(out[i] * 1.1); peak = Math.max(peak, Math.abs(out[i])); }
  const k = peak > .89 ? .89 / peak : 1;
  const d = Buffer.alloc(44 + out.length * 2);
  d.write('RIFF', 0); d.writeUInt32LE(36 + out.length * 2, 4); d.write('WAVE', 8); d.write('fmt ', 12); d.writeUInt32LE(16, 16);
  d.writeUInt16LE(1, 20); d.writeUInt16LE(1, 22); d.writeUInt32LE(RATE, 24); d.writeUInt32LE(RATE * 2, 28); d.writeUInt16LE(2, 32); d.writeUInt16LE(16, 34);
  d.write('data', 36); d.writeUInt32LE(out.length * 2, 40);
  for (let i = 0; i < out.length; i++) d.writeInt16LE(Math.round(Math.max(-1, Math.min(1, out[i] * k)) * 32767), 44 + i * 2);
  await writeFile(path, d);
  return { peak };
}
