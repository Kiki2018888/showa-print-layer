# 在助手中安装昭和图形

推荐直接从公开仓库安装。把含有 `SKILL.md` 的目录命名为 `showa-print-layer`。

## Codex / 通用 agents 目录

多项目共用：

```sh
cp -R /path/to/showa-print-layer "$HOME/.agents/skills/showa-print-layer"
```

只在一个项目中使用：在项目根目录执行：

```sh
mkdir -p .agents/skills
cp -R /path/to/showa-print-layer .agents/skills/showa-print-layer
```

安装后的结构应类似：

```text
.agents/skills/showa-print-layer/
├── SKILL.md
├── README.md
├── LICENSE
├── NOTICE.md
├── tokens.json
├── assets/
├── fonts/
├── examples/
├── references/
└── scripts/
```

在 Codex 的技能列表中选择 **昭和图形**，或在提示词里写 `$showa-print-layer`。若列表中没有出现，检查 `SKILL.md` 是否位于该目录的根上，然后重新打开助手。

## Cursor 与 Claude

把同一目录放到该助手要求的技能路径（例如项目内的 `.cursor/skills/` 或 Claude 的 skills 目录），保持文件夹名为 `showa-print-layer`，且根上有 `SKILL.md`。frontmatter 里的 `name` 与 `description` 不要改到无法检索的程度。

## 仓库发布之后

用 Git 安装时，把下面的 URL 换成实际仓库地址：

```sh
git clone https://github.com/Kiki2018888/showa-print-layer.git "$HOME/.agents/skills/showa-print-layer"
```

也可以下载 ZIP，解压后将含有 `SKILL.md` 的文件夹改名为 `showa-print-layer`，再放到上述位置。

字体已随包附带，无需安装。出片还需要 Node 18+、FFmpeg、Playwright + Chrome/Chromium；可选 `pip install fonttools` 让 HTML 更小。装好后先跑一遍参考片确认环境：

```sh
node scripts/build.mjs --story examples/ep00-correlation/film.js --out out/ep00.html
node scripts/check.mjs --html out/ep00.html --out out/check
```
