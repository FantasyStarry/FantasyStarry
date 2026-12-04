# -*- coding: utf-8 -*-
"""生成 GitHub 主页英雄图（明/暗两版）。运行：python scripts/build-hero.py"""
import math
import random
from pathlib import Path

ROOT = Path(__file__).resolve().parent.parent
OUT = ROOT / "assets"
OUT.mkdir(exist_ok=True)

W, H = 1200, 360
CJK = "'Noto Sans SC','PingFang SC','Hiragino Sans GB','Microsoft YaHei','Segoe UI',sans-serif"
MONO = "'JetBrains Mono','SFMono-Regular','Cascadia Code','Consolas',monospace"

PALETTES = {
    "dark": dict(
        bg0="#05070F", bg1="#0A0F22", bg2="#0D1430",
        neb1="#2B3A8F", neb2="#0D4A5C",
        star="#FFFFFF", star_warm="#FFD9A0",
        ink="#F2F5FF", ink_soft="#C3CBEA", muted="#8C96BE",
        accent0="#8B9BFF", accent1="#63E6F0",
        ring="#5A6BB0", seal="#C8483B", grain=0.055,
    ),
    "light": dict(
        bg0="#FBFBFE", bg1="#F3F5FD", bg2="#EDF1FB",
        neb1="#C9D3FF", neb2="#CFEFF6",
        star="#3A4570", star_warm="#A9823F",
        ink="#0B1020", ink_soft="#2E3557", muted="#5F688A",
        accent0="#4E5FD6", accent1="#0E9FB5",
        ring="#A9B4DC", seal="#C8483B", grain=0.035,
    ),
}

def stars(rng, p, n=150):
    if p["ink"] == "#0B1020":
        n = 108
    out = []
    for _ in range(n):
        x = rng.uniform(0, W)
        y = rng.uniform(0, H)
        r = rng.choice([0.6, 0.7, 0.9, 1.1, 1.4, 1.8, 2.2])
        o = rng.uniform(0.18, 0.95)
        if p["ink"] == "#0B1020":
            r = min(r, 1.4)
            o = rng.uniform(0.10, 0.32)
        # 右上星云更密更亮
        if x > 700 and y < 260:
            o = min(1.0, o + 0.18)
        out.append(f'<circle cx="{x:.1f}" cy="{y:.1f}" r="{r}" fill="{p["star"]}" opacity="{o:.2f}"/>')
    # 几颗暖色星
    for (x, y, r, o) in [(268, 78, 1.6, 0.85), (1045, 96, 1.9, 0.9), (1150, 210, 1.4, 0.7), (512, 300, 1.3, 0.6)]:
        out.append(f'<circle cx="{x}" cy="{y}" r="{r}" fill="{p["star_warm"]}" opacity="{o}"/>')
    return "\n    ".join(out)

def sparkle(x, y, s, color, opacity=1):
    return (f'<path d="M{x} {y-s} C{x+s*0.12} {y-s*0.12} {x+s*0.12} {y-s*0.12} {x+s} {y} '
            f'C{x+s*0.12} {y+s*0.12} {x+s*0.12} {y+s*0.12} {x} {y+s} '
            f'C{x-s*0.12} {y+s*0.12} {x-s*0.12} {y+s*0.12} {x-s} {y} '
            f'C{x-s*0.12} {y-s*0.12} {x-s*0.12} {y-s*0.12} {x} {y-s} Z" '
            f'fill="{color}" opacity="{opacity}"/>')

