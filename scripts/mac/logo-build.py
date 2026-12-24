# Marca do Ápice: um Λ grosso (o topo) e o acento agudo do "á" acima, à direita: um ponto acima do topo.
import os
from fontTools.ttLib import TTFont
from fontTools.varLib import instancer
from fontTools.pens.svgPathPen import SVGPathPen
from fontTools.pens.transformPen import TransformPen
from fontTools.pens.boundsPen import BoundsPen

# Λ: base y=220, topo em (112,64); pernas de espessura horizontal 52
CHEV = "M22 220L112 64L202 220H150L112 154.18L74 220Z"
# acento: paralelogramo inclinado como a perna esquerda, acima e à direita do topo
ACC = "M150 92L186.37 29H235.37L199 92Z"
SYM = CHEV + ACC

def sym_svg(fill="#000", bg=None, rx=0, pad=0):
    s = 256
    b = f'<rect width="{s}" height="{s}" rx="{rx}" fill="{bg}"/>' if bg else ""
    # centraliza opticamente: caixa da marca x 20..236, y 29..220
    tx, ty = (256 - 213.37) / 2 - 22, (256 - 191) / 2 - 29 - 4
    if pad:
        k = (256 - 2 * pad) / 256
        tr = f'translate({pad} {pad}) scale({k}) translate({tx:.1f} {ty:.1f})'
    else:
        tr = f'translate({tx:.1f} {ty:.1f})'
    return f'<svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 {s} {s}">{b}<path transform="{tr}" fill="{fill}" d="{SYM}"/></svg>'

f = TTFont("/private/tmp/claude-501/s/616480191447/scratchpad/apice/node_modules/@fontsource-variable/geist/files/geist-latin-wght-normal.woff2")
f = instancer.instantiateVariableFont(f, {"wght": 600})
gs = f.getGlyphSet(); cmap = f.getBestCmap(); upm = f["head"].unitsPerEm
def word(text, size, x0, base, track=-0.035):
    sc = size / upm; x = x0; parts = []
    for ch in text:
        g = cmap[ord(ch)]
        pen = SVGPathPen(gs)
        tp = TransformPen(pen, (sc, 0, 0, -sc, x, base))
        gs[g].draw(tp)
        parts.append(pen.getCommands())
        x += gs[g].width * sc + track * size
    return " ".join(parts), x - track * size

W, wend = word("ápice", 170, 0, 0)
wpath = W
def lockup(fill="#000", bg=None):
    # símbolo 256 de altura; palavra com altura-x alinhada à base do Λ
    sym_scale = 0.86
    wx = 256 * sym_scale + 34
    width = int(wx + wend + 12)
    b = f'<rect width="{width}" height="256" fill="{bg}"/>' if bg else ""
    tx, ty = (256 - 213.37) / 2 - 22, (256 - 191) / 2 - 29 - 4
    return width, (f'<svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 {width} 256">{b}'
            f'<path transform="translate(0 18) scale({sym_scale}) translate({tx:.1f} {ty:.1f})" fill="{fill}" d="{SYM}"/>'
            f'<path transform="translate({wx:.1f} 207)" fill="{fill}" d="{wpath}"/></svg>')

os.makedirs("out", exist_ok=True)
open("out/apice-simbolo.svg", "w").write(sym_svg())
open("out/apice-simbolo-branco.svg", "w").write(sym_svg("#fff"))
open("out/apice-icone.svg", "w").write(sym_svg("#fff", "#000", 56, 34))
w, l = lockup(); open("out/apice-logo.svg", "w").write(l)
w, l = lockup("#ededed"); open("out/apice-logo-escuro.svg", "w").write(l)
_, l = lockup("#000"); 
open("out/apice-wordmark.svg", "w").write(f'<svg xmlns="http://www.w3.org/2000/svg" viewBox="0 -150 {int(wend)+8} 200"><path fill="#000" d="{wpath}"/></svg>')
import json; json.dump({"SYM": SYM, "W": wpath, "wend": wend, "lockup_w": w}, open("paths.json", "w"))
print("ok", w)
