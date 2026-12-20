---
name: showa-print-layer
description: 昭和图形——用和纸、少色硬色、粗明朝排印、传统纹样装裱和原创平涂半身人物，把科普或评论台词做成「议论→钉死卡→短反应」节奏的讲解短片，输出离线 HTML 与带音效的 MP4（默认横屏 16:9，也支持竖屏 9:16）。用户要昭和风、印刷品风、刊物风、和纸纹样风的讲解视频，或点名昭和图形 / showa-print-layer 时使用。不用于写实三维、现代 UI 或需要连续运镜的题材。
license: LicenseRef-MITNC-1.0
metadata:
  version: "2.0.0"
  zh_name: 昭和图形
---

# 昭和图形 v2

一帧先是一张能贴上墙的印刷品，再放进时间轴。本技能**自带引擎、字体、人物、音效和验收脚本**：你只写一个 `film.js`，用组件拼出每一拍；颜色、字号、纹样、装裱、人物都从包里挑，不自己画、不自己调。

> 给执行者（Codex 等）的一句话：**本文没写到的，一律用下面「默认值」表里的值；表里也没有的，照抄 `examples/ep00-correlation/film.js` 的写法。不要发挥。**

## 默认值（没被要求就不要改）

| 项 | 默认 | 说明 |
| --- | --- | --- |
| 画幅 | `16:9`（1920×1080） | 用户说竖屏 / 抖音 / 手机才用 `9:16`（1080×1920）；同一份 film.js 用 `f.portrait` 分支 |
| 帧率 | 24 fps | render.mjs 默认 |
| 片长 | 20–40 s（每 10 s 约 4–5 拍） | 有配音时以配音为准 |
| 刊名 / 期号 | `图解小报` / `第一期` | 用户给了栏目名就用用户的 |
| 印章字 | `辨` | 1–2 字；全片同一个角度 |
| 主强调 | `shu`（朱红） | 整片一个主强调；某一拍要用青就把那拍 `accent: 'ao'`，图里的青才不会被判超标 |
| 人物 | 讲解 = `xiansheng`，发问 = `xiaoying`，拆台 = `popo` | 只能用这三个，**不许画新人物** |
| 装裱轮换 | 开头 / 结尾 `karakusa-mount`；数据与对照 `double-rule`；讲解与竖题 `column-page`；反应与大字 `open-field` | 30 s 以上至少用 3 种 |
| 色场切断 | 每 6–12 s 一次：普通 `cut('shu', 6)`；笑点 / 转折 `cut('paper-white', 18, { word, punch: true })`；结尾 `cut('ink', 8)` | |
| 声音 | 引擎自动配（换装裱 = 翻纸，切断 = 拍子木 / 重落）+ 一条 `bed(…, 'koto')` + 盖章处 `sfx('+t', 'stamp')` | 有配音：render 时加 `--voice` |
| 纹样底 | 钉死卡用 `pattern:seigaiha` 或 `pattern:asanoha`，其余用 `paper` | 纹样上的字一律用 `label()` 垫纸 |

## 工作流（每一步有交付物，没交付不进下一步）

### 第 1 步　节拍表 → `beats.md`

不改原文。逐句标出：这一句是**议论**（解释、铺垫）、**钉死**（必须让观众记住的词 / 图）、还是**反应**（人物一个表情）。写成表：

```text
| # | 拍型 | 时长 | 装裱 | 底 | 强调 | 画面内容（组件名） | 人物·表情 | 音效 |
| 1 | argue | 2.6 | karakusa-mount | paper | shu | prefix 述 + title + caption + seal | — | +1.4 stamp |
| 2 | argue | 3.4 | double-rule | paper | shu | bars 4 组 | xiaoying neutral→surprise(2.2s) | +2.2 pop |
| 3 | react | 0.9 | open-field | paper-2 | shu | bubble「…」 | xiaoying surprise ! | — |
```

自查：每 3–5 拍至少一个 pin；react 只放 0.45–1.0 s；没有一拍同时塞「图解 + 大段字 + 两个人」。

### 第 2 步　写 `film.js`

复制 `examples/ep00-correlation/film.js` 改。规则：

- 每拍 `film.beat(kind, 秒, { mount, ground, accent }, f => [组件…])`。三个元数据必填，引擎会拒绝缺项。
- 画面内容**只能**是 `Print.*` 组件的返回值，见下面 API 速查。不写 `<rect>` `<path>`、不写十六进制颜色、不写 `font-family`；build 会警告，check 会报错。
- 位置用 `f.box`（本拍装裱留给内容的矩形）、`f.w` `f.h` 推算，不用魔法数字贴边。
- 横竖屏用 `f.portrait` 分支（参考片里的 `at(f, 横, 竖)`）。
- 动作只有三种：组件自带的「到位」（`t: f.t, start: 秒`）、人物换表情 / 眨眼 / 说话、`push`（慢推 ≤ 1.08）。**不加别的动画。**

### 第 3 步　构建 → `film.html`

```sh
node scripts/build.mjs --story film.js --out out/film.html
```

