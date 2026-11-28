#!/usr/bin/env python3
"""Generate original geometric specimens for the showa-print-layer skill.

The drawings in examples/ are original: typographic layouts, public-domain
pattern constructions, and abstract diagrams. They do not copy, trace, or
embed any third-party artwork.
"""

from __future__ import annotations

import argparse
import math
from pathlib import Path

PALETTE = {
    "paper": "#F1E6C8",
    "paper_2": "#E8D9B0",
    "paper_white": "#F7F1DE",
    "ink": "#1C1612",
    "ink_2": "#3F372F",
    "shu": "#B42B2B",
    "shu_dark": "#722432",
    "ao": "#2F5E55",
    "ao_pale": "#D3E0D6",
    "kin": "#C6A15B",
    "sakura": "#D98B86",
}

FONT = "\'Noto Serif CJK SC\', \'Source Han Serif CN\', \'Source Han Serif SC\', \'Songti SC\', \'STSong\', serif"
SEED = 2017
W, H = 1920, 1080


def hash01(i: int, salt: int = 0) -> float:
    n = (i * 1103515245 + 12345 + salt * 997 + SEED * 131) & 0x7FFFFFFF
    return n / 0x7FFFFFFF


def paper_filter_xml() -> str:
    return f"""
  <defs>
    <filter id="paperFiber" x="0" y="0" width="100%" height="100%" color-interpolation-filters="sRGB">
      <feTurbulence type="fractalNoise" baseFrequency="0.85" numOctaves="3" seed="{SEED}" result="n"/>
      <feColorMatrix in="n" type="matrix" values="
         0 0 0 0 0.55
         0 0 0 0 0.45
         0 0 0 0 0.28
         0 0 0 0.55 0" result="tinted"/>
      <feBlend in="SourceGraphic" in2="tinted" mode="multiply"/>
    </filter>
  </defs>"""


def gold_flecks(count: int = 56, pad: int = 8) -> str:
    parts = []
    for i in range(count):
        x = pad + hash01(i, 1) * (W - 2 * pad)
        y = pad + hash01(i, 2) * (H - 2 * pad)
        r = 0.6 + hash01(i, 3) * 1.4
        op = 0.35 + hash01(i, 4) * 0.20
        parts.append(
            f'<circle cx="{x:.2f}" cy="{y:.2f}" r="{r:.2f}" fill="{PALETTE["kin"]}" fill-opacity="{op:.3f}"/>'
        )
    return "\n    ".join(parts)


def seigaiha_paths(x0, y0, x1, y1, period=64, color=None, width=1.75, opacity=0.35) -> str:
    color = color or PALETTE["shu"]
    paths = []
    p = period
    row_h = p * 0.50
    rows = int((y1 - y0) / row_h) + 3
    cols = int((x1 - x0) / p) + 3
    radii = (0.50 * p, 0.33 * p, 0.16 * p)
    for r in range(rows):
        oy = y0 + r * row_h
        ox = x0 + (0.50 * p if r % 2 else 0)
        for c in range(cols):
            cx = ox + c * p
            cy = oy
            for rad in radii:
                # upper semicircle
                paths.append(
                    f'M {cx - rad:.2f},{cy:.2f} A {rad:.2f},{rad:.2f} 0 0 1 {cx + rad:.2f},{cy:.2f}'
                )
    d = " ".join(paths)
    return (
        f'<path d="{d}" fill="none" stroke="{color}" stroke-width="{width}" '
        f'stroke-opacity="{opacity}" stroke-linecap="butt"/>'
    )


def asanoha_paths(x0, y0, x1, y1, size=42, color=None, width=1.5, opacity=0.28) -> str:
    color = color or PALETTE["ink"]
    # pointy-top hex grid
    w = size
    h = size * math.sqrt(3) / 2
    paths = []
    row = 0
    y = y0 - h
    while y < y1 + h:
        x = x0 - w + (0 if row % 2 == 0 else w * 0.75)
        while x < x1 + w:
            cx, cy = x + w / 2, y + h
            verts = []
            for k in range(6):
                ang = math.radians(30 + k * 60)
                verts.append((cx + (w / 2) * math.cos(ang), cy + (w / 2) * math.sin(ang)))
            # center to vertices
            for vx, vy in verts:
                paths.append(f'M {cx:.2f},{cy:.2f} L {vx:.2f},{vy:.2f}')
            # hex outline
            cmds = [f'M {verts[0][0]:.2f},{verts[0][1]:.2f}']
            for vx, vy in verts[1:]:
                cmds.append(f'L {vx:.2f},{vy:.2f}')
            cmds.append('Z')
            paths.append(" ".join(cmds))
            x += w * 1.5
        y += h
        row += 1
    d = " ".join(paths)
    return (
        f'<path d="{d}" fill="none" stroke="{color}" stroke-width="{width}" '
        f'stroke-opacity="{opacity}"/>'
    )


