"""Generate the tree's mastery badges as SVG: dark-fantasy gilded seals.
Original emblems (no game assets). Tiers: stone, iron, bronze, gold, radiant.
Usage: python3 tools/badges.py OUTDIR   -> OUTDIR/<emblem>-<tier>.svg + sheet.svg"""
import math, sys, os

METAL = {   # highlight, mid, shadow, glow
    "stone":   ("#a8a197", "#5f5a52", "#26231f", None),
    "iron":    ("#e4e8ea", "#80878e", "#2a2e33", None),
    "bronze":  ("#f6c992", "#ad6c31", "#43260c", "#c98a46"),
    "gold":    ("#fff4c2", "#d6a334", "#5a390a", "#f0c24e"),
    "radiant": ("#fffdf0", "#f3cc55", "#7a4d0b", "#ffe08a"),
}
TIERS = list(METAL)

def _rect(cx, cy, w, h, deg):
    """Polygon path for a w×h rectangle centred at cx,cy, rotated by deg."""
    a = math.radians(deg); c, s = math.cos(a), math.sin(a)
    pts = [(-w/2, -h/2), (w/2, -h/2), (w/2, h/2), (-w/2, h/2)]
    return "M" + " L".join(f"{cx + x*c - y*s:.1f} {cy + x*s + y*c:.1f}" for x, y in pts) + " Z"

def _sword(deg):
    """A sword pointing up, rotated about the centre: blade, guard, grip, pommel."""
    a = math.radians(deg); c, s = math.cos(a), math.sin(a)
    at = lambda x, y: (64 + x*c - y*s, 64 + x*s + y*c)
    parts = []
    bx, by = at(0, -8); parts.append(_rect(bx, by, 5.5, 40, deg))           # blade
    tx, ty = at(0, -30); parts.append(_rect(tx, ty, 3.8, 5, deg))           # tip
    gx, gy = at(0, 13); parts.append(_rect(gx, gy, 17, 3.6, deg))           # guard
    hx, hy = at(0, 19); parts.append(_rect(hx, hy, 3.4, 9, deg))            # grip
    px, py = at(0, 25.5); parts.append(f"M{px+3.3:.1f} {py:.1f} a3.3 3.3 0 1 1 -6.6 0 a3.3 3.3 0 1 1 6.6 0")
    return " ".join(parts)

# Emblems drawn in a 128-box, centred on 64,64, roughly 44 px tall.
EMBLEMS = {
  # planted greatsword: the neutral stance
  "standing": ("fill", "M61 33 h6 v9 h11 l3 3.5 -3 3.5 h-11 v24 l-3 13 -3 -13 v-24 h-11 l-3 -3.5 3 -3.5 h11 z M64 24 l4.5 4.5 -4.5 4.5 -4.5 -4.5 z"),
  # crown of three spires on a band: mount
  "mount":    ("fill", "M42 80 h44 v-6 h-44 z M43 72 h42 l4 -22 -11 10 -6 -18 -8 15 -8 -15 -6 18 -11 -10 z M46 47 a3 3 0 1 1 .01 0 M64 36 a3 3 0 1 1 .01 0 M82 47 a3 3 0 1 1 .01 0"),
  # anvil: crushing top pressure, side control
  "side":     ("fill", "M40 50 h34 c6 0 12 -3 16 -6 c-1 7 -7 12 -14 13 v5 c0 4 -4 7 -8 8 v6 h10 v6 h-36 v-6 h10 v-6 c-4 -1 -8 -4 -8 -8 v-5 h-6 z"),
  # coiled serpent: the back, hooks in
  "back":     ("stroke", "M60 86 c-12 -1 -19 -10 -19 -21 c0 -12 9 -21 21 -21 c11 0 18 8 18 17 c0 9 -7 15 -15 15 c-7 0 -12 -5 -12 -11 c0 -5 4 -9 9 -9"),
  # heater shield with a boss: guard
  "guard":    ("fill", "M64 34 l22 7 v14 c0 15 -9 26 -22 32 c-13 -6 -22 -17 -22 -32 v-14 z M64 50 a7 7 0 1 0 .01 0"),
  # crossed swords: the finish (submissions end here)
  "finish":   ("fill", _sword(-38) + " " + _sword(38)),
  # carved rune stone: any position outside the six families
  "rune":     ("fill", "M64 32 l19 32 -19 32 -19 -32 z M64 45 v38 M54 56 l10 8 10 -8 M56 72 l8 -6 8 6"),
  # shield split by a crack, right half fallen: half guard
  "half":     ("fill", "M62 34 l-20 6.5 v14.5 c0 15 8 26 20 32 l-4 -10 5 -7 -5 -8 5 -8 -4 -9 z M70 37 l17 5 v13 c0 12 -6 21 -15 27 l3 -9 -5 -7 5 -8 -5 -7 z"),
}

