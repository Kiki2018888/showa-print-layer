# 来源与许可

本包的原创规范、脚本、令牌和示例按 MITNC-1.0 许可发布。重新分发时请保留 [LICENSE](../LICENSE) 与 [NOTICE.md](../NOTICE.md)。[MITNC-1.0 许可全文](../LICENSE)

## 包内内容

本包提供色值、字阶、安全区、纹样几何、装裱、剪辑拍号和验收规则，以及配套的原创人物、示例与音效。随包字体的来源与许可见本页「字体」。

## 方法学致谢

本技能的方法学受日本印刷图形与平面设计入画手法启发。本技能与任何商业作品的权利方无关，禁止复刻受版权保护的角色、标题字与镜头。

这里致谢的是可以迁移的方法：把一帧先当成平面设计、把排印当作分镜层、用少色硬色和装裱来控制语气。它不授权模仿具体镜头，也不把任何工作室或权利人列为合作方、赞助方或默认风格名。

## 传统纹样

青海波、麻叶、唐草、市松、鱗、井桁、小纹散点等，属于在日本及东亚长期使用的工艺与图案语法，本包只描述其几何构造，供使用者自行重绘。这些描述不是对某一现代商业插画的临摹，也不构成对任何当代设计师之具体构图的授权转让。

使用时仍须避免把某部受版权保护作品中的独特构图（特定的大面积飞鹤与松的官方摆法、特定花纹裱框的描摹等）当作「传统纹样」搬入画面。有疑虑时，改用本包示例中的几何铺贴，或完全自绘。

## 字体

`fonts/print-serif-{400,600,900}.woff` 是 Noto Serif CJK SC（Regular / SemiBold / Black）按 GB2312 全集 + 常用符号裁出的子集，由 `scripts/make-fonts.py` 生成，按 SIL Open Font License 1.1 随包分发（全文见 [fonts/OFL.txt](../fonts/OFL.txt)）。页面通过 CSS 字体族 Print Serif 引用这些字体。安装 FontTools 后，构建脚本可按每部片的实际用字进一步裁剪并嵌入 HTML。

- 上游：[Noto CJK](https://github.com/notofonts/noto-cjk) · [思源宋体](https://github.com/adobe-fonts/source-han-serif)
- 字体许可独立于本包的 MITNC-1.0 许可。

## 人物与声音

`assets/people.js` 中的三个人物（小萤、先生、婆婆）与 `scripts/lib/audio.mjs` 的全部音效都是本包原创，代码生成，随 MITNC-1.0 许可发布。

## 与「其其说」其他公开技能的关系

本技能可与下列公开项目并列使用，但彼此不是滤镜关系：

- [pelican-era-skills](https://github.com/Kiki2018888/pelican-era-skills)：时代画风合集。本技能 v2 自带引擎，不依赖它。
- [science-video-art-styles](https://github.com/Kiki2018888/science-video-art-styles)：十四套视频美术圣经。本方法的令牌可以映射到那一套语义变量，但不要用其中已有的主题（如孔版、默片式粗野或冷银警戒）来顶替本色板。
- [science-motion-skills](https://github.com/Kiki2018888/science-motion-skills)：科普动效库。图解动画可以按那些技能渲染后，再按本方法的装裱与三拍模型剪进时间轴。

上述项目各自保留其许可证与第三方声明。

## 免责声明

本技能按「原样」提供，不作任何明示或默示担保。使用者须自行确保其成片、刊名、角色和象征物不侵犯他人权利。若把本方法用于商业发行，建议在成片与说明文字中避免足以造成来源混淆的命名和视觉指认。
