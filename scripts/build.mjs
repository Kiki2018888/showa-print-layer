// 把 film.js、引擎、人物和打包字体合成一个可双击播放的离线 HTML。
//   node scripts/build.mjs --story film.js --out film.html [--overwrite]
import { readFile, writeFile, mkdir } from 'node:fs/promises';
import { dirname, join, resolve } from 'node:path';
import { fileURLToPath } from 'node:url';
import { parseArgs } from 'node:util';
import { Script } from 'node:vm';

const { values } = parseArgs({ options: { story: { type: 'string' }, out: { type: 'string' }, overwrite: { type: 'boolean' } } });
if (!values.story || !values.out) {
  console.error('用法  node scripts/build.mjs --story film.js --out film.html [--overwrite]');
  process.exit(2);
}
const root = new URL('../', import.meta.url);
const read = p => readFile(new URL(p, root), 'utf8');
const story = await readFile(values.story, 'utf8');
try { new Script(story, { filename: values.story }); } catch (e) { console.error('film.js 语法错误：' + e.message); process.exit(1); }
if (/font-family\s*=|font-family:|fontFamily/i.test(story)) console.warn('⚠ film.js 里自己写了 font-family。所有文字必须用 Print.text / vtext 等组件排，字体由引擎统一指定。');
if (/#[0-9a-f]{6}\b/i.test(story.replace(/\/\/.*$/gm, ''))) console.warn('⚠ film.js 里写了十六进制颜色。颜色一律用 Print.C.xxx，色板外的颜色 check.mjs 会报错。');
const charset = await read('fonts/charset.txt');
const missing = [...new Set((story.match(/[　-鿿＀-￯]/g) || []).filter(c => !charset.includes(c)))];
if (missing.length) console.warn(`⚠ 打包字体里没有这些字：${missing.join('')}。改用常用字，或把它们加进 fonts/extra-chars.txt 后运行 scripts/make-fonts.py。`);
const kitSrc = await read('assets/print-kit.js');
const peopleSrc = await read('assets/people.js').catch(() => '');
const used = [...new Set((kitSrc + peopleSrc + story).match(/[^\x00-\x7f]/gu) || [])].join('');
let faces = null;
try {
  const { execFileSync } = await import('node:child_process');
  const { writeFileSync, mkdtempSync } = await import('node:fs');
  const { tmpdir } = await import('node:os');
  const tmp = join(mkdtempSync(join(tmpdir(), 'print-')), 'chars.txt');
  writeFileSync(tmp, used);
  const py = process.platform === 'win32' ? 'python' : 'python3';
  faces = JSON.parse(execFileSync(py, [fileURLToPath(new URL('scripts/subset-fonts.py', root)), tmp], { maxBuffer: 1 << 28, stdio: ['ignore', 'pipe', 'pipe'] }));
} catch (e) {
  console.warn('⚠ 没能按本片裁字体（需要 python3 和 fonttools：pip install fonttools），改为嵌入整套字体，文件会有约 16 MB。');
}
const fonts = (await Promise.all([400, 600, 900].map(async w => {
  const data = faces?.[w] ?? (await readFile(new URL(`fonts/print-serif-${w}.woff`, root))).toString('base64');
  return `@font-face { font-family: 'Print Serif'; font-weight: ${w}; font-display: block; src: url(data:font/woff;base64,${data}) format('woff'); }`;
}))).join('\n');
const safe = src => src.replace(/<\/script/gi, '<\\/script');
const final = (await read('assets/player.html'))
  .replace('@@FONTS@@', () => fonts)
  .replace('@@CHARSET@@', () => JSON.stringify(faces ? used + '　【】・，。、：；！？「」『』〇' : charset))
  .replace('@@KIT@@', () => safe(kitSrc))
  .replace('@@PEOPLE@@', () => safe(peopleSrc))
  .replace('@@STORY@@', () => safe(story));
const out = resolve(values.out);
await mkdir(dirname(out), { recursive: true });
await writeFile(out, final, { flag: values.overwrite ? 'w' : 'wx' });
console.log(out);