def esc_id(*a): return "-".join(a)

def badge(emblem, tier, size=128, uid=None):
    hi, mid, lo, glow = METAL[tier]
    uid = uid or esc_id(emblem, tier)
    kind, d = EMBLEMS[emblem]
    cx = cy = 64
    g = []
    g.append(f'''<defs>
  <linearGradient id="m-{uid}" x1="0.15" y1="0" x2="0.85" y2="1"><stop offset="0" stop-color="{hi}"/><stop offset=".45" stop-color="{mid}"/><stop offset=".55" stop-color="{mid}"/><stop offset="1" stop-color="{lo}"/></linearGradient>
  <linearGradient id="r-{uid}" x1="0.85" y1="1" x2="0.15" y2="0"><stop offset="0" stop-color="{hi}"/><stop offset=".5" stop-color="{mid}"/><stop offset="1" stop-color="{lo}"/></linearGradient>
  <radialGradient id="f-{uid}" cx=".5" cy=".42" r=".6"><stop offset="0" stop-color="#2c241a"/><stop offset=".7" stop-color="#15110c"/><stop offset="1" stop-color="#080605"/></radialGradient>
  <radialGradient id="h-{uid}" cx=".5" cy=".5" r=".5"><stop offset="0" stop-color="{glow or '#000'}" stop-opacity="{.75 if tier=='radiant' else .45}"/><stop offset="1" stop-color="{glow or '#000'}" stop-opacity="0"/></radialGradient>
  <filter id="s-{uid}" x="-30%" y="-30%" width="160%" height="160%"><feGaussianBlur stdDeviation="2.2"/></filter>
  <filter id="n-{uid}"><feTurbulence type="fractalNoise" baseFrequency="1.1" numOctaves="2" seed="7"/><feColorMatrix values="0 0 0 0 0  0 0 0 0 0  0 0 0 0 0  0 0 0 .35 0"/><feComposite in2="SourceGraphic" operator="in"/></filter>
</defs>''')
    # drop shadow
    g.append(f'<circle cx="{cx}" cy="{cy+3}" r="59" fill="#000" opacity=".55" filter="url(#s-{uid})"/>')
    # thorns between the studs
    for k in range(8):
        a = math.radians(22.5 + k * 45)
        tip = (cx + 63 * math.sin(a), cy - 63 * math.cos(a))
        l = (cx + 54 * math.sin(a - .09), cy - 54 * math.cos(a - .09))
        r = (cx + 54 * math.sin(a + .09), cy - 54 * math.cos(a + .09))
        g.append(f'<path d="M{l[0]:.1f} {l[1]:.1f} L{tip[0]:.1f} {tip[1]:.1f} L{r[0]:.1f} {r[1]:.1f} Z" fill="url(#m-{uid})" stroke="{lo}" stroke-width=".8"/>')
    # outer ring (bevel: light top-left, dark bottom-right) and inner groove
    g.append(f'<circle cx="{cx}" cy="{cy}" r="56" fill="url(#m-{uid})"/>')
    g.append(f'<circle cx="{cx}" cy="{cy}" r="56" fill="none" stroke="{lo}" stroke-width="1"/>')
    for k in range(48):
        a = math.radians(k * 7.5)
        if k % 12 == 0: continue
        g.append(f'<line x1="{cx + 51.5*math.sin(a):.1f}" y1="{cy - 51.5*math.cos(a):.1f}" x2="{cx + 55*math.sin(a):.1f}" y2="{cy - 55*math.cos(a):.1f}" stroke="{lo}" stroke-width=".8" opacity=".55"/>')
    g.append(f'<circle cx="{cx}" cy="{cy}" r="50.5" fill="url(#r-{uid})"/>')
    # four diamond studs
    for k in range(4):
        a = math.radians(k * 90)
        x, y = cx + 53.2 * math.sin(a), cy - 53.2 * math.cos(a)
        g.append(f'<path d="M{x:.1f} {y-4.2:.1f} l3.2 4.2 -3.2 4.2 -3.2 -4.2 z" fill="{hi}" stroke="{lo}" stroke-width=".8" transform="rotate({k*90} {x:.1f} {y:.1f})"/>')
    # field: dark stone with grain
    g.append(f'<circle cx="{cx}" cy="{cy}" r="47.5" fill="url(#f-{uid})" stroke="{lo}" stroke-width="1.4"/>')
    g.append(f'<circle cx="{cx}" cy="{cy}" r="47.5" fill="#fff" filter="url(#n-{uid})" opacity=".5"/>')
    g.append(f'<circle cx="{cx}" cy="{cy}" r="44.5" fill="none" stroke="{mid}" stroke-width=".6" opacity=".55" stroke-dasharray="1.2 2.6"/>')
    # radiance
    if glow:
        g.append(f'<circle cx="{cx}" cy="{cy}" r="42" fill="url(#h-{uid})"/>')
    if tier == "radiant":
        for k in range(32):
            a = math.radians(k * 360 / 32)
            r1, r2 = 23, (44 if k % 2 == 0 else 37)
            g.append(f'<line x1="{cx + r1*math.sin(a):.1f}" y1="{cy - r1*math.cos(a):.1f}" x2="{cx + r2*math.sin(a):.1f}" y2="{cy - r2*math.cos(a):.1f}" stroke="{hi}" stroke-width="{1.1 if k%2==0 else .7}" opacity=".55"/>')
    # emblem: shadow, metal, edge (scaled up around the centre)
    g.append('<g transform="translate(64 64) scale(1.22) translate(-64 -64)">')
    if tier == "stone":     # locked: engraved, not cast
        paint = (f'fill="#0c0a08" stroke="#4a443c" stroke-width="1.3"' if kind == "fill"
                 else f'fill="none" stroke="#2a2620" stroke-width="7" stroke-linecap="round"')
        g.append(f'<path d="{d}" {paint} fill-rule="evenodd" opacity=".9"/>')
        if kind == "stroke":
            g.append(f'<path d="{d}" fill="none" stroke="#4a443c" stroke-width="1.2" stroke-linecap="round"/>')
    else:
        if kind == "fill":
            g.append(f'<path d="{d}" fill="#000" opacity=".7" transform="translate(0 2.2)" filter="url(#s-{uid})" fill-rule="evenodd"/>')
            g.append(f'<path d="{d}" fill="url(#m-{uid})" stroke="{lo}" stroke-width="1.1" fill-rule="{"nonzero" if emblem == "finish" else "evenodd"}" stroke-linejoin="round"/>')
        else:
            g.append(f'<path d="{d}" fill="none" stroke="#000" stroke-width="8" stroke-linecap="round" opacity=".6" transform="translate(0 2.2)" filter="url(#s-{uid})"/>')
            g.append(f'<path d="{d}" fill="none" stroke="{lo}" stroke-width="8" stroke-linecap="round"/>')
            g.append(f'<path d="{d}" fill="none" stroke="url(#m-{uid})" stroke-width="6" stroke-linecap="round"/>')
    if kind == "stroke":   # serpent head over the open end of the coil, with a forked tongue
        g.append(f'<path d="M47 86 l-5 -2.5 M47 86 l-5 2.5" stroke="#b8442c" stroke-width="1.4" stroke-linecap="round" opacity="{.35 if tier=="stone" else 1}"/>')
        g.append(f'<path d="M62 81 c-5 -.5 -11 1.5 -15 5 c4 3.5 10 5.5 15 5 c2 -1.5 2 -8.5 0 -10 z" fill="{"#2a2620" if tier=="stone" else f"url(#m-{uid})"}" stroke="{lo}" stroke-width="1.1" stroke-linejoin="round"/>')
        g.append(f'<circle cx="54.5" cy="84.6" r="1.1" fill="{lo}"/>')
    g.append("</g>")
    return f'<svg xmlns="http://www.w3.org/2000/svg" width="{size}" height="{size}" viewBox="-2 -2 132 132">' + "".join(g) + "</svg>"