def karakusa_frame(inset=0, band=56, color=None, vine_color=None) -> str:
    """Original S-curve vine around the frame band. Not a tracing of any artwork."""
    color = color or PALETTE["shu_dark"]
    vine_color = vine_color or PALETTE["paper_2"]
    x0, y0 = inset, inset
    x1, y1 = W - inset, H - inset
    # outer rect fill as a frame ring
    inner_x0, inner_y0 = x0 + band, y0 + band
    inner_x1, inner_y1 = x1 - band, y1 - band
    ring = (
        f'<path fill="{color}" fill-rule="evenodd" d="'
        f'M {x0},{y0} H {x1} V {y1} H {x0} Z '
        f'M {inner_x0},{inner_y0} H {inner_x1} V {inner_y1} H {inner_x0} Z"/>'
    )
    # center line of the band
    mid = band / 2
    period = 108
    path_parts = []
    leaf_parts = []

    def side_points(axis: str, const: float, start: float, end: float, inward: str):
        pts = []
        t = start + period * 0.25
        while t < end - period * 0.15:
            pts.append(t)
            t += period
        return pts

    def vine_segment(x_a, y_a, x_b, y_b, nx, ny):
        # S curve with mid bulge toward the inward normal (nx, ny)
        mx, my = (x_a + x_b) / 2, (y_a + y_b) / 2
        amp = 9
        c1x, c1y = x_a + (x_b - x_a) * 0.28 + nx * amp, y_a + (y_b - y_a) * 0.28 + ny * amp
        c2x, c2y = x_a + (x_b - x_a) * 0.72 - nx * amp, y_a + (y_b - y_a) * 0.72 - ny * amp
        path_parts.append(
            f'M {x_a:.2f},{y_a:.2f} C {c1x:.2f},{c1y:.2f} {c2x:.2f},{c2y:.2f} {x_b:.2f},{y_b:.2f}'
        )
        # a small scroll leaf at mid
        lx, ly = mx + nx * 14, my + ny * 14
        leaf_parts.append(
            f'M {mx:.2f},{my:.2f} Q {mx + nx * 10 + (y_b-y_a)*0.04:.2f},{my + ny * 10 - (x_b-x_a)*0.04:.2f} {lx:.2f},{ly:.2f}'
        )

    # top edge, left to right, inward is down
    y = y0 + mid
    xs = [x0 + mid] + side_points("h", y, x0 + mid, x1 - mid, "down") + [x1 - mid]
    for a, b in zip(xs, xs[1:]):
        vine_segment(a, y, b, y, 0, 1)
    # right edge, top to bottom, inward is left
    x = x1 - mid
    ys = [y0 + mid] + side_points("v", x, y0 + mid, y1 - mid, "left") + [y1 - mid]
    for a, b in zip(ys, ys[1:]):
        vine_segment(x, a, x, b, -1, 0)
    # bottom edge, right to left
    y = y1 - mid
    xs = [x1 - mid] + list(reversed(side_points("h", y, x0 + mid, x1 - mid, "up"))) + [x0 + mid]
    for a, b in zip(xs, xs[1:]):
        vine_segment(a, y, b, y, 0, -1)
    # left edge, bottom to top
    x = x0 + mid
    ys = [y1 - mid] + list(reversed(side_points("v", x, y0 + mid, y1 - mid, "right"))) + [y0 + mid]
    for a, b in zip(ys, ys[1:]):
        vine_segment(x, a, x, b, 1, 0)

    vines = f'<path d="{" ".join(path_parts)}" fill="none" stroke="{vine_color}" stroke-width="3.5" stroke-linecap="round"/>'
    leaves = f'<path d="{" ".join(leaf_parts)}" fill="none" stroke="{vine_color}" stroke-width="2.25" stroke-linecap="round"/>'
    # paper lip + ink line
    lip = 9
    lip_rect = (
        f'<rect x="{inner_x0}" y="{inner_y0}" width="{inner_x1-inner_x0}" height="{inner_y1-inner_y0}" '
        f'fill="none" stroke="{PALETTE["paper"]}" stroke-width="{lip * 2}"/>'
    )
    ink_line = (
        f'<rect x="{inner_x0 + lip}" y="{inner_y0 + lip}" width="{inner_x1-inner_x0 - 2*lip}" '
        f'height="{inner_y1-inner_y0 - 2*lip}" fill="none" stroke="{PALETTE["ink"]}" stroke-width="1.5"/>'
    )
    return "\n    ".join([ring, vines, leaves, lip_rect, ink_line])


