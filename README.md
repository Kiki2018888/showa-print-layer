# 昭和图形

给 Codex、Claude、Cursor 等助手使用的讲解短片技能。用和纸、少色硬色、粗明朝排印、传统纹样装裱和三个原创平涂人物，把已写好的台词做成「议论 → 钉死卡 → 短反应」节奏的 MP4。v2 自带引擎、字体、人物、音效和自动验收：助手只写一个 `film.js`，用组件拼画面，不自己画、不自己调色。

**英文 id：`showa-print-layer`**  
中文展示名：**昭和图形**

公开仓库：[Kiki2018888/showa-print-layer](https://github.com/Kiki2018888/showa-print-layer)。

## 何时使用

- 科普、评论或社会讽刺短片，需要把论点「钉」在图解、清单、板书或文字卡上。
- 希望画面看起来像刊物、海报或稿纸，而不是三维场景或现代界面。
- 已有台词和配音，需要分镜、排印、装裱和切点，而不是再发明一套画风形容词。

## 这不是什么

- 不是任何商业动画、漫画的官方或同人皮肤，也不提供角色、标题字、截图或音乐。
- 不是「给现成画面套一层旧纸滤镜」。滤镜不能代替色板、字阶、装裱和剪辑语法。

本技能的方法学受日本印刷图形与平面设计入画手法启发。本技能与任何商业作品的权利方无关，禁止复刻受版权保护的角色、标题字与镜头。

## 铁律（速览）

1. 先完成能当海报看的静帧，再决定它在时间轴上停多久。
2. 单帧少色、每色都硬：纸、墨，再加一记朱红或青绿。鲜艳来自切换。
3. 文字是分镜层。标题用超粗明朝：汉字极重，说明文字极疏。
4. 纹样可以代替风景；换装裱就是换语气。
5. 节奏是「议论 → 钉死的图解或文字卡 → 短反应」。默认硬切：切底、切色、切字。
6. 屏上的字必须用真实字体排，禁止生图直接出字。

完整规范见 [SKILL.md](SKILL.md)。色值、字阶、纹样密度、安全区和验收数字写在 `references/`。

## 安装

把含有 `SKILL.md` 的本目录放到个人或项目的技能文件夹，并命名为 `showa-print-layer`。以 Codex 为例：

```sh
git clone https://github.com/Kiki2018888/showa-print-layer.git "$HOME/.agents/skills/showa-print-layer"
```

也可以下载 ZIP，或把本目录复制到技能文件夹：

```sh
cp -R /path/to/showa-print-layer "$HOME/.agents/skills/showa-print-layer"
```

其他安装位置与常见变体见 [references/codex-install.md](references/codex-install.md)。

出片需要：Node 18+、FFmpeg、Playwright + Chrome/Chromium（`npm i -g playwright`）；可选 Python + `pip install fonttools`（按片裁字体，HTML 从约 16 MB 降到 1 MB 以内）。字体已随包附带（Noto Serif CJK SC 子集，OFL）。

```sh
node scripts/build.mjs  --story examples/ep00-correlation/film.js --out out/ep00.html
node scripts/check.mjs  --html out/ep00.html --out out/check
node scripts/render.mjs --html out/ep00.html --out out/ep00.mp4
```

## 在助手里怎么用

在技能列表中选中 **昭和图形**，或在提示词里写 `$showa-print-layer`。动作、画幅和刊名都可以换，但不要要求它去复刻某一受版权保护的角色或标题字。

> 用 $showa-print-layer 把下面这段台词做成 30 秒讲解视频。先写节拍表，再写 film.js，check 错误为 0 后渲染 MP4。刊名叫「其其说」，印章用字「其」。不要改台词。

> 用 $showa-print-layer 做竖屏版，配音是 vo.wav，讲解交给先生，小萤提问。

组件与人物的全部参数见 [references/api.md](references/api.md)；助手最容易跑偏的地方见 [references/anti-drift.md](references/anti-drift.md)。

## 目录

```text
showa-print-layer/
├── SKILL.md                  默认值表 + 五步工作流 + API 速查
├── assets/
│   ├── print-kit.js          引擎：拍、装裱、纹样、排印、图解、色场切断
│   ├── people.js             三个原创平涂人物（只许挑，不许画）
│   ├── player.html           离线播放器模板
│   └── tokens.css            CSS 令牌（给别的工具用）
├── fonts/                    Print Serif = Noto Serif CJK SC 子集（OFL）
├── scripts/
│   ├── build.mjs             film.js → 离线 HTML（按片裁字体）
│   ├── check.mjs             自动验收 → report.md + contact-sheet.png
│   ├── render.mjs            逐帧 → MP4（音效、可选配音）
│   ├── make-fonts.py         重新生成字体子集
│   └── lib/                  播放器启动、音效合成
├── examples/                 人物表 cast-sheet.jpg；参考片 ep00「相关不等于因果」（film.js + 横竖联系表）
├── references/               规范与 API
├── tokens.json
├── CHANGELOG.md
├── LICENSE · NOTICE.md
```

## 许可

原创规范、脚本、人物和示例采用 [MIT + NO CLAUDE（MITNC-1.0）](LICENSE) 许可。

该许可不向 Anthropic 及第 2 条列明的其他主体授权。再分发时须保留版权和许可声明，衍生作品也须遵守第 2 条。请一并保留 [NOTICE.md](NOTICE.md) 中的方法学说明与禁止复刻条款。

`fonts/` 中的字体按 SIL OFL 1.1 随包分发，不在 MITNC-1.0 授权范围内。传统纹样只提供公共领域的几何语法，由你按规则重绘。详见 [references/sources-and-license.md](references/sources-and-license.md)。