def rings(p):
    cx, cy = 952, 172
    parts = []
    parts.append(f'<circle cx="{cx}" cy="{cy}" r="158" stroke="{p["ring"]}" stroke-opacity="0.28" stroke-width="1"/>')
    parts.append(f'<circle cx="{cx}" cy="{cy}" r="118" stroke="{p["ring"]}" stroke-opacity="0.34" stroke-width="1" stroke-dasharray="2 6"/>')
    parts.append(f'<circle cx="{cx}" cy="{cy}" r="78" stroke="{p["ring"]}" stroke-opacity="0.34" stroke-width="1"/>')
    # 渐变弧
    parts.append(f'<circle cx="{cx}" cy="{cy}" r="158" stroke="url(#accent)" stroke-width="1.6" '
                 f'stroke-linecap="round" stroke-dasharray="250 745" transform="rotate(-38 {cx} {cy})" opacity="0.9"/>')
    parts.append(f'<circle cx="{cx}" cy="{cy}" r="118" stroke="url(#accent)" stroke-width="1.2" '
                 f'stroke-linecap="round" stroke-dasharray="90 650" transform="rotate(132 {cx} {cy})" opacity="0.55"/>')
    # 轨道上的星点
    for ang, r, s, op in [(12, 158, 3.2, 0.95), (150, 118, 2.2, 0.7), (205, 158, 2.4, 0.75), (300, 78, 1.8, 0.6)]:
        a = math.radians(ang)
        x, y = cx + r * math.cos(a), cy + r * math.sin(a)
        parts.append(f'<circle cx="{x:.1f}" cy="{y:.1f}" r="{s}" fill="{p["accent1"]}" opacity="{op}"/>')
    # 中心星光
    parts.append(f'<circle cx="{cx}" cy="{cy}" r="26" fill="url(#coreglow)"/>')
    parts.append(sparkle(cx, cy, 17, p["star"], 0.95))
    parts.append(sparkle(cx, cy, 7, "#FFFFFF", 1))
    # 星座连线（右侧装饰）
    pts = [(cx + 40, cy - 196), (cx + 168, cy - 150), (cx + 206, cy - 20), (cx + 150, cy + 128)]
    for i in range(len(pts) - 1):
        parts.append(f'<line x1="{pts[i][0]}" y1="{pts[i][1]}" x2="{pts[i+1][0]}" y2="{pts[i+1][1]}" '
                     f'stroke="{p["ring"]}" stroke-opacity="0.45" stroke-width="0.8" stroke-dasharray="3 5"/>')
    for (x, y) in pts:
        parts.append(f'<circle cx="{x}" cy="{y}" r="2.4" fill="{p["accent0"]}" opacity="0.9"/>')
    return "\n    ".join(parts), cx, cy

def seal(p, x, y, size=54):
    return f'''
  <g transform="translate({x} {y}) rotate(-7)">
    <rect width="{size}" height="{size}" rx="7" fill="{p['seal']}" opacity="0.92"/>
    <rect x="4.5" y="4.5" width="{size-9}" height="{size-9}" rx="4" fill="none" stroke="#FFFFFF" stroke-opacity="0.55" stroke-width="1.2"/>
    <text x="{size/2}" y="24" text-anchor="middle" font-family="{CJK}" font-size="20" font-weight="700" fill="#FFFFFF" letter-spacing="0.5">幻想</text>
    <text x="{size/2}" y="46" text-anchor="middle" font-family="{CJK}" font-size="20" font-weight="700" fill="#FFFFFF" letter-spacing="0.5">星辰</text>
  </g>'''