def double_rule(inset=48) -> str:
    outer = (
        f'<rect x="{inset}" y="{inset}" width="{W-2*inset}" height="{H-2*inset}" '
        f'fill="none" stroke="{PALETTE["ink"]}" stroke-width="2"/>'
    )
    inner_i = inset + 9
    inner = (
        f'<rect x="{inner_i}" y="{inner_i}" width="{W-2*inner_i}" height="{H-2*inner_i}" '
        f'fill="none" stroke="{PALETTE["ink_2"]}" stroke-width="1.25"/>'
    )
    return outer + "\n    " + inner


def seal(cx, cy, char, diameter=112, rotate=-18, color=None) -> str:
    color = color or PALETTE["shu"]
    r = diameter / 2
    fs = diameter * 0.46
    return f'''<g transform="translate({cx},{cy}) rotate({rotate})">
      <circle r="{r}" fill="none" stroke="{color}" stroke-width="3"/>
      <circle r="{r - 8}" fill="none" stroke="{color}" stroke-width="1.25"/>
      <text text-anchor="middle" dominant-baseline="central" font-family="{FONT}"
            font-weight="900" font-size="{fs:.1f}" fill="{color}" letter-spacing="-0.08em">{char}</text>
    </g>'''


def vertical_text(x, y_top, text, size, weight=900, fill=None, tracking=0.04):
    fill = fill or PALETTE["ink"]
    gap = size * (1 + tracking)
    parts = []
    for i, ch in enumerate(text):
        cy = y_top + i * gap + size * 0.8
        parts.append(
            f'<text x="{x}" y="{cy}" text-anchor="middle" font-family="{FONT}" '
            f'font-weight="{weight}" font-size="{size}" fill="{fill}">{ch}</text>'
        )
    return "\n    ".join(parts)


def wrap_svg(body: str, title: str) -> str:
    return f'''<?xml version="1.0" encoding="UTF-8"?>
<svg xmlns="http://www.w3.org/2000/svg" width="{W}" height="{H}" viewBox="0 0 {W} {H}" role="img" aria-labelledby="title desc">
  <title id="title">{title}</title>
  <desc id="desc">Original typographic and geometric specimen for the showa-print-layer skill. No third-party artwork.</desc>
  {paper_filter_xml()}
  {body}
</svg>
'''


def specimen_typographic_card() -> str:
    fiber_bg = f'<rect width="{W}" height="{H}" fill="{PALETTE["paper"]}" filter="url(#paperFiber)"/>'
    flecks = gold_flecks()
    pattern = seigaiha_paths(0, 0, W, H, period=68, opacity=0.22)
    # two column rules around vertical title
    axis = 960
    rule_gap = 22 + 200 / 2  # 18-28 from glyph edge; 200px type, use 24 from edge -> axis +/- (100+24)
    half = 100 + 24
    rules = f'''
    <line x1="{axis - half}" y1="168" x2="{axis - half}" y2="930" stroke="{PALETTE["shu"]}" stroke-width="2.5"/>
    <line x1="{axis + half}" y1="168" x2="{axis + half}" y2="930" stroke="{PALETTE["shu"]}" stroke-width="2.5"/>
    '''
    # prefix top-left
    prefix = (
        f'<text x="112" y="164" font-family="{FONT}" font-weight="600" font-size="36" '
        f'fill="{PALETTE["ink"]}" letter-spacing="0.08em">【述・】</text>'
    )
    title = vertical_text(axis, 300, "因果", 200, 900, PALETTE["ink"], 0.04)
    caption = (
        f'<text x="112" y="1008" font-family="{FONT}" font-weight="400" font-size="28" '
        f'fill="{PALETTE["ink_2"]}" letter-spacing="0.62em">昭和图形  样张〇一</text>'
    )
    mark = (
        f'<g transform="translate(1700,96)">'
        f'<rect x="0" y="0" width="152" height="30" fill="{PALETTE["shu"]}"/>'
        f'<text x="76" y="22" text-anchor="middle" font-family="{FONT}" font-weight="600" '
        f'font-size="18" fill="{PALETTE["paper_white"]}" letter-spacing="0.22em">全色印刷</text></g>'
    )
    s = seal(1688, 900, "辨", 112, -18)
    body = "\n    ".join([fiber_bg, pattern, flecks, rules, prefix, title, caption, mark, s])
    return wrap_svg(body, "样张〇一 · 竖排栏与印章")


