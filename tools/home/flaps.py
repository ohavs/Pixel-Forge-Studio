"""A split-flap board, built and photographed: a metal housing, leaves of moulded plastic with a slit in the middle and an axle on each side.
The board is photographed blank; the app prints the letters and lays the slit over them again.
usage: flaps.py quick|full <out> [colour ...]"""
import sys, os, json
sys.path.insert(0, os.path.join(os.path.dirname(os.path.abspath(__file__)), '../lux'))
from parts import *

#             leaf        letters         housing
COLOURS = [dict(n='Terminal', leaf='#17181a', ink='#f3f1ea', body='#8d9096'), dict(n='Gate', leaf='#17181a', ink='#ffc629', body='#4a4c52'), dict(n='Studio', leaf='#efece4', ink='#17181a', body='#d9d6cf'), dict(n='Lounge', leaf='#173a30', ink='#f4e6c4', body='#d9b98c')]
# rows of cells as [x, y, w, h] of the 900x440 and 450x450 widgets, measured from their top left corner
def row(x, y, w, h, gap, n): return [[x + i * (w + gap), y, w, h] for i in range(n)]
BOARDS = dict(w=dict(size=(900, 440), rows=dict(time=row(38, 32, 178, 236, 8, 2) + row(498, 32, 178, 236, 8, 2), low=row(38, 292, 96, 116, 8, 8))),
              s=dict(size=(450, 450), rows=dict(time=row(30, 30, 190, 190, 10, 2) + row(30, 230, 190, 190, 10, 2), low=[])))

def cell(w, x, y, cw, ch, leaf, axle, well):
    r = min(cw, ch) * .085; g = max(1.6, ch * .013)                     # the slit
    w.solid(rrect(cw + 7, ch + 7, r + 3, x, y), -13.5, .5, well)                   # the dark well behind
    top = rrect(cw, ch, r, x, y).intersection(box(x - cw, y + g / 2, x + cw, y + ch)); low = rrect(cw, ch, r, x, y).intersection(box(x - cw, y - ch, x + cw, y - g / 2))
    nk = [rrect(cw * .055, ch * .16, 1.5, x + s * cw / 2, y) for s in (-1, 1)]      # notches for the axle
    for k in range(3, 0, -1): w.solid(AF.translate(low, 0, -1.5 * k).difference(join(nk)), -5 - 2.4 * k, 1.6, leaf, .5)     # the leaves waiting below
    w.solid(top.difference(join(nk)), -5, 2.2, leaf, .8, 3); w.solid(low.difference(join(nk)), -3.4, 2.2, leaf, .8, 3)
    for s in (-1, 1): w.solid(rrect(cw * .034, ch * .12, 1, x + s * cw * .492, y), -6, 4.6, axle, 1)

def bend(im, q, cells):
    """Real leaves are bowed a little: the upper one catches the light at its top, the lower one starts in the shadow of the upper."""
    a = np.asarray(im.convert('RGB'), dtype=np.float32) / 255
    for x, y, cw, ch in cells:
        X, Y, V, Z = (int(round(v * q)) for v in (x, y, x + cw, y + ch)); p = a[Y:Z, X:V]; t = ((np.arange(p.shape[0]) + .5) / p.shape[0])[:, None, None]
        up = np.where(t < .5, .085 * np.clip(1 - t / .5, 0, 1) ** 1.3 + .012, .012 + .05 * np.clip((t - .5) / .5, 0, 1) ** 1.2)
        sh = np.where(t >= .5, 1 - .42 * np.exp(-np.clip(t - .5, 0, 1) * 13), 1); a[Y:Z, X:V] = np.clip(p * sh + up * (1 - p) * np.clip(p * 14, 0, 1), 0, 1)
    return Image.fromarray((a * 255 + .5).astype(np.uint8))

def main():
    mode, out, *only = sys.argv[1:]; os.makedirs(out, exist_ok=True); tmp = out + '/_f.png'
    for i, c in enumerate(COLOURS):
        if only and str(i) not in only: continue
        for key, B in BOARDS.items():
            W, H = B['size']; w = Watch(960); w.cam.data.ortho_scale = max(W, H) * U
            r = w.sc.render; q = 1.6 if mode == 'full' else 1; r.resolution_x, r.resolution_y = int(W * q), int(H * q)
            leaf = w.lacquer(c['leaf'], .42, .25, .4); body = w.metal(c['body'], .34, 'up', dome=.13) if c['n'] != 'Studio' else w.lacquer(c['body'], .5, .1); axle = w.metal('steel', .25); well = w.lacquer('#060607', .8, 0, .2)
            cells = [(x + a / 2 - W / 2, H / 2 - y - b / 2, a, b) for l in B['rows'].values() for x, y, a, b in l]
            holes = join([rrect(a + 5, b + 5, min(a, b) * .085 + 2.5, x, y) for x, y, a, b in cells]); w.solid(rrect(W + 40, H + 40, 60).difference(holes), -9, 12, body, 1.6, 3)
            for x, y, a, b in cells: cell(w, x, y, a, b, leaf, axle, well)
            if key == 'w':
                for y in (H / 2 - 32 - 236 * .33, H / 2 - 32 - 236 * .67): w.turned([(0, 3.1), (13, 3.1), (15, 4.4), (17.5, 4.4), (18.5, 3)], w.lacquer('#0b0b0c', .4, .5), x=0, y=y); w.turned([(0, 5), (7, 4.6), (12.4, 3.2)], w.printed(c['ink']), x=0, y=y, smooth=True)
            w.show('dial'); w.light(); im = bend(w.shot(tmp, samples=24 if mode == 'quick' else 96), q, [c_ for l in B['rows'].values() for c_ in l])
            im.save(f'{out}/flap{i}{key}.' + ('png' if mode == 'quick' else 'webp'), **({} if mode == 'quick' else dict(quality=88, method=6))); print(c['n'], key, flush=True)
    if os.path.exists(tmp): os.remove(tmp)
    print(json.dumps(BOARDS, separators=(',', ':')))
main()