字体会按本片用到的字自动裁剪并嵌入（需要 `pip install fonttools`；没有也能跑，只是文件变大）。build 报「打包字体里没有这些字」→ 换常用字，或加进 `fonts/extra-chars.txt` 后运行 `python3 scripts/make-fonts.py --src <Noto Serif CJK 目录>`。

### 第 4 步　验收 → `check/report.md` + `check/contact-sheet.png`

```sh
node scripts/check.mjs --html out/film.html --out out/check
```

- 有【错误】就改，改完重跑，直到错误为 0。不许为了过检去改脚本阈值。
- 【提醒】逐条判断，能改就改，不改要在交付说明里写理由。
- **打开 contact-sheet.png 逐张看**：每拍最后一帧是否像一页印好的刊物；字有没有被人物挡、标题有没有贴边、图是不是太小太空。脚本量不出“好不好看”，这一步不能跳。

### 第 5 步　渲染 → `film.mp4`

```sh
node scripts/render.mjs --html out/film.html --out out/film.mp4              # 只有音效
node scripts/render.mjs --html out/film.html --out out/film.mp4 --voice vo.wav  # 混配音（底自动压低）
node scripts/render.mjs --html out/film.html --out out/stills --times 1.2,5.0  # 只截帧
```

交付：MP4 + film.html + film.js + report.md（错误 0）+ contact-sheet.png。

依赖：Node 18+、FFmpeg、Playwright + Chrome/Chromium（`npm i -g playwright`，或用 `--playwright` / `PLAYWRIGHT_PATH` 指路）、可选 Python + fonttools。

## API 速查（完整参数见 references/api.md）

```js
const film = Print.film({ title, aspect: '16:9' | '9:16', masthead: { name, issue }, sealAngle: -16 });
film.beat('argue' | 'pin' | 'react', 秒, { mount, ground, accent, push? }, f => [...])
film.cut('shu' | 'paper-white' | 'ao' | 'ink', 帧数 4–10, { word?, sub?, punch? })
film.sfx('+0.6', 'stamp' | 'paper' | 'clack' | 'rin' | 'thud' | 'whoosh' | 'tick' | 'pop')   // 相对刚写的那一拍
film.bed(起秒, 止秒, 'koto' | 'room');  film.now  // 已排总时长
```

- **mount**：`karakusa-mount` `double-rule` `column-page` `open-field`
- **ground**：`paper` `paper-2` `ao-pale` `pattern:seigaiha|asanoha|ichimatsu|uroko|komon|igeta`
- **f**：`t`（拍内秒）`p`（0–1）`dur` `w` `h` `box{x,y,w,h}` `portrait` `accent`
- **字**：`text(字, { x, y, role, anchor })`（role：title vtitle card glyph prefix column body list caption badge folio）、`vtext` 竖排、`prefix('述|辨|注|反|问|结')`、`seal('辨')`、`badge('全色印刷')`、`label()` 垫纸题签、`list([...])` 逐条、`bubble('台词', { tail })` 方框台词
- **图解**：`bars` 柱状、`balance` 天平、`steps` 流程、`compare` 对照两栏、`board` 板书、`arrow`、`rules` 竖栏线
- **人物**：`person('xiaoying' | 'xiansheng' | 'popo', { x, y, h, expr, look, tilt, flip, symbol, talk, blink, accent: f.accent })`
  - expr：`neutral smile surprise doubt think sad angry deadpan`
  - symbol：`! ? sweat spark dots gloom`
  - `talk: Print.talking(f.t, 起, 止)`、`blink: Print.blinking(f.t, id)`
  - `(x, y)` 是胸像**底边中点**，通常 `y = f.h`（人物从画面下缘长出来）

## 铁律

1. 每一拍先作为静帧成立。动效只是让栏线、条目、印章「到位」，到位后不再动。
2. 单帧 ≤ 4 个色族（纸、墨 + 1–2 个）；主强调只有朱或青之一，另一个 < 8%；樱色 < 4%；洒金 ≤ 0.9%。check 会量。
3. 标题超粗明朝、说明极疏。字号字距由 role 决定，不手调。没有底部字幕条。
4. 换装裱就是换语气；节奏是「议论 → 钉死 → 反应」，默认硬切。
5. 人物只从包里挑三个原创人物。不画新人，不给人物加头发高光、渐变、阴影。
6. 屏上的字全部是真实字体排出（包内打包字体），不用生图出字。
7. 不出现任何可指认的他人作品角色、标题字、商标、标志性构图。

最容易跑偏的地方和正确写法，见 [references/anti-drift.md](references/anti-drift.md)——**写 film.js 之前读一遍**。

## 参考

[色板与材质](references/palette.md) · [排印](references/typography.md) · [构图](references/composition.md) · [动效与转场](references/motion-and-cuts.md) · [API](references/api.md) · [防跑偏](references/anti-drift.md) · [禁令](references/forbidden.md) · [来源与许可](references/sources-and-license.md) · [安装](references/codex-install.md) · 机器可读令牌 [tokens.json](tokens.json)