def sheet(path):
    cols, rows, cell = len(TIERS), len(EMBLEMS), 150
    W, H = 150 + cols * cell, 60 + rows * cell
    out = [f'<svg xmlns="http://www.w3.org/2000/svg" width="{W}" height="{H}"><rect width="100%" height="100%" fill="#120f0b"/>']
    for j, t in enumerate(TIERS):
        out.append(f'<text x="{150 + j*cell + cell/2}" y="38" fill="#cbb98f" font-family="serif" font-size="18" text-anchor="middle">{t}</text>')
    for i, e in enumerate(EMBLEMS):
        out.append(f'<text x="20" y="{60 + i*cell + cell/2 + 6}" fill="#cbb98f" font-family="serif" font-size="18">{e}</text>')
        for j, t in enumerate(TIERS):
            b = badge(e, t, 128).replace('<svg xmlns="http://www.w3.org/2000/svg"', f'<svg x="{150 + j*cell + 11}" y="{60 + i*cell + 11}"', 1)
            out.append(b)
    out.append("</svg>")
    open(path, "w").write("".join(out))

if __name__ == "__main__":
    od = sys.argv[1] if len(sys.argv) > 1 else "."
    os.makedirs(od, exist_ok=True)
    for e in EMBLEMS:
        for t in TIERS:
            open(os.path.join(od, f"{e}-{t}.svg"), "w").write(badge(e, t))
    sheet(os.path.join(od, "sheet.svg"))
    print("ok", len(EMBLEMS) * len(TIERS), "badges")
