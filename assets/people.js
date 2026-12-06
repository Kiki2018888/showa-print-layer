'use strict';
/* =====================================================================
   原创平涂半身人物 · 只许挑，不许画
   三个人物：xiaoying 小萤（学生·发问的人）、xiansheng 先生（讲解的人）、popo 婆婆（拆台的人）
   用法：Print.person('xiaoying', { x, y, h, expr, look, tilt, flip, symbol, talk, blink })
   - (x, y) 是胸像底边中点，一般把 y 放在画面下缘（人物从下框“长出来”）。
   - 表情 expr：neutral smile surprise doubt think sad angry deadpan
   - 符号 symbol：! ? sweat spark dots gloom
   - 衣服的强调色跟随本拍的 accent（f.accent），保证一帧里不多出颜色。
   画布：400 × 460，脸中心 (200, 190)，颈底 (200, 330)。
   ===================================================================== */
(() => {
  const { C, hash } = Print;
  const INK = C.ink, SKIN = C.paperWhite;
  const OUT = `stroke="${INK}" stroke-width="4" stroke-linejoin="round"`;
  const mirror = d => d.replace(/(-?\d+(?:\.\d+)?),(-?\d+(?:\.\d+)?)/g, (_, x, y) => `${400 - Number(x)},${y}`);
  const EXPRS = ['neutral', 'smile', 'surprise', 'doubt', 'think', 'sad', 'angry', 'deadpan'];
  const SYMBOLS = ['!', '?', 'sweat', 'spark', 'dots', 'gloom'];

  /* —— 五官（三个人物共用同一套坐标）—— */
  const BROWS = {
    neutral: 'M146,168 Q164,160 182,166', smile: 'M146,164 Q164,154 182,162', surprise: 'M146,154 Q164,142 182,152',
    doubt: 'M146,170 Q164,166 182,170', think: 'M146,166 Q164,160 182,168', sad: 'M146,164 Q166,166 182,156',
    angry: 'M146,160 Q166,166 184,176', deadpan: 'M148,168 L182,168',
  };
  function eye(cx, cy, kind, look, blink) {
    const lx = look * 5;
    if (blink || kind === 'smile') return `<path d="M${cx - 12},${cy + 4} Q${cx},${cy - 10} ${cx + 12},${cy + 4}" fill="none" stroke="${INK}" stroke-width="5" stroke-linecap="round"/>`;
    if (kind === 'deadpan') return `<path d="M${cx - 12},${cy} L${cx + 12},${cy}" stroke="${INK}" stroke-width="5" stroke-linecap="round"/>`;
    if (kind === 'surprise') return `<circle cx="${cx}" cy="${cy}" r="13" fill="${SKIN}" stroke="${INK}" stroke-width="4"/><circle cx="${cx + lx * .6}" cy="${cy}" r="5" fill="${INK}"/>`;
    const dy = kind === 'think' ? -4 : 0, ry = kind === 'sad' ? 8 : 10;
    return `<ellipse cx="${cx + lx}" cy="${cy + dy}" rx="7" ry="${ry}" fill="${INK}"/>`;
  }
  const MOUTHS = {
    neutral: `<path d="M186,262 Q200,266 214,262" fill="none" stroke="${INK}" stroke-width="4" stroke-linecap="round"/>`,
    smile: `<path d="M178,254 Q200,286 222,254 Q200,264 178,254Z" fill="${INK}"/>`,
    surprise: `<ellipse cx="200" cy="266" rx="10" ry="14" fill="${INK}"/>`,
    doubt: `<path d="M188,266 L214,258" stroke="${INK}" stroke-width="4" stroke-linecap="round"/>`,
    think: `<path d="M202,264 Q211,261 218,266" fill="none" stroke="${INK}" stroke-width="4" stroke-linecap="round"/>`,
    sad: `<path d="M184,270 Q200,256 216,270" fill="none" stroke="${INK}" stroke-width="4" stroke-linecap="round"/>`,
    angry: `<path d="M182,270 Q200,256 218,270" fill="none" stroke="${INK}" stroke-width="5" stroke-linecap="round"/>`,
    deadpan: `<path d="M184,264 L216,264" stroke="${INK}" stroke-width="4" stroke-linecap="round"/>`,
  };
  function face(expr, look, blink, talk) {
    const left = expr === 'doubt' ? 'doubt' : expr, right = expr === 'doubt' ? 'neutral' : expr;
    const browL = BROWS[left], browR = mirror(expr === 'doubt' ? 'M146,152 Q164,140 182,150' : BROWS[right]);
    const eyes = expr === 'doubt'
      ? `<path d="M152,206 L176,206" stroke="${INK}" stroke-width="5" stroke-linecap="round"/>${eye(236, 204, 'neutral', look, blink)}`
      : eye(164, 204, expr, look, blink) + eye(236, 204, expr, look, blink);
    const mouth = talk ? `<ellipse cx="200" cy="264" rx="12" ry="9" fill="${INK}"/>` : MOUTHS[expr];
    const cheeks = expr === 'smile' ? `<circle cx="140" cy="238" r="13" fill="${C.sakura}" opacity=".75"/><circle cx="260" cy="238" r="13" fill="${C.sakura}" opacity=".75"/>` : '';
    return `${cheeks}<path d="${browL}" fill="none" stroke="${INK}" stroke-width="6" stroke-linecap="round"/><path d="${browR}" fill="none" stroke="${INK}" stroke-width="6" stroke-linecap="round"/>${eyes}<path d="M200,222 L196,240 L204,240" fill="none" stroke="${INK}" stroke-width="3" stroke-linejoin="round"/>${mouth}`;
  }
  const HEAD = 'M108,182 C108,112 150,86 200,86 C250,86 292,112 292,182 C292,244 260,294 200,298 C140,294 108,244 108,182Z';
  const EARS = `<ellipse cx="108" cy="200" rx="14" ry="22" fill="${SKIN}" ${OUT}/><ellipse cx="292" cy="200" rx="14" ry="22" fill="${SKIN}" ${OUT}/>`;
  const NECK = `<path d="M174,268 L174,334 L226,334 L226,268" fill="${SKIN}" ${OUT}/>`;
  const SHOULDERS = 'M36,460 C44,384 104,344 200,338 C296,344 356,384 364,460Z';

  /* —— 三个人物 —— */
  const CAST = {
    xiaoying: {
      name: '小萤', role: '学生·发问的人', voice: '直率，爱追问“那为什么”。',
      back: `<path d="M92,304 L92,172 C92,98 142,66 200,66 C258,66 308,98 308,172 L308,304 Q254,314 200,308 Q146,314 92,304Z" fill="${INK}"/>`,
      body: a => `<path d="${SHOULDERS}" fill="${C.ink2}"/><path d="M162,338 L200,410 L238,338 Z" fill="${SKIN}" ${OUT}/><path d="M162,338 L140,372 L190,392Z M238,338 L260,372 L210,392Z" fill="${SKIN}" ${OUT}/><path d="M176,352 L200,366 L224,352 L224,384 L200,370 L176,384Z" fill="${a}"/><circle cx="200" cy="368" r="7" fill="${a}"/>`,
      front: `<path d="M110,184 C104,112 148,74 200,74 C252,74 296,112 290,184 L280,148 L120,148Z" fill="${INK}"/>`,
      extra: '',
    },
    xiansheng: {
      name: '先生', role: '讲解的人', voice: '慢条斯理，先下定义再举例。',
      back: '',
      body: a => `<path d="${SHOULDERS}" fill="${C.ink2}"/><path d="M152,300 L248,300 L252,346 C230,358 170,358 148,346Z" fill="${INK}"/><path d="M148,346 C170,358 230,358 252,346 L232,460 L168,460Z" fill="${INK}"/><path d="M152,346 L120,460 M248,346 L280,460" stroke="${C.paper2}" stroke-width="2.5" opacity=".5"/><circle cx="292" cy="396" r="9" fill="${a}"/>`,
      front: `<path d="M106,176 C98,102 146,68 206,70 C262,72 302,106 294,172 C286,142 270,124 244,118 C206,110 156,118 128,134 C114,144 108,160 106,176Z" fill="${INK}"/>`,
      extra: `<g fill="none" stroke="${INK}" stroke-width="6"><rect x="136" y="180" width="58" height="46" rx="3"/><rect x="206" y="180" width="58" height="46" rx="3"/><path d="M194,196 Q200,190 206,196 M136,192 L110,186 M264,192 L290,186"/></g>`,
    },
    popo: {
      name: '婆婆', role: '拆台的人', voice: '一句话戳破，说完就喝茶。',
      back: `<circle cx="200" cy="66" r="40" fill="${C.paper2}" ${OUT}/><path d="M168,52 L236,40" stroke="${C.kin}" stroke-width="5" stroke-linecap="round"/><circle cx="238" cy="40" r="6" fill="${C.kin}"/>`,
      body: a => `<path d="${SHOULDERS}" fill="${a}"/><path d="M160,340 L200,420 L240,340Z" fill="${SKIN}" ${OUT}/><path d="M160,340 L200,430 L240,340" fill="none" stroke="${C.paper2}" stroke-width="8"/>${[442, 458].map(y => `<circle cx="200" cy="${y}" r="6" fill="${C.paperWhite}"/>`).join('')}`,
      front: `<path d="M104,182 C96,106 144,76 200,76 C256,76 304,106 296,182 C284,142 250,116 200,116 C150,116 116,142 104,182Z" fill="${C.paper2}" ${OUT}/><path d="M150,98 Q176,88 200,92 M206,92 Q232,88 254,100" fill="none" stroke="${C.ink2}" stroke-width="2.5"/>`,
      extra: `<g fill="none" stroke="${C.ink2}" stroke-width="2.5" stroke-linecap="round"><path d="M132,198 L122,192 M132,208 L120,210 M268,198 L278,192 M268,208 L280,210"/><path d="M172,240 Q166,256 172,270 M228,240 Q234,256 228,270"/></g>`,
    },
  };

  /* —— 漫符：画在翻转之外，所以 ? 不会镜像 —— */
  function symbol(kind, x, y, s, a) {
    const k = s;
    switch (kind) {
      case '!': return `<g transform="translate(${x},${y}) scale(${k})"><path d="M-9,-70 L9,-70 L5,-14 L-5,-14Z" fill="${a}"/><circle cy="2" r="8" fill="${a}"/></g>`;
      case '?': return `<g transform="translate(${x},${y}) scale(${k})"><path d="M-22,-46 C-22,-74 22,-76 22,-48 C22,-30 2,-28 2,-10" fill="none" stroke="${a}" stroke-width="11" stroke-linecap="round"/><circle cx="2" cy="10" r="7" fill="${a}"/></g>`;
      case 'sweat': return `<g transform="translate(${x},${y + 60 * k}) scale(${k})"><path d="M0,-30 C10,-12 16,0 16,8 A16,16 0 0 1 -16,8 C-16,0 -10,-12 0,-30Z" fill="${C.paperWhite}" stroke="${INK}" stroke-width="4"/></g>`;
      case 'spark': return `<g transform="translate(${x},${y}) scale(${k})" stroke="${a}" stroke-width="7" stroke-linecap="round"><path d="M-30,-10 L-52,-28 M0,-22 L0,-54 M30,-10 L52,-28"/></g>`;
      case 'dots': return `<g transform="translate(${x},${y}) scale(${k})" fill="${INK}"><circle cx="-22" r="6"/><circle r="6"/><circle cx="22" r="6"/></g>`;
      default: return '';
    }
  }

  function person(id, { x, y, h = 520, expr = 'neutral', look = 0, tilt = 0, flip = false, symbol: sym, talk = false, blink = false, accent, t } = {}) {
    const P = CAST[id];
    if (!P) throw new Error(`没有这个人物：${id}。只能用 ${Object.keys(CAST).join(' / ')}，不许自己画人`);
    if (!EXPRS.includes(expr)) throw new Error(`表情只能是 ${EXPRS.join(' ')}`);
    if (sym && !SYMBOLS.includes(sym)) throw new Error(`漫符只能是 ${SYMBOLS.join(' ')}`);
    if (Math.abs(tilt) > 10) throw new Error('歪头最多 ±10°');
    const a = accent || C.shu, s = h / 460;
    const gloom = sym === 'gloom' ? `<g stroke="${INK}" stroke-width="3" opacity=".55">${[150, 172, 194, 216, 238].map((gx, i) => `<line x1="${gx}" y1="${150}" x2="${gx}" y2="${178 + (i % 2) * 14}"/>`).join('')}</g>` : '';
    const head = `<g transform="rotate(${tilt} 200 300)">${P.back}${EARS}<path d="${HEAD}" fill="${SKIN}" ${OUT}/>${gloom}${face(expr, flip ? -look : look, blink, talk)}${P.extra}${P.front}</g>`;
    const inner = `${NECK}${P.body(a)}${head}`;
    const tx = x - 200 * s * (flip ? -1 : 1);
    const g = `<g data-role="person" data-id="${id}" transform="translate(${tx.toFixed(1)},${(y - 460 * s).toFixed(1)}) scale(${(flip ? -s : s).toFixed(4)},${s.toFixed(4)})">${inner}</g>`;
    const symSide = flip ? -1 : 1;
    const sx = x + symSide * 150 * s, sy = y - 400 * s;
    return g + (sym && sym !== 'gloom' ? symbol(sym, sx, sy, s, a) : '');
  }

  /** 说话时嘴一开一合：每 1/8 秒确定性地决定开或合（同一时刻永远同一帧）。 */
  function talking(t, from = 0, to = 1e9) {
    if (t < from || t > to) return false;
    return hash(Math.floor(t * 8), 7) > .42;
  }
  /** 眨眼：每个人物约 3.2 s 眨一次，持续 3 帧。 */
  function blinking(t, id = '') {
    const seed = Array.from(id).reduce((s, c) => s + c.charCodeAt(0), 0) % 7 / 10;
    return ((t + seed) % 3.2) < 3 / 24;
  }

  Print.person = person;
  Print.talking = talking;
  Print.blinking = blinking;
  Print.cast = Object.fromEntries(Object.entries(CAST).map(([k, v]) => [k, { name: v.name, role: v.role, voice: v.voice }]));
  Print.EXPRS = EXPRS;
  Print.SYMBOLS = SYMBOLS;
})();