def specimen_pattern_ground() -> str:
    fiber_bg = f'<rect width="{W}" height="{H}" fill="{PALETTE["paper"]}" filter="url(#paperFiber)"/>'
    flecks = gold_flecks(48)
    pattern = seigaiha_paths(-20, -20, W + 20, H + 20, period=64, opacity=0.32, width=1.8)
    frame = double_rule(48)
    # cartouche for the diagram
    cx, cy = 960, 560
    card_w, card_h = 920, 620
    x = cx - card_w / 2
    y = cy - card_h / 2
    cartouche = (
        f'<rect x="{x}" y="{y}" width="{card_w}" height="{card_h}" fill="{PALETTE["paper_white"]}" '
        f'stroke="{PALETTE["ink"]}" stroke-width="2"/>'
    )
    heading = (
        f'<text x="{cx}" y="{y + 88}" text-anchor="middle" font-family="{FONT}" font-weight="900" '
        f'font-size="72" fill="{PALETTE["ink"]}" letter-spacing="-0.05em">对照</text>'
    )
    # geometric balance scale: fulcrum below the beam, two hanging pans
    by = y + 210
    scale = f'''
    <g fill="none" stroke="{PALETTE["ink"]}" stroke-width="3" stroke-linecap="square">
      <polygon points="{cx},{by} {cx - 22},{by + 48} {cx + 22},{by + 48}" fill="{PALETTE["ink"]}" stroke="none"/>
      <line x1="{cx}" y1="{by + 48}" x2="{cx}" y2="{by + 108}"/>
      <line x1="{cx - 44}" y1="{by + 108}" x2="{cx + 44}" y2="{by + 108}"/>
      <line x1="{cx - 280}" y1="{by}" x2="{cx + 280}" y2="{by}"/>
      <line x1="{cx - 170}" y1="{by}" x2="{cx - 170}" y2="{by + 36}"/>
      <line x1="{cx + 170}" y1="{by}" x2="{cx + 170}" y2="{by + 36}"/>
      <rect x="{cx - 250}" y="{by + 36}" width="160" height="100" fill="{PALETTE["paper"]}" stroke="{PALETTE["shu"]}" stroke-width="2.5"/>
      <rect x="{cx + 90}" y="{by + 36}" width="160" height="100" fill="{PALETTE["paper"]}" stroke="{PALETTE["ink"]}" stroke-width="2.5"/>
    </g>
    <text x="{cx - 170}" y="{by + 100}" text-anchor="middle" font-family="{FONT}" font-weight="700" font-size="36" fill="{PALETTE["shu"]}">观测</text>
    <text x="{cx + 170}" y="{by + 100}" text-anchor="middle" font-family="{FONT}" font-weight="700" font-size="36" fill="{PALETTE["ink"]}">推断</text>
    <line x1="{cx - 200}" y1="{y + 500}" x2="{cx + 200}" y2="{y + 500}" stroke="{PALETTE["shu"]}" stroke-width="2.5"/>
    <text x="{cx}" y="{y + 560}" text-anchor="middle" font-family="{FONT}" font-weight="500" font-size="32" fill="{PALETTE["ink"]}" letter-spacing="0.04em">两端同在一张纸上，不靠景深分开</text>
    '''
    kicker = (
        f'<text x="80" y="100" font-family="{FONT}" font-weight="600" font-size="36" '
        f'fill="{PALETTE["ink"]}" letter-spacing="0.08em">【辨・】</text>'
    )
    caption = (
        f'<text x="80" y="1036" font-family="{FONT}" font-weight="400" font-size="20" '
        f'fill="{PALETTE["ink_2"]}" letter-spacing="0.18em">昭和图形  样张〇二  青海波为地，图解钉死</text>'
    )
    body = "\n    ".join([fiber_bg, pattern, flecks, cartouche, heading, scale, frame, kicker, caption])
    return wrap_svg(body, "样张〇二 · 纹样地与天平图解")


def specimen_color_field() -> str:
    bg = f'<rect width="{W}" height="{H}" fill="{PALETTE["shu"]}"/>'
    # no fiber on a hard color-cut, or very slight? Spec says color cut is flat. Keep flat.
    glyph = (
        f'<text x="960" y="540" text-anchor="middle" dominant-baseline="central" font-family="{FONT}" font-weight="900" '
        f'font-size="320" fill="{PALETTE["paper_white"]}" letter-spacing="-0.07em">非</text>'
    )
    # glyph height ~320 is about 30% of 1080, within 18-32%
    caption = (
        f'<text x="960" y="760" text-anchor="middle" font-family="{FONT}" font-weight="400" '
        f'font-size="28" fill="{PALETTE["paper_white"]}" letter-spacing="0.62em">样张〇三</text>'
    )
    body = "\n    ".join([bg, glyph, caption])
    return wrap_svg(body, "样张〇三 · 朱红切断场")


