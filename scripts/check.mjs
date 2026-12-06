// 自动验收：把 references 里的数字规则逐条量出来，出 report.md 和 contact-sheet.png。
//   node scripts/check.mjs --html film.html --out check/
// 退出码：有【错误】→ 1；只有【提醒】→ 0。错误必须改完再渲染。
import { mkdir, writeFile } from 'node:fs/promises';
import { join, resolve } from 'node:path';
import { parseArgs } from 'node:util';
import { openPlayer } from './lib/player.mjs';

const { values } = parseArgs({ options: { html: { type: 'string' }, out: { type: 'string', default: 'check' }, chrome: { type: 'string' }, playwright: { type: 'string' } } });
if (!values.html) { console.error('用法  node scripts/check.mjs --html film.html --out check/'); process.exit(2); }
const outDir = resolve(values.out);
await mkdir(outDir, { recursive: true });

const errors = [], warns = [];
const where = (t, b) => `${t.toFixed(2)}s 第${b + 1}拍`;
const seen = new Set();
const push = (list, t, b, msg) => { const key = `${b}|${msg}`; if (seen.has(key)) return; seen.add(key); list.push(`- ${b === null ? '全片' : where(t, b)}：${msg}`); };
const error = (t, b, msg) => push(errors, t, b, msg);
const warn = (t, b, msg) => push(warns, t, b, msg);

const player = await openPlayer(values.html, { chrome: values.chrome, playwright: values.playwright });
const { page, info } = player;
const { beats, cues, charset } = await page.evaluate(() => ({ beats: window.__beats, cues: window.__cues, charset: window.PRINT_CHARSET || '' }));
const W = info.size.width, H = info.size.height, U = Math.min(W, H) / 1080;

/* —— 一、节拍表（不看画面就能判的）—— */
const dur = info.duration;
beats.forEach((b, i) => {
  if (b.kind === 'pin' && b.dur < .8 - 1e-6) error(b.start, i, `钉死 pin 只有 ${b.dur.toFixed(2)}s，至少 0.8s（观众要读完关键词）`);
  if (b.kind === 'react' && (b.dur < .45 - 1e-6 || b.dur > 1 + 1e-6)) error(b.start, i, `短反应 react ${b.dur.toFixed(2)}s，必须 0.45–1.0s；更长就是 argue 或 pin`);
  if (b.kind === 'argue' && b.dur < 1) warn(b.start, i, `议论 argue 只有 ${b.dur.toFixed(2)}s，一般跟着一整句配音走（≥ 1s）`);
  if (b.kind === 'cut' && b.word && b.dur > 1.5) warn(b.start, i, '大字色场持满一拍最好 ≤ 1.5s');
  const prev = beats[i - 1];
  if (prev && prev.kind === 'cut' && b.kind === 'cut' && !prev.word && !b.word) warn(b.start, i, '两个无字色场切断连在一起，观众只会看到闪烁；中间放一拍内容');
});
const cutCount = beats.filter(b => b.kind === 'cut').length;
if (dur > 15 && !cutCount) warn(0, null, '全片没有色场切断（film.cut）。这是本风格最有辨识度的文法，建议每 6–12 秒一次');
if (cutCount > dur / 3) warn(0, null, `色场切断 ${cutCount} 次 / ${dur.toFixed(1)}s，太频繁会变成闪屏，平均间隔至少 3s`);
const mountTime = {};
beats.filter(b => b.kind !== 'cut').forEach(b => { mountTime[b.mount] = (mountTime[b.mount] || 0) + b.dur; });
const content = Object.values(mountTime).reduce((a, b) => a + b, 0);
for (const [m, t] of Object.entries(mountTime)) if (dur > 15 && t / content > .6) warn(0, null, `装裱 ${m} 占了内容时长的 ${Math.round(t / content * 100)}%，换装裱是换页的主要手段，至少用 3 种`);
if (dur > 15 && Object.keys(mountTime).length < 3) warn(0, null, `只用了 ${Object.keys(mountTime).length} 种装裱，30 秒以上的片至少用 3 种`);
let run = 1;
beats.forEach((b, i) => { if (i && b.kind !== 'cut' && beats[i - 1].kind !== 'cut' && b.mount === beats[i - 1].mount && b.ground === beats[i - 1].ground) { run++; if (run === 4) warn(b.start, i, '连续 4 拍装裱和底都没变，画面会显得停住'); } else run = 1; });
const last = [...beats].reverse().find(b => b.kind !== 'cut');
if (last && last.dur < 1) warn(last.start, last.index, `结尾画面只停 ${last.dur.toFixed(2)}s，建议在结论或印章上静持 1.0–1.5s`);
if (!cues.length) warn(0, null, '没有任何音效。至少让引擎自动配（film 默认 autoSfx），或用 film.sfx / film.bed 登记');
if (!cues.some(c => c.until)) warn(0, null, '没有底（film.bed）。纯音效的片子显得空，加一条 room 或 koto');

