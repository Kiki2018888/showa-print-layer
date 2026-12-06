'use strict';
/* =====================================================================
   昭和图形 · 印刷层引擎
   一部片 = 一串「拍」（beat）。每拍声明装裱 mount、底 ground、主强调 accent，
   引擎自动画：纸地 → 纹样 / 色场 → 你的内容 → 装裱框 → 刊记。你只写内容。
   画面是时间的纯函数：任何时刻 __seek(t) 都得到同一帧。
   ===================================================================== */
const Print = (() => {
  const C = {
    paper: '#F1E6C8', paper2: '#E8D9B0', paperWhite: '#F7F1DE', ink: '#1C1612', ink2: '#3F372F',
    shu: '#B42B2B', shuDark: '#722432', ao: '#2F5E55', aoPale: '#D3E0D6', kin: '#C6A15B', sakura: '#D98B86',
  };
  const FONT = "'Print Serif'";
  const FPS = 24;
  const MOUNTS = ['karakusa-mount', 'double-rule', 'column-page', 'open-field'];
  const BEATS = ['argue', 'pin', 'react', 'cut'];
  const ACCENTS = ['shu', 'ao'];
  const SFX = ['stamp', 'paper', 'clack', 'rin', 'thud', 'whoosh', 'tick', 'pop'];
  const BEDS_A = ['room', 'koto'];

  /* —— 排印阶梯（references/typography.md）：role 决定字号、字重、字距 —— */
  const ROLES = {
    title: { size: 168, weight: 900, track: -0.07 },
    vtitle: { size: 200, weight: 900, track: 0.04 },
    card: { size: 120, weight: 900, track: -0.05 },
    glyph: { size: 300, weight: 900, track: 0 },
    prefix: { size: 40, weight: 600, track: 0.08 },
    column: { size: 60, weight: 900, track: 0.12 },
    body: { size: 42, weight: 400, track: 0.04 },
    list: { size: 42, weight: 600, track: 0.02 },
    caption: { size: 32, weight: 600, track: 0.5 },
    badge: { size: 18, weight: 600, track: 0.22 },
    folio: { size: 22, weight: 400, track: 0.18 },
  };

  const esc = s => String(s).replace(/[&<>"']/g, c => ({ '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;', "'": '&#39;' })[c]);
  const clamp = (x, a = 0, b = 1) => Math.min(b, Math.max(a, x));
  const ramp = (t, a, b) => clamp((t - a) / (b - a));
  const ease = u => u * u * (3 - 2 * u);
  const outE = u => 1 - (1 - u) ** 3;
  const hash = (i, salt = 0) => { const x = Math.sin(i * 127.1 + salt * 311.7 + 2017 * 0.13) * 43758.5453; return x - Math.floor(x); };
  /** 8–12 帧到位的进度（栏线、题签、清单条目都用它）。start 为拍内秒。 */
  const arrive = (t, start, frames = 10) => outE(ramp(t, start, start + frames / FPS));

  /* —— 文字 —— */
  /** 横排文字。role 取排印阶梯；可用 size / weight / track / fill 覆盖。anchor: start / middle / end。 */
  function text(str, { x = 0, y = 0, role = 'body', size, weight, track, fill = C.ink, anchor = 'start', opacity = 1, id } = {}) {
    const r = ROLES[role] || ROLES.body;
    const s = size ?? r.size, w = weight ?? r.weight, tr = track ?? r.track;
    const fix = anchor === 'middle' ? tr * s / 2 : anchor === 'end' ? tr * s : 0;   // 抵消末字后多出的字距
    return `<text data-role="${role}" ${id ? `data-id="${esc(id)}"` : ''} x="${(x + fix).toFixed(1)}" y="${y.toFixed(1)}" font-family="${FONT}" font-size="${s}" font-weight="${w}" letter-spacing="${tr}em" text-anchor="${anchor}" fill="${fill}" opacity="${opacity}">${esc(str)}</text>`;
  }
  const HANG = '，。、；：！？';
  /** 竖排：从 (x, y) 向下逐字，x 是字的中轴。标点悬挂在右上。 */
  function vtext(str, { x = 0, y = 0, role = 'vtitle', size, weight, track, fill = C.ink, opacity = 1 } = {}) {
    const r = ROLES[role] || ROLES.vtitle;
    const s = size ?? r.size, w = weight ?? r.weight, tr = track ?? r.track;
    return `<g data-role="${role}" data-vertical="1">` + Array.from(str).map((ch, i) => {
      const hang = HANG.includes(ch);
      const cy = y + s * (i + 0.88) + s * tr * i;
      return `<text x="${(x + (hang ? s * .32 : 0)).toFixed(1)}" y="${(cy - (hang ? s * .5 : 0)).toFixed(1)}" font-family="${FONT}" font-size="${s}" font-weight="${w}" text-anchor="middle" fill="${fill}" opacity="${opacity}">${esc(ch)}</text>`;
    }).join('') + '</g>';
  }
  /** 刊头括号前缀：【述・】【辨・】【注・】【反・】【问・】【结・】 */
  const PREFIX = ['述', '辨', '注', '反', '问', '结'];
  function prefix(word, opts = {}) {
    if (!PREFIX.includes(word)) throw new Error(`前缀只能用 ${PREFIX.join(' ')}，收到「${word}」`);
    return text(`【${word}・】`, { role: 'prefix', ...opts });
  }
  /** 印章：双圈、1–2 字、不透明。全片角度统一（film 的 sealAngle）。 */
  function seal(word, { x, y, d = 112, color = C.shu, angle } = {}) {
    if (Array.from(word).length > 2) throw new Error('印章最多 2 个字');
    const a = angle ?? (FILM?.sealAngle ?? -16);
    const r = d / 2, fs = d * (Array.from(word).length > 1 ? .34 : .48);
    return `<g data-role="seal" transform="translate(${x},${y}) rotate(${a})">
      <circle r="${r - 1.5}" fill="none" stroke="${color}" stroke-width="3"/>
      <circle r="${r - 9.5}" fill="none" stroke="${color}" stroke-width="1.25"/>
      <text y="${fs * .36}" font-family="${FONT}" font-size="${fs}" font-weight="900" text-anchor="middle" fill="${color}" letter-spacing="-0.08em">${esc(word)}</text></g>`;
  }
  /** 角标：小色块里排浅纸色小字。 */
  function badge(word, { x, y, color = C.shu } = {}) {
    const w = Array.from(word).length * 18 * 1.22 + 20;
    return `<g data-role="badge"><rect x="${x}" y="${y}" width="${w}" height="30" fill="${color}"/>${text(word, { x: x + 10 + 18 * .11, y: y + 21, role: 'badge', fill: C.paperWhite })}</g>`;
  }
  /** 一对竖栏线，夹住竖排栏目标题。gap 默认按 vtitle 200px 字宽留够（字宽 × 1.3）；改了字号就改 gap。 */
  function rules({ x, y1, y2, gap = 260, color = C.shu, width = 2.5, t = 99, start = 0 }) {
    const k = arrive(t, start);
    const y = y1 + (y2 - y1) * k;
    return `<g data-role="rule"><line data-rule="1" x1="${x - gap / 2}" y1="${y1}" x2="${x - gap / 2}" y2="${y}" stroke="${color}" stroke-width="${width}"/><line data-rule="1" x1="${x + gap / 2}" y1="${y1}" x2="${x + gap / 2}" y2="${y}" stroke="${color}" stroke-width="${width}"/></g>`;
  }
  /** 清单：3–6 条，逐条 0.2–0.35 s 出现，出现后不再动。 */
  function list(items, { x, y, t = 99, start = 0, stagger = .28, dot = C.shu, gap = 54, role = 'list' } = {}) {
    if (items.length < 2 || items.length > 6) throw new Error('清单 2–6 条');
    return `<g data-role="list">` + items.map((it, i) => {
      const k = arrive(t, start + i * stagger, 8);
      if (k <= 0) return '';
      return `<g opacity="${k}"><circle cx="${x + 4}" cy="${y + i * gap - 11}" r="4" fill="${dot}"/>${text(it, { x: x + 24, y: y + i * gap, role })}</g>`;
    }).join('') + '</g>';
  }
  /** 题签：给压在纹样上的字垫一块纸色直角底。 */
  function label(word, { x, y, role = 'body', fill = C.ink, ground = C.paperWhite, pad = 14, anchor = 'start' } = {}) {
    const r = ROLES[role]; const n = Array.from(word).length;
    const w = n * r.size * (1 + r.track) + pad * 2, h = r.size * 1.35;
    const left = anchor === 'middle' ? x - w / 2 : anchor === 'end' ? x - w : x - pad;
    return `<g data-role="label"><rect x="${left}" y="${y - r.size * 1.02}" width="${w}" height="${h}" fill="${ground}"/>${text(word, { x: anchor === 'start' ? x : anchor === 'middle' ? x : x - pad, y, role, fill, anchor })}</g>`;
  }

  /* —— 图解 —— */
  function arrow(x1, y1, x2, y2, { color = C.shu, width = 4.5, head = 22 } = {}) {
    const a = Math.atan2(y2 - y1, x2 - x1);
    const hx = x2 - Math.cos(a) * head, hy = y2 - Math.sin(a) * head;
    return `<g data-role="arrow"><line x1="${x1}" y1="${y1}" x2="${hx}" y2="${hy}" stroke="${color}" stroke-width="${width}"/><polygon points="${x2},${y2} ${hx + Math.sin(a) * head * .5},${hy - Math.cos(a) * head * .5} ${hx - Math.sin(a) * head * .5},${hy + Math.cos(a) * head * .5}" fill="${color}"/></g>`;
  }
  /** 天平：两端各一块题签，tilt 为倾角（度，正 = 右端下沉）。 */
  function balance({ x, y, w = 620, left = '', right = '', tilt = 0, accent = C.shu, t = 99, start = 0 }) {
    const k = arrive(t, start, 12);
    const a = tilt * k * Math.PI / 180;
    const ex = Math.cos(a) * w / 2, ey = Math.sin(a) * w / 2;
    const pan = (px, py, word, col) => `<line x1="${px}" y1="${py}" x2="${px}" y2="${py + 70}" stroke="${C.ink}" stroke-width="2"/>
      <rect x="${px - 124}" y="${py + 70}" width="248" height="104" fill="${C.paperWhite}" stroke="${col}" stroke-width="3"/>
      ${text(word, { x: px, y: py + 138, role: 'list', size: 52, weight: 900, anchor: 'middle', fill: col })}`;
    return `<g data-role="diagram">
      <polygon points="${x},${y + 6} ${x - 34},${y + 230} ${x + 34},${y + 230}" fill="${C.ink}"/>
      <rect x="${x - 120}" y="${y + 230}" width="240" height="14" fill="${C.ink}"/>
      <line x1="${x - ex}" y1="${y - ey}" x2="${x + ex}" y2="${y + ey}" stroke="${C.ink}" stroke-width="6"/>
      <circle cx="${x}" cy="${y}" r="10" fill="${C.ink}"/>
      ${pan(x - ex, y - ey, left, accent)}${pan(x + ex, y + ey, right, C.ink)}</g>`;
  }
  /** 三步 / 多步流程：方块大字 + 疏排小注 + 朱红箭号，逐块到位。 */
  function steps(words, { x, y, size = 240, gap = 110, subs = [], t = 99, start = 0, stagger = .3, accent = C.shu }) {
    return `<g data-role="diagram">` + words.map((wd, i) => {
      const bx = x + i * (size + gap), k = arrive(t, start + i * stagger, 8);
      if (k <= 0) return '';
      return `<g opacity="${k}"><rect x="${bx}" y="${y}" width="${size}" height="${size}" fill="${C.paperWhite}" stroke="${C.ink}" stroke-width="2"/>
        ${text(wd, { x: bx + size / 2, y: y + size * .58, role: 'card', size: size * .46, anchor: 'middle' })}
        ${subs[i] ? text(subs[i], { x: bx + size / 2, y: y + size * .85, role: 'caption', size: 22, track: .3, anchor: 'middle', fill: C.ink2 }) : ''}
        ${i < words.length - 1 ? arrow(bx + size + 16, y + size / 2, bx + size + gap - 16, y + size / 2, { color: accent }) : ''}</g>`;
    }).join('') + '</g>';
  }
  /** 对照两栏：左右各一个竖排栏目标题 + 条目，中间朱红竖线。 */
  function compare({ x, y, w = 1200, h = 560, left, right, t = 99, start = 0, accent = C.shu }) {
    const col = (cx, side, k) => `<g opacity="${k}">${text(side.title, { x: cx, y: y + 96, role: 'column', anchor: 'middle', fill: side.color || C.ink })}
      ${side.items.map((it, i) => text(it, { x: cx, y: y + 190 + i * 78, role: 'body', anchor: 'middle' })).join('')}</g>`;
    return `<g data-role="diagram"><rect x="${x}" y="${y}" width="${w}" height="${h}" fill="${C.paperWhite}" stroke="${C.ink}" stroke-width="2"/>
      <line x1="${x + w / 2}" y1="${y + 30}" x2="${x + w / 2}" y2="${y + 30 + (h - 60) * arrive(t, start, 10)}" stroke="${accent}" stroke-width="2.5"/>
      ${col(x + w / 4, left, arrive(t, start + .2, 8))}${col(x + w * 3 / 4, right, arrive(t, start + .45, 8))}</g>`;
  }
  /** 板书：深墨板 + 左缘细线，≤ 7 行。 */
  function board(lines, { x, y, w = 900, t = 99, start = 0, stagger = .25 }) {
    if (lines.length > 7) throw new Error('板书最多 7 行');
    const h = 90 + lines.length * 58;
    return `<g data-role="diagram"><rect x="${x}" y="${y}" width="${w}" height="${h}" fill="${C.ink}"/>
      <line x1="${x + 56}" y1="${y + 40}" x2="${x + 56}" y2="${y + h - 40}" stroke="${C.paper2}" stroke-width="2"/>` +
      lines.map((ln, i) => { const k = arrive(t, start + i * stagger, 8); return k > 0 ? text(ln, { x: x + 84, y: y + 84 + i * 58, role: 'body', fill: C.paperWhite, opacity: k }) : ''; }).join('') + '</g>';
  }

  /** 柱状对比：categories 横轴（ASCII 或短词），series 每组 { name, values, color }，柱子逐组 8 帧长出。 */
  function bars({ x, y, w = 760, h = 420, categories, series, max, t = 99, start = 0, stagger = .18 }) {
    const top = max ?? Math.max(...series.flatMap(s => s.values)) * 1.1;
    const gw = w / categories.length, bw = Math.min(76, gw * .7 / series.length);
    let out = `<g data-role="diagram"><line x1="${x}" y1="${y + h}" x2="${x + w}" y2="${y + h}" stroke="${C.ink}" stroke-width="3"/>`;
    categories.forEach((c, i) => {
      const gx = x + gw * i + gw / 2;
      out += text(c, { x: gx, y: y + h + 52, role: 'caption', size: 34, track: .1, anchor: 'middle', fill: C.ink2 });
      series.forEach((s, j) => {
        const k = arrive(t, start + (i * series.length + j) * stagger, 8), bh = h * s.values[i] / top * k;
        const bx = gx - bw * series.length / 2 + j * bw;
        out += `<rect x="${bx.toFixed(1)}" y="${(y + h - bh).toFixed(1)}" width="${(bw - 6).toFixed(1)}" height="${bh.toFixed(1)}" fill="${s.color || C.ink}"/>`;
      });
    });
    series.forEach((s, j) => { out += `<rect x="${x + j * 300}" y="${y - 66}" width="30" height="30" fill="${s.color || C.ink}"/>` + text(s.name, { x: x + j * 300 + 44, y: y - 39, role: 'list', size: 36 }); });
    return out + '</g>';
  }
  /** 方框台词：墨线直角框 + 一个三角尾巴指向说话的人。tail: left / right / down。一句 ≤ 14 字。 */
  function bubble(words, { x, y, tail = 'down', size = 52, t = 99, start = 0, anchor = 'start' }) {
    const k = arrive(t, start, 6); if (k <= 0) return '';
    if (Array.from(words).length > 14) throw new Error('台词框一句最多 14 字，长话拆成两拍');
    const w = Array.from(words).length * size * 1.04 + 56, h = size * 1.9;
    const left = anchor === 'middle' ? x - w / 2 : anchor === 'end' ? x - w : x;
    const tl = tail === 'left' ? `M${left},${y + h * .55} L${left - 34},${y + h * .8} L${left},${y + h * .8}` : tail === 'right' ? `M${left + w},${y + h * .55} L${left + w + 34},${y + h * .8} L${left + w},${y + h * .8}` : `M${left + w * .6},${y + h} L${left + w * .7},${y + h + 34} L${left + w * .76},${y + h}`;
    const seam = tail === 'down' ? `<rect x="${left + w * .6 + 3}" y="${y + h - 4}" width="${w * .16 - 6}" height="8" fill="${C.paperWhite}"/>` : tail === 'left' ? `<rect x="${left - 4}" y="${y + h * .55 + 3}" width="8" height="${h * .25 - 6}" fill="${C.paperWhite}"/>` : `<rect x="${left + w - 4}" y="${y + h * .55 + 3}" width="8" height="${h * .25 - 6}" fill="${C.paperWhite}"/>`;
    return `<g data-role="bubble" opacity="${k}"><path d="${tl}" fill="${C.paperWhite}" stroke="${C.ink}" stroke-width="3" stroke-linejoin="round"/><rect x="${left}" y="${y}" width="${w}" height="${h}" fill="${C.paperWhite}" stroke="${C.ink}" stroke-width="3"/>${seam}${text(words, { x: left + 28, y: y + h * .64, role: 'list', size, weight: 600, track: .04 })}</g>`;
  }

  /* —— 纸地、纹样（按 references/palette.md 的几何规则重绘）—— */
  const cache = new Map();
  const memo = (key, fn) => { if (!cache.has(key)) cache.set(key, fn()); return cache.get(key); };
  function paperDefs() {
    return `<filter id="fiber" x="0" y="0" width="100%" height="100%" color-interpolation-filters="sRGB">
      <feTurbulence type="fractalNoise" baseFrequency="0.85 0.3" numOctaves="2" seed="2017" result="n"/>
      <feColorMatrix in="n" type="matrix" values="0 0 0 0 0.62  0 0 0 0 0.52  0 0 0 0 0.36  0 0 0 0.16 0" result="tint"/>
      <feComposite in="tint" in2="SourceGraphic" operator="in" result="clip"/>
      <feBlend in="SourceGraphic" in2="clip" mode="multiply"/></filter>`;
  }
  /** 洒金：不规则五边形金箔碎片，种子锁定。coverage 默认 0.45%（上限 0.9%）。 */
  let KIN_COVER = 0;
  function kin(w, h, coverage = .0045) {
    const k = memo(`kin${w}x${h}${coverage}`, () => {
      let s = '', area = 0;
      for (let i = 0; area < coverage * w * h; i++) {
        const cx = hash(i, 1) * w, cy = hash(i, 2) * h, r = .8 + hash(i, 3) ** 2 * 2.6, rot = hash(i, 5) * 6.283;
        const pts = [0, 1, 2, 3, 4].map(j => { const a = rot + j * 1.2566, rr = r * (.7 + hash(i * 5 + j, 6) * .5); return `${(cx + Math.cos(a) * rr).toFixed(1)},${(cy + Math.sin(a) * rr).toFixed(1)}`; }).join(' ');
        s += `<polygon points="${pts}" opacity="${(.4 + hash(i, 4) * .25).toFixed(2)}"/>`;
        area += 2.2 * r * r;
      }
      return { svg: `<g data-role="kin" fill="${C.kin}">${s}</g>`, cover: area / (w * h) };
    });
    KIN_COVER = k.cover;
    return k.svg;
  }
  /** 青海波：同心扇形鳞片，错行，后一行压住前一行。 */
  function seigaiha(w, h, { P = 64, color = C.shu, opacity = .42 } = {}) {
    return memo(`sei${w}x${h}${P}${color}${opacity}`, () => {
      let s = '';
      for (let row = -1; row * P * .25 < h + P; row++) {
        const cy = row * P * .25, off = row % 2 ? P / 2 : 0;
        for (let cx = -P + off; cx < w + P; cx += P) {
          s += `<circle cx="${cx}" cy="${cy}" r="${P / 2}" fill="${FILM_GROUND || C.paper}"/>`;
          for (const f of [.5, .36, .22]) s += `<circle cx="${cx}" cy="${cy}" r="${(P * f).toFixed(1)}" fill="none" stroke="${color}" stroke-width="1.75" stroke-opacity="${opacity}"/>`;
        }
      }
      return `<g data-role="pattern">${s}</g>`;
    });
  }
  /** 麻叶：等边三角网格 + 每个三角形重心连到三个顶点。 */
  function asanoha(w, h, { size = 84, color = C.ink, opacity = .26 } = {}) {
    return memo(`asa${w}x${h}${size}${color}${opacity}`, () => {
      const H = size * Math.sqrt(3) / 2; let d = '';
      for (let r = -1; r * H < h + H; r++) {
        for (let c = -2; c * size / 2 < w + size; c++) {
          const up = (r + c) % 2 === 0, x0 = c * size / 2, y0 = r * H;
          const pts = up ? [[x0, y0 + H], [x0 + size / 2, y0], [x0 + size, y0 + H]] : [[x0, y0], [x0 + size, y0], [x0 + size / 2, y0 + H]];
          const gx = (pts[0][0] + pts[1][0] + pts[2][0]) / 3, gy = (pts[0][1] + pts[1][1] + pts[2][1]) / 3;
          d += `M${pts[0]}L${pts[1]}L${pts[2]}Z`;
          for (const p of pts) d += `M${gx.toFixed(1)},${gy.toFixed(1)}L${p}`;
        }
      }
      return `<path data-role="pattern" d="${d}" fill="none" stroke="${color}" stroke-width="1.5" stroke-opacity="${opacity}"/>`;
    });
  }
  function ichimatsu(w, h, { size = 34, color = C.shuDark, opacity = .1 } = {}) {
    return memo(`ichi${w}x${h}${size}`, () => { let d = ''; for (let y = 0; y < h; y += size) for (let x = ((y / size) % 2) * size; x < w; x += size * 2) d += `M${x},${y}h${size}v${size}h-${size}Z`; return `<path data-role="pattern" d="${d}" fill="${color}" fill-opacity="${opacity}"/>`; });
  }
  function uroko(w, h, { size = 40, color = C.shu, opacity = .14 } = {}) {
    return memo(`uro${w}x${h}${size}`, () => { const H = size * Math.sqrt(3) / 2; let d = ''; for (let r = 0; r * H < h + H; r++) for (let x = (r % 2) * size / 2 - size; x < w + size; x += size) d += `M${x},${(r + 1) * H}L${x + size / 2},${r * H}L${x + size},${(r + 1) * H}Z`; return `<path data-role="pattern" d="${d}" fill="${color}" fill-opacity="${opacity}"/>`; });
  }
  function komon(w, h, { gap = 14, r = 1.8, color = C.ink, opacity = .4 } = {}) {
    return memo(`kom${w}x${h}`, () => { let s = ''; for (let y = 0; y < h + gap; y += gap) for (let x = -gap + ((y / gap) % 2 ? gap / 2 : 0); x < w + gap; x += gap) s += `<circle cx="${x.toFixed(1)}" cy="${y}" r="${r}"/>`; return `<g data-role="pattern" fill="${color}" opacity="${opacity}">${s}</g>`; });
  }
  function igeta(w, h, { size = 42, gap = 10, color = C.ink, opacity = .22 } = {}) {
    return memo(`ige${w}x${h}`, () => { let d = ''; const s = size, q = s / 3; for (let y = 0; y < h; y += s + gap) for (let x = 0; x < w; x += s + gap) d += `M${x + q},${y}v${s}M${x + 2 * q},${y}v${s}M${x},${y + q}h${s}M${x},${y + 2 * q}h${s}`; return `<path data-role="pattern" d="${d}" stroke="${color}" stroke-width="2" stroke-opacity="${opacity}" fill="none"/>`; });
  }
  const PATTERNS = { seigaiha, asanoha, ichimatsu, uroko, komon, igeta };

  /** 唐草：沿边框中线走的连续正弦主藤；波峰外侧长一枚实心叶，波谷外侧卷一枚卷须；四角是四瓣花。 */
  function karakusaBand(w, h, band, color) {
    return memo(`kara${w}x${h}${band}`, () => {
      const mid = band / 2, amp = band * .16, f = v => v.toFixed(1);
      let vine = '', leaves = '', curls = '', corners = '';
      const edge = (len, map) => {
        const inset = band * .9, run = len - 2 * inset;
        const n = Math.max(2, Math.round(run / (band * 2.1))), p = run / n;
        const P = (s, o) => map(inset + s, o).map(f).join(',');
        vine += `M${P(0, 0)}`;
        for (let i = 0; i < n; i++) {
          const s = i * p;
          vine += `C${P(s + p * .18, amp * 1.3)} ${P(s + p * .32, amp * 1.3)} ${P(s + p * .5, 0)}S${P(s + p * .82, -amp * 1.3)} ${P(s + p, 0)}`;
          const c = s + p * .25, L = band * .36;      // 叶：从波峰往前上方伸出，尖头
          leaves += `M${P(c, amp)}Q${P(c + L * .15, amp + L * .75)} ${P(c + L * .7, amp + L * .82)}Q${P(c + L * .55, amp + L * .2)} ${P(c, amp)}Z`;
          const d = s + p * .75, r = band * .13;      // 卷须：从波谷往下卷一圈半
          curls += `M${P(d, -amp)}C${P(d + r * .4, -amp - r * 2)} ${P(d + r * 2.4, -amp - r * 2)} ${P(d + r * 2.2, -amp - r * .9)}C${P(d + r * 2.1, -amp - r * .2)} ${P(d + r * 1.2, -amp - r * .3)} ${P(d + r * 1.3, -amp - r * .9)}`;
        }
      };
      edge(w, (s, o) => [s, mid - o]);
      edge(h, (s, o) => [w - mid + o, s]);
      edge(w, (s, o) => [w - s, h - mid + o]);
      edge(h, (s, o) => [mid - o, h - s]);
      for (const [cx, cy] of [[mid, mid], [w - mid, mid], [w - mid, h - mid], [mid, h - mid]]) {
        const r = band * .17;
        for (const [dx, dy] of [[1, 0], [0, 1], [-1, 0], [0, -1]]) corners += `<ellipse cx="${f(cx + dx * r)}" cy="${f(cy + dy * r)}" rx="${f(dx ? r * 1.05 : r * .62)}" ry="${f(dx ? r * .62 : r * 1.05)}"/>`;
        corners += `<circle cx="${cx}" cy="${cy}" r="${f(r * .45)}" fill="${C.shuDark}" stroke="${color}" stroke-width="2"/>`;
      }
      return `<path d="${vine}" fill="none" stroke="${color}" stroke-width="3" stroke-linecap="round"/><path d="${curls}" fill="none" stroke="${color}" stroke-width="2.25" stroke-linecap="round"/><path d="${leaves}" fill="${color}"/><g fill="${color}">${corners}</g>`;
    });
  }

  /* —— 装裱：返回 { under, over, box }。box 是内容可用区域（已含安全距离）。—— */
  function mountOf(type, w, h, beat) {
    const U = Math.min(w, h) / 1080;
    if (type === 'karakusa-mount') {
      const band = Math.round(54 * U), lip = 9;
      const inner = band + lip;
      return {
        over: `<g data-role="mount"><path fill="${C.shuDark}" fill-rule="evenodd" d="M0,0H${w}V${h}H0Z M${band},${band}H${w - band}V${h - band}H${band}Z"/>${karakusaBand(w, h, band, C.paper2)}
          <rect x="${band + lip / 2}" y="${band + lip / 2}" width="${w - 2 * band - lip}" height="${h - 2 * band - lip}" fill="none" stroke="${C.paper}" stroke-width="${lip}"/>
          <rect data-rule="1" x="${inner}" y="${inner}" width="${w - 2 * inner}" height="${h - 2 * inner}" fill="none" stroke="${C.ink}" stroke-width="1.5"/></g>`,
        box: { x: inner + 40, y: inner + 36, w: w - 2 * inner - 80, h: h - 2 * inner - 90 }, folioY: h - inner - 22, rules: [inner],
      };
    }
    if (type === 'double-rule') {
      const i = Math.round(48 * U);
      return {
        over: `<g data-role="mount"><rect data-rule="1" x="${i}" y="${i}" width="${w - 2 * i}" height="${h - 2 * i}" fill="none" stroke="${C.ink}" stroke-width="2"/>
          <rect data-rule="1" x="${i + 9}" y="${i + 9}" width="${w - 2 * i - 18}" height="${h - 2 * i - 18}" fill="none" stroke="${C.ink2}" stroke-width="1.25"/></g>`,
        box: { x: i + 50, y: i + 44, w: w - 2 * i - 100, h: h - 2 * i - 110 }, folioY: h - i - 30, rules: [i, i + 9],
      };
    }
    if (type === 'column-page') {
      const pad = Math.round(112 * U), colX = w - pad - 60;
      return {
        over: `<g data-role="mount"><line data-rule="1" x1="${colX}" y1="${pad * .7}" x2="${colX}" y2="${h - pad * .7}" stroke="${beat.accentColor}" stroke-width="2.5"/>
          ${vtext(FILM.masthead.name, { x: colX + 38, y: pad * .7 + 6, role: 'column', size: 34, fill: C.ink2 })}</g>`,
        box: { x: pad, y: pad * .8, w: colX - pad - 50, h: h - pad * 1.6 - 40 }, folioY: h - pad * .55, rules: [],
      };
    }
    return { over: '', box: { x: 112 * U, y: 96 * U, w: w - 224 * U, h: h - 192 * U }, folioY: h - 56 * U - 10, rules: [] };
  }
  const GROUNDS = { paper: C.paper, 'paper-2': C.paper2, 'ao-pale': C.aoPale, 'paper-white': C.paperWhite, 'field:shu': C.shu, 'field:ao': C.ao, 'field:ao-pale': C.aoPale, 'field:paper-white': C.paperWhite, 'field:ink': C.ink };
  let FILM_GROUND = C.paper;

  /* —— 影片与拍 —— */
  let FILM = null;
  function film({ title, aspect = '16:9', masthead = {}, sealAngle = -16, autoSfx = true, kin = .0045 }) {
    if (kin > .009) throw new Error('洒金覆盖率 kin 上限 0.009（0.9%）');
    const [W, H] = aspect === '9:16' ? [1080, 1920] : aspect === '4:3' ? [1440, 1080] : [1920, 1080];
    FILM = { title, w: W, h: H, aspect, masthead: { name: '昭和图形', issue: '第〇期', seal: '印', badge: '全色印刷', ...masthead }, sealAngle, autoSfx, kin, beats: [], cues: [] };
    const api = {
      /** 一拍。kind: argue 议论 / pin 钉死 / react 反应。dur 秒。meta 必须有 mount / ground / accent。 */
      beat(kind, dur, meta, draw) {
        if (!BEATS.includes(kind) || kind === 'cut') throw new Error(`拍型只能是 argue / pin / react（色场切断用 film.cut）：${kind}`);
        if (!MOUNTS.includes(meta.mount)) throw new Error(`第 ${FILM.beats.length + 1} 拍没有声明合法的装裱：${meta.mount}。可选 ${MOUNTS.join(' / ')}`);
        if (!ACCENTS.includes(meta.accent)) throw new Error(`第 ${FILM.beats.length + 1} 拍的 accent 只能是 shu 或 ao`);
        const g = meta.ground || 'paper';
        if (!GROUNDS[g] && !/^pattern:(seigaiha|asanoha|ichimatsu|uroko|komon|igeta)$/.test(g)) throw new Error(`ground 不合法：${g}`);
        if (meta.push && (meta.push < 1 || meta.push > 1.08)) throw new Error('push（慢推）只能在 1–1.08 之间');
        FILM.beats.push({ kind, dur, meta: { ground: 'paper', ...meta }, draw, accentColor: meta.accent === 'ao' ? C.ao : C.shu });
        return api;
      },
      /** 色场切断：满幅 paper-white / shu / ao，frames 帧（4–10）。word 可选 1–4 字，有字时可持满一拍（punch）。 */
      cut(color = 'shu', frames = 6, { word = '', punch = false, sub = '' } = {}) {
        const field = { shu: C.shu, ao: C.ao, 'paper-white': C.paperWhite, ink: C.ink }[color];
        if (!field) throw new Error('色场只能是 shu / ao / paper-white / ink');
        const dur = punch ? Math.max(.45, frames / FPS) : frames / FPS;
        if (!punch && (frames < 4 || frames > 10)) throw new Error('色场切断 4–10 帧；要持满一拍用 { punch: true }');
        FILM.beats.push({ kind: 'cut', dur, meta: { mount: 'open-field', ground: `field:${color === 'paper-white' ? 'paper-white' : color}`, accent: color === 'ao' ? 'ao' : 'shu', field, word, sub }, draw: null, accentColor: C.shu });
        return api;
      },
      /** 音效。at 写成 '+0.6' = 相对于「刚刚写的那一拍」的开头 0.6 秒（推荐）；写数字 = 全片秒。
          可用 stamp paper clack rin thud whoosh tick pop。 */
      sfx(at, name, opts = {}) {
        if (!SFX.includes(name)) throw new Error(`没有这个音效：${name}。可用 ${SFX.join(' ')}`);
        if (typeof at === 'string') {
          if (!/^\+\d+(\.\d+)?$/.test(at)) throw new Error(`sfx 的时间写 '+0.6'（相对本拍）或数字（全片秒），收到 ${at}`);
          const last = FILM.beats[FILM.beats.length - 1]; if (!last) throw new Error('sfx 相对时间要写在某一拍后面');
          const start = FILM.beats.slice(0, -1).reduce((a, b) => a + b.dur, 0), off = Number(at.slice(1));
          if (off > last.dur) throw new Error(`sfx ${at} 超出了这一拍的时长 ${last.dur}s`);
          at = start + off;
        }
        FILM.cues.push({ at, name, ...opts }); return api;
      },
      /** 底：from–until 全片秒。可用 room（暖垫音）koto（拨弦）。整片最多一条底。 */
      bed(from, until, name = 'room', opts = {}) { if (!BEDS_A.includes(name)) throw new Error(`底只能是 ${BEDS_A.join(' / ')}`); FILM.cues.push({ at: from, until, name, bed: true, ...opts }); return api; },
      /** 当前已排的总时长（秒）：用来给下一拍算 sfx 的时间。 */
      get now() { return FILM.beats.reduce((s, b) => s + b.dur, 0); },
      get film() { return FILM; },
    };
    return api;
  }

  function frameAt(T) {
    const F = FILM;
    let start = 0, i = 0;
    for (; i < F.beats.length - 1 && T >= start + F.beats[i].dur; i++) start += F.beats[i].dur;
    const b = F.beats[i], t = Math.min(T - start, b.dur);
    const { w, h } = F;
    const m = mountOf(b.meta.mount, w, h, b);
    KIN_COVER = 0;
    const f = { t, p: t / b.dur, dur: b.dur, T, w, h, box: m.box, portrait: h > w, accent: b.accentColor, index: i, kind: b.kind };
    FILM_GROUND = GROUNDS[b.meta.ground] || (b.meta.mount === 'karakusa-mount' ? C.paper2 : C.paper);
    let ground = `<rect width="${w}" height="${h}" fill="${FILM_GROUND}" ${b.meta.ground.startsWith('field:') || b.kind === 'cut' ? '' : 'filter="url(#fiber)"'}/>`;
    if (b.meta.ground.startsWith('pattern:')) {
      const [, name] = b.meta.ground.split(':');
      ground = `<rect width="${w}" height="${h}" fill="${C.paper}" filter="url(#fiber)"/>` + PATTERNS[name](w, h, b.meta.patternColor ? { color: b.meta.patternColor } : {});
    }
    if (!b.meta.ground.startsWith('field:') && b.kind !== 'cut' && b.meta.kin !== false) ground += kin(w, h, b.meta.kin ?? FILM.kin);
    let body = '';
    if (b.kind === 'cut') {
      const ink = b.meta.field === C.paperWhite ? C.ink : C.paperWhite;
      body = b.meta.word ? text(b.meta.word, { x: w / 2, y: h / 2 + Math.min(w, h) * .26 * .36, role: 'glyph', size: Math.min(w, h) * .26, anchor: 'middle', fill: ink }) + (b.meta.sub ? text(b.meta.sub, { x: w / 2, y: h / 2 + Math.min(w, h) * .26, role: 'caption', anchor: 'middle', fill: ink }) : '') : '';
    } else {
      const parts = b.draw(f);
      body = Array.isArray(parts) ? parts.join('') : parts || '';
    }
    const push = b.meta.push ? 1 + (b.meta.push - 1) * ease(f.p) : 1;
    const content = push !== 1 ? `<g data-push="${push.toFixed(4)}" transform="translate(${w / 2},${h / 2}) scale(${push}) translate(${-w / 2},${-h / 2})">${body}</g>` : body;
    const folio = b.kind === 'cut' || b.meta.mount === 'open-field' ? '' : text(`${F.masthead.name}　${F.masthead.issue}　${String(i + 1).padStart(2, '0')}`, { x: m.box.x, y: m.folioY, role: 'folio', fill: C.ink2 });
    return { svg: `${ground}<g data-role="content">${content}</g>${m.over}<g data-role="folio">${folio}</g>`, beat: b, index: i, start, t };
  }

  /* —— 播放器 —— */
  function mount() {
    const F = FILM;
    if (!F || !F.beats.length) throw new Error('film.js 里需要 const film = Print.film({...}) 并至少一拍');
    const dur = F.beats.reduce((s, b) => s + b.dur, 0);
    const stage = document.getElementById('stage');
    stage.setAttribute('viewBox', `0 0 ${F.w} ${F.h}`);
    stage.style.setProperty('--ratio', `${F.w}/${F.h}`);
    const defs = `<defs>${paperDefs()}</defs>`;
    const q = new URLSearchParams(location.search);
    const capture = q.get('cap') === '1';
    document.body.toggleAttribute('data-capture', capture);
    document.title = F.title;
    let now = 0, playing = false, origin = 0, raf = 0, current = null;
    const pos = document.getElementById('position'), bar = document.getElementById('seekbar'), sel = document.getElementById('beats');
    bar.max = dur;
    let acc = 0;
    F.beats.forEach((b, i) => { sel.add(new Option(`${String(i + 1).padStart(2, '0')} ${b.kind} · ${b.meta.mount} · ${b.dur.toFixed(2)}s`, String(acc))); acc += b.dur; });
    function seek(T) {
      now = clamp(T, 0, dur);
      current = frameAt(now);
      stage.innerHTML = defs + current.svg;
      if (!capture) { pos.value = `${now.toFixed(2)} / ${dur.toFixed(2)} s`; bar.value = now; }
    }
    function tick(ts) { if (!playing) return; seek((ts - origin) / 1000); if (now < dur) raf = requestAnimationFrame(tick); else toggle(false); }
    function toggle(v) { playing = v; document.getElementById('play').textContent = v ? '暂停' : '播放'; cancelAnimationFrame(raf); if (v) { if (now >= dur) seek(0); origin = performance.now() - now * 1000; raf = requestAnimationFrame(tick); } }
    window.__dur = dur;
    window.__size = { width: F.w, height: F.h };
    window.__seek = T => { toggle(false); seek(T); };
    let s0 = 0;
    window.__beats = F.beats.map((b, i) => { const r = { index: i, kind: b.kind, dur: b.dur, start: s0, mount: b.meta.mount, ground: b.meta.ground, accent: b.meta.accent, push: b.meta.push || 1, word: b.meta.word || '' }; s0 += b.dur; return r; });
    const auto = [];
    if (F.autoSfx) window.__beats.forEach((b, i) => {
      if (b.kind === 'cut') auto.push({ at: b.start, name: b.word ? 'thud' : 'clack', auto: true });
      else if (i > 0 && window.__beats[i - 1].kind !== 'cut' && window.__beats[i - 1].mount !== b.mount) auto.push({ at: b.start, name: 'paper', auto: true });
    });
    window.__cues = [...F.cues, ...auto.filter(a => !F.cues.some(c => Math.abs(c.at - a.at) < .08))].sort((a, b) => a.at - b.at);
    window.__inspect = () => {
      const box = el => { const r = el.getBoundingClientRect(); const k = F.w / stage.getBoundingClientRect().width; const o = stage.getBoundingClientRect(); return [(r.left - o.left) * k, (r.top - o.top) * k, r.width * k, r.height * k].map(v => Math.round(v)); };
      const texts = [...stage.querySelectorAll('text')].filter(t => Number(t.getAttribute('opacity') ?? 1) > .05 && t.textContent.trim()).map(t => ({ text: t.textContent, box: box(t), role: t.closest('[data-role]')?.dataset.role || t.dataset.role, family: t.getAttribute('font-family'), size: Number(t.getAttribute('font-size')), weight: Number(t.getAttribute('font-weight')), track: parseFloat(t.getAttribute('letter-spacing') || '0'), seal: !!t.closest('[data-role="seal"]'), badge: !!t.closest('[data-role="badge"]'), folio: !!t.closest('[data-role="folio"]'), mount: !!t.closest('[data-role="mount"]') }));
      const rules = [];
      for (const r of stage.querySelectorAll('[data-rule]')) {
        if (r.tagName === 'rect') { const [x, y, w, h] = box(r); rules.push([x, y, w, 3], [x, y + h - 3, w, 3], [x, y, 3, h], [x + w - 3, y, 3, h]); }
        else rules.push(box(r));
      }
      const people = [...stage.querySelectorAll('[data-role="person"]')].map(p => ({ id: p.dataset.id, box: box(p) }));
      return { beat: current.index, kind: current.beat.kind, t: current.t, texts, rules, people, kin: KIN_COVER, accent: current.beat.meta.accent, box: mountOf(current.beat.meta.mount, F.w, F.h, current.beat).box };
    };
    window.__charset = window.PRINT_CHARSET || '';
    seek(0);
    if (capture) return;
    document.getElementById('play').onclick = () => toggle(!playing);
    bar.oninput = () => window.__seek(bar.valueAsNumber);
    sel.onchange = () => window.__seek(Number(sel.value) + .001);
    document.fonts.ready.then(() => { seek(0); if (q.get('play') !== '0') toggle(true); });
  }

  return { C, ROLES, PREFIX, FPS, MOUNTS, text, vtext, prefix, seal, badge, rules, list, label, arrow, balance, steps, compare, board, bars, bubble, arrive, ramp, ease, outE, hash, film, mount, patterns: PATTERNS, get FILM() { return FILM; } };
})();