def specimen_mounted_diagram() -> str:
    fiber_bg = f'<rect width="{W}" height="{H}" fill="{PALETTE["paper_2"]}" filter="url(#paperFiber)"/>'
    flecks = gold_flecks(40)
    # asanoha inside the mount
    inner = 56 + 9 + 1
    clip = f'<clipPath id="innerMount"><rect x="{inner}" y="{inner}" width="{W-2*inner}" height="{H-2*inner}"/></clipPath>'
    pattern = f'<g clip-path="url(#innerMount)">{asanoha_paths(inner, inner, W-inner, H-inner, size=44, color=PALETTE["ink"], opacity=0.22)}</g>'
    # three process plates
    labels = [("因", "条件"), ("变", "过程"), ("果", "可见结果")]
    plates = []
    total_w = 3 * 280 + 2 * 80
    x0 = (W - total_w) / 2
    y0 = 400
    for i, (big, small) in enumerate(labels):
        x = x0 + i * (280 + 80)
        plates.append(
            f'<rect x="{x}" y="{y0}" width="280" height="280" fill="{PALETTE["paper_white"]}" '
            f'stroke="{PALETTE["ink"]}" stroke-width="2"/>'
        )
        plates.append(
            f'<text x="{x + 140}" y="{y0 + 168}" text-anchor="middle" font-family="{FONT}" '
            f'font-weight="900" font-size="120" fill="{PALETTE["ink"]}" letter-spacing="-0.07em">{big}</text>'
        )
        plates.append(
            f'<text x="{x + 140}" y="{y0 + 232}" text-anchor="middle" font-family="{FONT}" '
            f'font-weight="500" font-size="24" fill="{PALETTE["ink_2"]}" letter-spacing="0.18em">{small}</text>'
        )
        if i < 2:
            ax = x + 280 + 16
            plates.append(
                f'<path d="M {ax},{y0 + 140} H {ax + 48} M {ax + 48},{y0 + 140} L {ax + 36},{y0 + 128} M {ax + 48},{y0 + 140} L {ax + 36},{y0 + 152}" '
                f'fill="none" stroke="{PALETTE["shu"]}" stroke-width="3" stroke-linecap="square"/>'
            )
    kicker = (
        f'<text x="{inner + 48}" y="200" font-family="{FONT}" font-weight="600" font-size="36" '
        f'fill="{PALETTE["ink"]}" letter-spacing="0.08em">【结・】</text>'
    )
    heading = (
        f'<text x="{inner + 48}" y="300" font-family="{FONT}" font-weight="900" font-size="96" '
        f'fill="{PALETTE["ink"]}" letter-spacing="-0.06em">三步</text>'
    )
    caption = (
        f'<text x="{inner + 48}" y="{H - inner - 36}" font-family="{FONT}" font-weight="400" font-size="20" '
        f'fill="{PALETTE["ink_2"]}" letter-spacing="0.18em">昭和图形  样张〇四  表具装裱 · 麻叶为地</text>'
    )
    s = seal(W - inner - 90, H - inner - 90, "注", 120, -18)
    frame = karakusa_frame(0, 56)
    defs_extra = f"<defs>{clip[0:] if False else ''}</defs>"
    # clip already includes clipPath tag; insert into body after main defs is tricky.
    # We'll inject clip path next to filter by putting it in body as extra defs.
    extra_defs = f"<defs>{clip}</defs>"
    body = "\n    ".join(
        [extra_defs, fiber_bg, pattern, flecks, kicker, heading, "\n    ".join(plates), caption, s, frame]
    )
    return wrap_svg(body, "样张〇四 · 纹样表具与三步图解")


SPECIMENS = {
    "typographic-card.svg": specimen_typographic_card,
    "pattern-ground.svg": specimen_pattern_ground,
    "color-field-cut.svg": specimen_color_field,
    "mounted-diagram.svg": specimen_mounted_diagram,
}


def main():
    parser = argparse.ArgumentParser(description=__doc__)
    parser.add_argument("--out", type=Path, default=Path(__file__).resolve().parents[1] / "examples")
    args = parser.parse_args()
    args.out.mkdir(parents=True, exist_ok=True)
    for name, fn in SPECIMENS.items():
        path = args.out / name
        path.write_text(fn(), encoding="utf-8")
        print(f"wrote {path}")


if __name__ == "__main__":
    main()