/* —— 二、逐帧量画面 —— */
const PAL = { paper: [[241, 230, 200], [232, 217, 176], [247, 241, 222]], ink: [[28, 22, 18], [63, 55, 47]], shu: [[180, 43, 43], [114, 36, 50]], ao: [[47, 94, 85], [211, 224, 214]], kin: [[198, 161, 91]], sakura: [[217, 139, 134]] };
const samples = [];
for (const b of beats) {
  const ts = b.kind === 'cut' ? [b.start + b.dur / 2] : [b.start + Math.min(.06, b.dur * .1), b.start + b.dur / 2, b.start + b.dur - 1 / 48];
  for (const t of ts) samples.push({ t, b });
}
const thumbs = [];
for (const { t, b } of samples) {
  await player.seek(t);
  const r = await page.evaluate(() => window.__inspect());
  const png = await page.screenshot({ type: 'png', scale: 'css' });
  const stats = await page.evaluate(async ({ b64, PAL }) => {
    const img = new Image(); img.src = 'data:image/png;base64,' + b64; await img.decode();
    const w = 320, h = Math.round(320 * img.height / img.width), cv = Object.assign(document.createElement('canvas'), { width: w, height: h });
    const cx = cv.getContext('2d'); cx.drawImage(img, 0, 0, w, h);
    const d = cx.getImageData(0, 0, w, h).data;
    const refs = [];
    const fams = Object.keys(PAL), cols = fams.flatMap(f => PAL[f].map(c => ({ f, c })));
    for (const a of cols) refs.push(a);
    for (const p of PAL.paper) for (const k of [.9, .94, .97]) refs.push({ f: 'paper', c: p.map(v => v * k) });   // 纸纤维压暗
    for (let i = 0; i < cols.length; i++) for (let j = i + 1; j < cols.length; j++) {
      const A = cols[i], B = cols[j], withPaper = A.f === 'paper' || B.f === 'paper';
      for (const k of withPaper ? [.1, .2, .3, .4, .5, .6, .7, .8, .9] : [.25, .5, .75]) {
        const c = A.c.map((v, n) => v * k + B.c[n] * (1 - k));
        // 与纸混合：浓度 < 15% 的半透明线条算纸；浅青（ao-pale）本来就浅，和纸的混色一律算纸
        let f = A.f === 'paper' ? (1 - k < .15 || B.c[0] > 200 ? 'paper' : B.f) : B.f === 'paper' ? (k < .15 || A.c[0] > 200 ? 'paper' : A.f) : (k >= .5 ? A.f : B.f);
        refs.push({ f, c });
      }
    }
    const count = Object.fromEntries(fams.map(f => [f, 0])); let off = 0;
    for (let p = 0; p < d.length; p += 4) {
      let best = 1e9, fam = '';
      for (const r of refs) { const e = (d[p] - r.c[0]) ** 2 + (d[p + 1] - r.c[1]) ** 2 + (d[p + 2] - r.c[2]) ** 2; if (e < best) { best = e; fam = r.f; } }
      if (best > 34 ** 2) off++; else count[fam]++;
    }
    const n = d.length / 4;
    return { share: Object.fromEntries(Object.entries(count).map(([k, v]) => [k, v / n])), off: off / n };
  }, { b64: png.toString('base64'), PAL });
  const i = b.index;
  /* 颜色 */
  const present = Object.entries(stats.share).filter(([f, v]) => v > .004 && f !== 'kin').map(([f]) => f);
  if (present.length > 4) error(t, i, `一帧里出现了 ${present.length} 个色族（${present.join('、')}），最多 4 个`);
  const second = r.accent === 'shu' ? 'ao' : 'shu';
  if (b.kind !== 'cut' && stats.share[second] >= .08) error(t, i, `本拍主强调是 ${r.accent}，第二强调 ${second} 却占了 ${(stats.share[second] * 100).toFixed(1)}%（必须 < 8%）。要么把这一拍的 accent 改成 ${second}，要么缩小它`);
  if (stats.share.sakura >= .04) error(t, i, `樱色占 ${(stats.share.sakura * 100).toFixed(1)}%，必须 < 4%`);
  if (stats.off > .006) error(t, i, `有 ${(stats.off * 100).toFixed(1)}% 的像素不在色板里。颜色只能用 Print.C.*`);
  if (r.kin > .009) error(t, i, `洒金覆盖 ${(r.kin * 100).toFixed(2)}%，上限 0.9%`);
  /* 文字 */
  const safe = 56 * U;
  const visible = r.texts.filter(x => x.box[2] > 0 && x.box[3] > 0);
  for (const x of visible) {
    if (!/Print Serif/.test(x.family || '')) error(t, i, `文字「${x.text}」没用打包字体`);
    const miss = [...x.text].filter(ch => ch.charCodeAt(0) > 127 && !charset.includes(ch));
    if (miss.length) error(t, i, `「${miss.join('')}」不在打包字体里，会掉成系统字体。换字，或加进 fonts/extra-chars.txt 后重跑 make-fonts.py`);
    const [x0, y0, w0, h0] = x.box;
    if (b.kind !== 'cut' && (x0 < safe - 2 || y0 < safe - 2 || x0 + w0 > W - safe + 2 || y0 + h0 > H - safe + 2)) error(t, i, `文字「${x.text.slice(0, 12)}」出了安全区（四边 ${Math.round(safe)}px）`);
    if (x.size * (W / W) < 18 * U - .5 && !x.mount) warn(t, i, `「${x.text.slice(0, 8)}」字号 ${x.size}px，手机上看不清（≥ ${Math.round(18 * U)}px）`);
    if (x.role === 'title' && [...x.text].length > 12) warn(t, i, `标题「${x.text}」超过 12 个字，拆成两拍或改短`);
  }
  const shrink = ([x, y, w, h], k = .14) => [x + w * k, y + h * k, w * (1 - 2 * k), h * (1 - 2 * k)];
  const inter = (a, c) => Math.max(0, Math.min(a[0] + a[2], c[0] + c[2]) - Math.max(a[0], c[0])) * Math.max(0, Math.min(a[1] + a[3], c[1] + c[3]) - Math.max(a[1], c[1]));
  const solid = visible.filter(x => !x.seal);
  for (let a = 0; a < solid.length; a++) for (let c = a + 1; c < solid.length; c++) {
    const A = shrink(solid[a].box), C = shrink(solid[c].box), o = inter(A, C);
    if (o > .12 * Math.min(A[2] * A[3], C[2] * C[3])) error(t, i, `文字「${solid[a].text.slice(0, 8)}」和「${solid[c].text.slice(0, 8)}」互相压住`);
  }
  for (const s of visible.filter(x => x.seal)) for (const x of solid) if (inter(shrink(s.box, 0), shrink(x.box)) > 0) error(t, i, `印章压在文字「${x.text.slice(0, 8)}」上`);
  const fat = ([x, y, w, h]) => [x - Math.max(0, 4 - w) / 2, y - Math.max(0, 4 - h) / 2, Math.max(w, 4), Math.max(h, 4)];
  for (const x of visible) for (const rl of r.rules.map(fat)) if (!x.mount && inter(shrink(x.box, .18), rl) > 0) { error(t, i, `文字「${x.text.slice(0, 8)}」压到了栏线 / 边框线上`); break; }
  for (const p of r.people) for (const x of solid) if (!x.mount && inter(shrink(x.box), shrink(p.box, .12)) > .3 * shrink(x.box)[2] * shrink(x.box)[3]) warn(t, i, `文字「${x.text.slice(0, 8)}」压在人物 ${p.id} 身上，挪开或给人物留出位置`);
  if (r.people.length > 2) warn(t, i, `同一帧 ${r.people.length} 个人物，最多 2 个`);
  const words = solid.filter(x => !x.folio && !x.mount && !x.badge).map(x => x.text).join('').replace(/[\s\x00-\x7f【】・，。、：；！？]/g, '');
  if (words.length > 48) warn(t, i, `这一帧有 ${words.length} 个字。印刷页是给眼睛一瞥的，超过 48 字就该拆拍`);
  if (b.kind !== 'cut' && t > b.start + b.dur - .05) thumbs.push({ png, label: `${String(i + 1).padStart(2, '0')} ${b.kind} · ${b.mount} · ${b.ground} · ${b.dur.toFixed(2)}s` });
  if (b.kind === 'cut') thumbs.push({ png, label: `${String(i + 1).padStart(2, '0')} cut · ${b.ground.replace('field:', '')} · ${Math.round(b.dur * 24)}f${b.word ? ' · ' + b.word : ''}` });
}

