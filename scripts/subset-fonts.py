"""把打包字体按本片实际用到的字裁成小字体，输出 JSON {weight: base64}。
由 build.mjs 调用：python3 scripts/subset-fonts.py <字符文件>
需要 fontTools（pip install fonttools）。没有时 build.mjs 会退回嵌入整套字体。"""
import base64, io, json, sys
from pathlib import Path
from fontTools import subset
from fontTools.ttLib import TTFont

root = Path(__file__).resolve().parent.parent
chars = Path(sys.argv[1]).read_text(encoding='utf-8')
chars = ''.join(sorted(set(chars + ''.join(chr(c) for c in range(0x20, 0x7f)) + '　【】・，。、：；！？「」『』〇')))
out = {}
for w in (400, 600, 900):
    font = TTFont(root / 'fonts' / f'print-serif-{w}.woff')
    opts = subset.Options(); opts.flavor = 'woff'; opts.layout_features = ['*']; opts.name_IDs = ['*']; opts.notdef_outline = True
    s = subset.Subsetter(opts); s.populate(text=chars); s.subset(font)
    buf = io.BytesIO(); font.flavor = 'woff'; font.save(buf)
    out[str(w)] = base64.b64encode(buf.getvalue()).decode()
print(json.dumps(out))