def build(mode):
    p = PALETTES[mode]
    rng = random.Random(20240328)
    ring_svg, cx, cy = rings(p)
    return f'''<svg width="{W}" height="{H}" viewBox="0 0 {W} {H}" fill="none" xmlns="http://www.w3.org/2000/svg" role="img" aria-label="幻想星辰 FantasyStarry · 个人主页">
  <title>幻想星辰 FantasyStarry · 把想法做成工具，把工具做成习惯</title>
  <defs>
    <linearGradient id="bg" x1="0" y1="0" x2="1200" y2="360" gradientUnits="userSpaceOnUse">
      <stop stop-color="{p['bg0']}"/><stop offset="0.55" stop-color="{p['bg1']}"/><stop offset="1" stop-color="{p['bg2']}"/>
    </linearGradient>
    <radialGradient id="neb1" cx="0" cy="0" r="1" gradientUnits="userSpaceOnUse" gradientTransform="translate(905 150) rotate(90) scale(330 420)">
      <stop stop-color="{p['neb1']}" stop-opacity="{'0.55' if mode=='dark' else '0.42'}"/><stop offset="1" stop-color="{p['neb1']}" stop-opacity="0"/>
    </radialGradient>
    <radialGradient id="neb2" cx="0" cy="0" r="1" gradientUnits="userSpaceOnUse" gradientTransform="translate(1130 330) rotate(90) scale(260 300)">
      <stop stop-color="{p['neb2']}" stop-opacity="{'0.5' if mode=='dark' else '0.4'}"/><stop offset="1" stop-color="{p['neb2']}" stop-opacity="0"/>
    </radialGradient>
    <radialGradient id="coreglow" cx="0" cy="0" r="1" gradientUnits="userSpaceOnUse" gradientTransform="translate({cx} {cy}) rotate(90) scale(26)">
      <stop stop-color="{p['accent1']}" stop-opacity="0.55"/><stop offset="1" stop-color="{p['accent1']}" stop-opacity="0"/>
    </radialGradient>
    <linearGradient id="accent" x1="{cx-160}" y1="{cy-160}" x2="{cx+160}" y2="{cy+160}" gradientUnits="userSpaceOnUse">
      <stop stop-color="{p['accent0']}"/><stop offset="1" stop-color="{p['accent1']}"/>
    </linearGradient>
    <linearGradient id="title" x1="90" y1="120" x2="470" y2="200" gradientUnits="userSpaceOnUse">
      <stop stop-color="{p['ink']}"/><stop offset="0.72" stop-color="{p['ink']}"/><stop offset="1" stop-color="{p['accent0']}"/>
    </linearGradient>
    <linearGradient id="rule" x1="0" y1="0" x2="132" y2="0" gradientUnits="userSpaceOnUse">
      <stop stop-color="{p['accent0']}"/><stop offset="1" stop-color="{p['accent1']}" stop-opacity="0"/>
    </linearGradient>
    <filter id="grain" x="0" y="0" width="100%" height="100%">
      <feTurbulence type="fractalNoise" baseFrequency="0.9" numOctaves="3" stitchTiles="stitch" result="n"/>
      <feColorMatrix in="n" type="saturate" values="0"/>
      <feComponentTransfer><feFuncA type="linear" slope="{p['grain']}"/></feComponentTransfer>
    </filter>
  </defs>

  <rect width="{W}" height="{H}" fill="url(#bg)"/>
  <rect width="{W}" height="{H}" fill="url(#neb1)"/>
  <rect width="{W}" height="{H}" fill="url(#neb2)"/>
  <g>
    {stars(rng, p)}
  </g>
  <g>
    {ring_svg}
  </g>

  <g font-family="{CJK}" fill="{p['ink']}">
    <text x="97" y="107" font-size="12" letter-spacing="3.4" fill="{p['accent0']}">你好，我是</text>
    <text x="92" y="188" font-size="78" font-weight="700" letter-spacing="8" fill="url(#title)">幻想星辰</text>
    <text x="96" y="223" font-size="13" font-weight="600" letter-spacing="8.4" fill="{p['muted']}">FANTASY STARRY</text>
    <rect x="96" y="248" width="132" height="1.4" fill="url(#rule)"/>
    <text x="96" y="284" font-size="17.5" font-weight="500" fill="{p['ink_soft']}" letter-spacing="0.6">把想法做成工具，把工具做成习惯。</text>
    <text x="96" y="316" font-size="11.5" letter-spacing="2.2" fill="{p['muted']}">全栈开发 · 嵌入式上位机 · DSH 插件作者 · EST. 2024</text>
  </g>
  {seal(p, 1102, 282)}
  <rect width="{W}" height="{H}" filter="url(#grain)" opacity="1"/>
</svg>
'''

for mode in ("dark", "light"):
    (OUT / f"hero-{mode}.svg").write_text(build(mode), encoding="utf-8")
    print(f"wrote assets/hero-{mode}.svg")