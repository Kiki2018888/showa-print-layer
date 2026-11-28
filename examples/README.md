# 原创样张

本目录只收完全原创的几何与排印示例，不包含、不链接任何第三方图像。四张 1920 × 1080 的 SVG 用于说明色板、装裱、纹样和文字层如何同时成立。

| 文件 | 说明 | 装裱 | 拍型 |
| --- | --- | --- | --- |
| `typographic-card.svg` | 竖排「因果」、朱红栏线、圆形「辨」印 | `column-page` | 钉死 / 刊头 |
| `pattern-ground.svg` | 青海波为地，天平图解对照「观测 / 推断」 | `double-rule` | 钉死 |
| `color-field-cut.svg` | 满幅朱红场上的单字「非」 | `open-field` | 色场切断 / 单字场 |
| `mounted-diagram.svg` | 自绘唐草表具，麻叶为地，三步图解 | `karakusa-mount` | 结论钉死 |

在浏览器中打开 [`preview.html`](preview.html) 可并排查看。重绘样张：

```sh
python3 ../scripts/pattern-svg.py --out .
```

纹样由脚本按 [../references/palette.md](../references/palette.md) 的几何规则生成，不是描图。预览优先使用本机的 Noto Serif CJK SC 或思源宋体；若都没有，字重和字面会回退，结构仍然可读。这些样张里的刊记「昭和图形」「全色印刷」以及印章用字都是本技能的演示，不是任何既有作品的标题字。
