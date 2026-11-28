# 昭和图形

给 Codex、Claude、Cursor 等助手使用的便携美术技能。用和纸、少色硬色、粗明朝排印和装裱图解，把已写好的台词做成可验收的分镜与画面。每一镜先当作印刷品设计，再放进时间轴。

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
- 不是 `pelican-era-film` 二十种时代画风中的某一场。不要用浮世绘、默片或示波器冒充本方法。若在同一播放器里使用，应作为独立的 `showa_print_layer` 画风实现，而不是去改某个已有 ID。

本技能的方法学受到 20 世纪末至 21 世纪初日本印刷图形、平面设计入画、以及新房／SHAFT 一系「把字当作画面层」的演出方法启发。本技能与原作权利方无关，禁止复刻受版权保护的角色、标题字与镜头。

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

制作画面需要可商用的思源宋体系列（或等价格的粗明朝）；本包不附带字体文件。观看 [examples](examples) 中的 SVG 与 `preview.html` 只需浏览器。

## 在助手里怎么用

在技能列表中选中 **昭和图形**，或在提示词里写 `$showa-print-layer`。动作、画幅和刊名都可以换，但不要要求它去复刻某一受版权保护的角色或标题字。

> 用 $showa-print-layer 给下面这段台词做分镜。先按原词做节拍表，再为每一镜指定装裱类型、主强调色（朱红或浊青）和文字层。默认横屏 1920×1080。刊名叫「其其说」，印章用字「其」。不要改台词。

> 用 $showa-print-layer 画一张钉死卡：竖排「因果」，两侧朱红栏线，右下角圆形「辨」印，底用低透明度青海波。输出 SVG。

写代码动画时，可按 [references/code-contract.md](references/code-contract.md) 把令牌接到 `scene.draw(p,t)`、锚点验收和 `window.__seek(t)`。这是可选执行轨道，本技能不绑死单一引擎。

## 目录

```text
showa-print-layer/
├── SKILL.md
├── README.md
├── LICENSE
├── NOTICE.md
├── tokens.json
├── examples/                 原创几何与排印样张（不含任何第三方图像）
├── references/               按需加载的详细规范
└── scripts/pattern-svg.py    用于重绘示例纹样的脚本
```

## 许可

规范、脚本和原创示例以 MIT 许可发布，可免费使用、修改、分发和商用。重新分发时请保留版权与许可文本，并同时保留 [NOTICE.md](NOTICE.md) 中的方法学说明与禁止复刻条款。

字体由各自发行方授权，不在本 MIT 范围内。传统纹样只提供公共领域的几何语法，由你按规则重绘。详见 [references/sources-and-license.md](references/sources-and-license.md)。