/* —— 三、联系表 —— */
const cols = 4, tw = 440, th = Math.round(tw * H / W);
await page.setViewportSize({ width: cols * (tw + 16) + 16, height: 800 });
await page.setContent(`<body style="margin:0;background:#2a241f;font:14px sans-serif;color:#F1E6C8"><div style="display:grid;grid-template-columns:repeat(${cols},${tw}px);gap:16px;padding:16px">${thumbs.map(x => `<figure style="margin:0"><img src="data:image/png;base64,${x.png.toString('base64')}" style="width:${tw}px;height:${th}px;display:block"><figcaption style="padding:4px 0">${x.label}</figcaption></figure>`).join('')}</div></body>`);
await page.waitForFunction(() => [...document.images].every(i => i.complete));
await writeFile(join(outDir, 'contact-sheet.png'), await page.screenshot({ fullPage: true }));
await player.close();

const uniq = a => [...new Set(a)];
const E = uniq(errors), Wn = uniq(warns);
const md = `# 验收报告\n\n${W}×${H} · ${dur.toFixed(2)}s · ${beats.length} 拍 · 音效 ${cues.length} 条\n\n## 错误（${E.length}）\n\n${E.join('\n') || '无'}\n\n## 提醒（${Wn.length}）\n\n${Wn.join('\n') || '无'}\n\n联系表：contact-sheet.png（每拍最后一帧）。逐张看：字有没有被压住、人物是不是被裁掉、每一页是不是一张成立的印刷品。\n`;
await writeFile(join(outDir, 'report.md'), md);
console.log(md);
process.exit(E.length ? 1 : 0);
