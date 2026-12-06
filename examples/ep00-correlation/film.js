// 参考片 ep00「相关不等于因果」—— 约 26 秒，默认 16:9；把 aspect 改成 '9:16' 就是竖屏版，不用改别的。
// 这一份是“照着抄结构”的标准答案：每拍都声明了 mount / ground / accent，所有图形都来自 Print.* 组件，
// 人物只用 Print.person 挑，颜色只用 Print.C。读法见 SKILL.md 第 4 步。
const ASPECT = (typeof location !== 'undefined' && new URLSearchParams(location.search).get('aspect')) || '16:9';
const film = Print.film({
  title: '相关不等于因果',
  aspect: ASPECT,
  masthead: { name: '图解小报', issue: '第一期' },
});
const { C, text, vtext, prefix, seal, badge, rules, list, bars, bubble, balance, compare, label, arrow, person, talking, blinking } = Print;

/* 竖屏时人物放下方、图解放上方；横屏时人物放右侧。只在这里分支一次。 */
const at = (f, land, port) => (f.portrait ? port : land);

film
  // 01 刊头：唐草框 + 前缀 + 大标题 + 印章（1.4s 盖章）
  .beat('argue', 2.6, { mount: 'karakusa-mount', ground: 'paper', accent: 'shu' }, f => [
    prefix('述', { x: f.box.x + 20, y: f.box.y + 60 }),
    text('相关不等于因果', { x: f.w / 2, y: at(f, f.h * .52, f.h * .44), role: 'title', size: at(f, 168, 128), anchor: 'middle' }),
    text('一起变　不代表谁推了谁', { x: f.w / 2, y: at(f, f.h * .52 + 100, f.h * .44 + 90), role: 'caption', anchor: 'middle' }),
    f.t > 1.4 ? seal('辨', { x: at(f, f.w * .78, f.w * .72), y: at(f, f.h * .3, f.h * .32) }) : '',
  ])
  .sfx('+1.4', 'stamp')
  // 02 数据：柱状图逐组长出，小萤在旁边看，2.2s 吃惊
  .beat('argue', 3.4, { mount: 'double-rule', ground: 'paper', accent: 'shu' }, f => [
    prefix('述', { x: f.box.x, y: f.box.y + 40 }),
    bars({ x: f.box.x + 60, y: at(f, 300, 380), w: at(f, 1080, 860), h: at(f, 520, 560), t: f.t, start: .3,
      categories: ['5月', '6月', '7月', '8月'],
      series: [{ name: '冰淇淋销量', values: [3, 5, 8, 9], color: C.shu }, { name: '溺水人数', values: [2, 4, 7, 8], color: C.ink }] }),
    person('xiaoying', { ...at(f, { x: f.w - 330, y: f.h - 20, h: 560 }, { x: f.w / 2, y: f.h - 40, h: 640 }), expr: f.t > 2.2 ? 'surprise' : 'neutral', look: -0.8, blink: blinking(f.t, 'xiaoying'), accent: f.accent }),
  ])
  .sfx('+2.2', 'pop')
  // 03 短反应：小萤一句话
  .beat('react', .9, { mount: 'open-field', ground: 'paper-2', accent: 'shu' }, f => [
    person('xiaoying', { x: f.w / 2 + at(f, 260, 0), y: f.h + 40, h: at(f, 820, 900), expr: 'surprise', symbol: '!', accent: f.accent }),
    bubble('吃冰淇淋会淹死？', { x: at(f, f.w * .5 - 40, f.w * .5), y: at(f, f.h * .3, f.h * .2), tail: at(f, 'right', 'down'), anchor: at(f, 'end', 'middle'), size: at(f, 64, 60) }),
  ])
  // 04 钉死问题
  .beat('pin', 1.6, { mount: 'double-rule', ground: 'pattern:seigaiha', accent: 'shu' }, f => [
    ...(f.portrait
      ? [label('冰淇淋', { x: f.w / 2, y: f.h / 2 - 60, role: 'card', anchor: 'middle', size: 110 }), label('→ 溺水？', { x: f.w / 2, y: f.h / 2 + 110, role: 'card', anchor: 'middle', size: 110 })]
      : [label('冰淇淋　→　溺水？', { x: f.w / 2, y: f.h / 2 + 40, role: 'card', anchor: 'middle', size: 120 })]),
    prefix('问', { x: f.box.x, y: f.box.y + 40 }),
  ])
  .cut('shu', 6)
  // 05 先生讲第三者：天热同时推动两件事
  .beat('argue', 3.6, { mount: 'column-page', ground: 'paper', accent: 'shu' }, f => {
    const cx = at(f, f.w * .4, f.w * .48), top = at(f, 230, 300), gap = at(f, 300, 200);
    return [
      prefix('注', { x: f.box.x, y: f.box.y + 40 }),
      label('天热', { x: cx, y: top + 90, role: 'card', anchor: 'middle', ground: C.shu, fill: C.paperWhite }),
      f.t > .6 ? arrow(cx - 40, top + 130, cx - gap + 40, top + 300, { color: C.ink }) : '',
      f.t > .6 ? arrow(cx + 40, top + 130, cx + gap - 40, top + 300, { color: C.ink }) : '',
      f.t > .9 ? label('冰淇淋', { x: cx - gap, y: top + 390, role: 'card', size: 72, anchor: 'middle' }) : '',
      f.t > 1.2 ? label('去游泳', { x: cx + gap, y: top + 390, role: 'card', size: 72, anchor: 'middle' }) : '',
      f.t > 1.6 ? text('真正的推手　藏在后面', { x: cx, y: top + 560, role: 'caption', anchor: 'middle' }) : '',
      person('xiansheng', { ...at(f, { x: f.w - 420, y: f.h, h: 600 }, { x: f.w / 2, y: f.h + 20, h: 620 }), expr: f.t > 2.2 ? 'smile' : 'neutral', talk: talking(f.t, .2, 2.0), look: -0.6, blink: blinking(f.t, 'xiansheng'), accent: f.accent }),
    ];
  })
  .sfx('+0.9', 'tick')
  .sfx('+1.2', 'tick')
  // 06 钉死：竖排栏目标题 + 结论句
  .beat('pin', 2.0, { mount: 'column-page', ground: 'paper', accent: 'shu' }, f => [
    rules({ x: at(f, 360, 220), y1: 150, y2: at(f, 900, 1000), t: f.t }),
    vtext('第三者', { x: at(f, 360, 220), y: 190, size: at(f, 200, 170) }),
    text('两件事一起变', { x: at(f, 700, 380), y: at(f, 470, 620), role: 'card', size: at(f, 96, 76) }),
    text('常常是有人同时推了它们', { x: at(f, 700, 380), y: at(f, 580, 720), role: 'body' }),
  ])
  // 07 短反应：婆婆不屑
  .beat('react', .8, { mount: 'open-field', ground: 'paper-2', accent: 'shu' }, f => [
    person('popo', { x: f.w / 2, y: f.h + 40, h: at(f, 820, 900), expr: 'deadpan', symbol: 'dots', accent: f.accent }),
  ])
  // 08 对照两栏
  .beat('pin', 2.8, { mount: 'double-rule', ground: 'paper', accent: 'shu' }, f => [
    prefix('辨', { x: f.box.x, y: f.box.y + 40 }),
    compare({ x: at(f, f.w / 2 - 660, f.box.x + 20), y: at(f, 190, 400), w: at(f, 1320, f.box.w - 40), h: at(f, 520, 760), t: f.t,
      left: { title: '相关', items: ['两件事一起变', '谁先谁后不知道', '可能有第三者'] },
      right: { title: '因果', items: ['一件推动另一件', '拿掉它就不变了', '要靠实验检验'], color: C.shu } }),
    badge('划重点', { x: at(f, f.w / 2 + 540, f.box.x + f.box.w - 150), y: at(f, 150, 360) }),
  ])
  .cut('paper-white', 18, { word: '别急', punch: true, sub: '先找第三者' })
  // 09 婆婆拆台：天平
  .beat('argue', 3.0, { mount: 'double-rule', ground: 'pattern:asanoha', accent: 'shu' }, f => [
    balance({ x: at(f, f.w * .38, f.w / 2), y: at(f, 360, 420), w: at(f, 640, 700), left: '一起变', right: '谁推谁', tilt: 9, t: f.t, start: .2 }),
    person('popo', { ...at(f, { x: f.w - 330, y: f.h, h: 560 }, { x: f.w / 2, y: f.h + 20, h: 600 }), expr: f.t > 1.6 ? 'smile' : 'doubt', talk: talking(f.t, .4, 1.5), look: -0.7, accent: f.accent }),
    f.t > .4 ? bubble('冰淇淋　冤枉', { x: at(f, f.w - 900, f.w * .2), y: at(f, 200, f.h * .53), tail: at(f, 'right', 'down'), t: f.t, start: .4 }) : '',
  ])
  // 10 结论：唐草框 + 印章（1.0s 盖章）+ 静持
  .beat('pin', 2.9, { mount: 'karakusa-mount', ground: 'paper', accent: 'shu' }, f => [
    prefix('结', { x: f.box.x + 20, y: f.box.y + 60 }),
    text('相关≠因果', { x: f.w / 2, y: at(f, f.h * .5, f.h * .44), role: 'title', size: at(f, 180, 150), anchor: 'middle' }),
    text('看见一起变　先问还有谁在推', { x: f.w / 2, y: at(f, f.h * .5 + 110, f.h * .44 + 100), role: 'caption', anchor: 'middle' }),
    f.t > 1 ? seal('辨', { x: at(f, f.w * .78, f.w * .72), y: at(f, f.h * .7, f.h * .66) }) : '',
  ])
  .sfx('+1.0', 'stamp')
  .sfx('+1.2', 'rin')
  .cut('ink', 8);

/* 底：一条拨弦底铺满全片（最后的墨色切断除外）。换装裱的翻纸声、色场切断的拍子木由引擎自动登记。 */
film.bed(0, film.now - 8 / 24, 'koto');
