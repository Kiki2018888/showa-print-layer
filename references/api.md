# API（assets/print-kit.js + assets/people.js）

`film.js` 里能用的全部东西。build.mjs 会把它们和打包字体一起装进离线 HTML。所有尺寸以 1080 短边为基准的像素。

## 影片

```js
const film = Print.film({
  title: '相关不等于因果',          // 浏览器标题
  aspect: '16:9',                 // '16:9'（默认）| '9:16' | '4:3'
  masthead: { name: '图解小报', issue: '第一期' },   // 刊记与 column-page 竖排刊名
  sealAngle: -16,                 // 全片印章统一角度
  autoSfx: true,                  // 自动配翻纸 / 拍子木 / 重落
  kin: .0045,                     // 洒金覆盖率，上限 .009
});
```

### `film.beat(kind, dur, meta, draw)`

| 参数 | 取值 |
| --- | --- |
| `kind` | `argue` 议论（跟配音，≥ 1 s）· `pin` 钉死（≥ 0.8 s）· `react` 短反应（0.45–1.0 s） |
| `meta.mount` | `karakusa-mount` 唐草表具 · `double-rule` 双线框 · `column-page` 栏页（右侧竖栏线 + 竖排刊名）· `open-field` 无框 |
| `meta.ground` | `paper`（默认）· `paper-2` · `ao-pale` · `pattern:seigaiha` 青海波 · `pattern:asanoha` 麻叶 · `pattern:ichimatsu` 市松 · `pattern:uroko` 鳞 · `pattern:komon` 小纹 · `pattern:igeta` 井桁 |
| `meta.accent` | `shu` · `ao`。决定 `f.accent`、栏线色，以及 check 判「第二强调」用哪一个 |
| `meta.push` | 可选，1–1.08：整拍内容从 1 慢推到该倍数 |
| `meta.patternColor` | 可选，纹样线色（默认按纹样） |
| `meta.kin` | 可选，本拍洒金覆盖率；`false` 关掉 |
| `draw(f)` | 返回组件字符串数组。`f = { t, p, dur, T, w, h, box, portrait, accent, index, kind }` |

`f.box` 是装裱留给内容的矩形（已扣掉框与安全距离），排版以它为准。

### `film.cut(color, frames, opts)`

满幅色场切断。`color`：`shu` `paper-white` `ao` `ink`。`frames` 4–10。
`{ word: '别急', sub: '先找第三者', punch: true }`：持满一拍的大字卡（1–4 字），此时 frames 可以更长（≥ 0.45 s）。

### 声音

```js
film.sfx('+1.4', 'stamp');   // 刚写的那一拍开头后 1.4 秒；也可以写全片秒数 12.3
film.bed(0, film.now, 'koto');
```

| 名 | 用在哪里 |
| --- | --- |
| `stamp` | 印章出现的那一帧 |
| `paper` | 换页（引擎在换装裱时自动加） |
| `clack` | 拍子木：无字色场切断（自动） |
| `thud` | 重落：大字卡（自动） |
| `rin` | 磬：结论、盖棺 |
| `tick` | 清单 / 图解逐条出现 |
| `pop` | 角标、漫符弹出 |
| `whoosh` | 划像 |
| 底 `koto` / `room` | 拨弦小动机 / 暖垫音，整片一条 |

## 文字

| 组件 | 说明 |
| --- | --- |
| `text(字, { x, y, role, anchor, fill, size?, weight?, track?, opacity? })` | 横排。`y` 是基线。`anchor`：`start` `middle` `end`（已抵消末字字距） |
| `vtext(字, { x, y, role = 'vtitle', size? })` | 竖排，`x` 是中轴；标点自动悬挂 |
| `prefix('述')` | 【述・】刊头前缀：只能 述 辨 注 反 问 结 |
| `seal('辨', { x, y, d = 112 })` | 双圈朱印，`x, y` 为圆心；1–2 字 |
| `badge('全色印刷', { x, y, color })` | 色块角标 |
| `label(字, { x, y, role, anchor, ground, fill })` | 给压在纹样 / 线上的字垫一块直角纸 |
| `list(items, { x, y, t: f.t, start, stagger = .28 })` | 2–6 条，逐条 8 帧到位 |
| `bubble('台词', { x, y, tail: 'down'|'left'|'right', anchor, size = 52, t, start })` | 方框台词，≤ 14 字 |

role 字号表见 [typography.md](typography.md)。

## 图解

| 组件 | 说明 |
| --- | --- |
| `bars({ x, y, w, h, categories, series: [{ name, values, color }], t, start })` | 柱状，逐根长出，自带图例 |
| `balance({ x, y, w, left, right, tilt, t, start })` | 天平；`tilt` 正数 = 右端下沉 |
| `steps(['因','变','果'], { x, y, size = 240, gap = 110, subs, t, start })` | 方块流程 + 朱红箭号；总宽 = n × size + (n-1) × gap |
| `compare({ x, y, w, h, left: { title, items }, right: { title, items, color }, t })` | 对照两栏 |
| `board(lines, { x, y, w, t })` | 墨色板书，≤ 7 行 |
| `arrow(x1, y1, x2, y2, { color })` | 箭号 |
| `rules({ x, y1, y2, gap = 260, t })` | 一对竖栏线，夹住 `vtext` 竖题（字号改了，gap = 字号 × 1.3） |

所有带 `t` 的组件：传 `t: f.t, start: 秒` 就会在该秒开始 8–12 帧到位；不传就直接是到位状态。

## 人物（只许挑，不许画）

```js
person('xiaoying', { x: f.w - 330, y: f.h, h: 560, expr: 'surprise', symbol: '!', look: -.8,
  talk: Print.talking(f.t, .2, 2), blink: Print.blinking(f.t, 'xiaoying'), accent: f.accent })
```

| 人物 | 身份 | 外形 | 语气 |
| --- | --- | --- | --- |
| `xiaoying` 小萤 | 发问的人 | 齐刘海波波头、深色外套、强调色领结 | 直率，爱追问「那为什么」 |
| `xiansheng` 先生 | 讲解的人 | 方框眼镜、黑高领、深色外套、强调色徽章 | 慢条斯理，先下定义再举例 |
| `popo` 婆婆 | 拆台的人 | 浅发发髻 + 金簪、强调色开衫 | 一句话戳破 |

| 参数 | 取值 |
| --- | --- |
| `x, y, h` | 胸像底边中点与高度（画布 400×460 按 h 缩放）。常用 h：同框讲解 540–620，反应特写 820–900 |
| `expr` | `neutral` `smile` `surprise` `doubt` `think` `sad` `angry` `deadpan` |
| `symbol` | `!` `?` `sweat` `spark` `dots` `gloom`（漫符在翻转之外画，不会镜像） |
| `look` | -1…1 眼珠左右；`tilt` ±10°；`flip` 镜像朝向 |
| `talk` / `blink` | 布尔；用 `Print.talking` / `Print.blinking` 得到确定性的开合 |
| `accent` | 衣服强调色，传 `f.accent` 保证不多出颜色 |

## 播放器接口（check / render 用，film.js 不用管）

`window.__seek(t)` `__dur` `__size` `__beats` `__cues` `__inspect()`。画面是时间的纯函数，同一 `t` 永远同一帧。浏览器打开 film.html 可播放、拖动、按拍跳转；加 `?aspect=9:16`（参考片支持）可看竖屏。
