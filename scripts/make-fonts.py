#!/usr/bin/env python3
"""重新生成 fonts/ 里的思源宋体（Noto Serif CJK SC，SIL OFL 1.1）子集。

字符集 = GB2312 全部 6763 个汉字 + GB2312 符号区 + ASCII + 本包常用补充字。
片中用到字符集以外的字时，check.mjs 会报「缺字」：把字加进 fonts/extra-chars.txt 再运行本脚本。
用法：python3 scripts/make-fonts.py --src /path/to/NotoSerifCJK-{Regular,SemiBold,Black}.ttc
需要：pip install fonttools
"""
import argparse, pathlib
from fontTools.ttLib import TTCollection
from fontTools import subset

ROOT = pathlib.Path(__file__).resolve().parent.parent
OUT = ROOT / 'fonts'

def charset():
    chars = set(chr(c) for c in range(0x20, 0x7f))
    for hi in range(0xA1, 0xAA):          # 符号区
        for lo in range(0xA1, 0xFF):
            try: chars.add(bytes([hi, lo]).decode('gb2312'))
            except UnicodeDecodeError: pass
    for hi in range(0xB0, 0xF8):          # 一级 + 二级汉字（GB2312 全部 6763 字）
        for lo in range(0xA1, 0xFF):
            try: chars.add(bytes([hi, lo]).decode('gb2312'))
            except UnicodeDecodeError: pass
    extra = OUT / 'extra-chars.txt'
    if extra.exists(): chars.update(c for c in extra.read_text('utf8') if not c.isspace())
    chars.update('〇・【】「」『』《》〈〉…—–·①②③④⑤⑥⑦⑧⑨⑩％‰°×÷±≈≠≤≥→←↑↓')
    return ''.join(sorted(chars))

def main():
    ap = argparse.ArgumentParser()
    ap.add_argument('--src', required=True, help='放 NotoSerifCJK-Regular/SemiBold/Black.ttc 的目录')
    a = ap.parse_args()
    text = charset()
    (OUT / 'charset.txt').write_text(text, 'utf8')
    for weight, name in [(400, 'Regular'), (600, 'SemiBold'), (900, 'Black')]:
        ttc = TTCollection(pathlib.Path(a.src) / f'NotoSerifCJK-{name}.ttc')
        font = next(f for f in ttc.fonts if 'Noto Serif CJK SC' in f['name'].getDebugName(1))
        opts = subset.Options()
        opts.flavor = 'woff'
        opts.layout_features = ['*']
        opts.name_IDs = ['*']
        opts.notdef_outline = True
        sub = subset.Subsetter(opts)
        sub.populate(text=text)
        sub.subset(font)
        font.flavor = 'woff'
        out = OUT / f'print-serif-{weight}.woff'
        font.save(out)
        print(out.name, round(out.stat().st_size / 1e6, 2), 'MB')
    print(len(text), '个字符')

main()
