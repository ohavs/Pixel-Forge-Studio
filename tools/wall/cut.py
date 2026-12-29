"""Makes the front of the cliff, the wallpaper whose sky is painted by the phone (the others: make.py), out of a photo of noon: only what stands before the sky, with a see-through edge of its own.

usage: cut.py PACK OUT.webp CENTRE [WIDTH]    CENTRE: which part of the photo is the middle of the screen, 0..1
needs: pip install pymatting opencv-python-headless pillow
A pack is what noon keeps (tools/backgrounds/pack.py there): a photo, its front with clean edges, and a map of the front. The map is only a first
guess here: it has teeth that nobody sees on a desktop and everybody on a phone, so the edge is found again in the photo itself.
Nothing is made bigger: a pixel of the photo is a pixel of a screen 1440 wide, and the sky is painted by the phone, so it has no end.
WIDTH has room on both sides for the picture to move a little.
assets/wall/cliff-f.webp: dolomites .40, a photo by Benjamin Voros, published as CC0 (through https://github.com/pop-os/wallpapers).
"""
import io, struct, sys
import cv2, numpy as np
from PIL import Image
from pymatting import estimate_alpha_cf, estimate_foreground_ml

round_ = lambda n: cv2.getStructuringElement(cv2.MORPH_ELLIPSE, (n, n))
b = open(sys.argv[1], 'rb').read(); assert b.startswith(b'NOON1\n')
n = struct.unpack('<3I', b[6:18]); at = 18; p = []
for k in n: p.append(Image.open(io.BytesIO(b[at:at + k]))); at += k
W = int(sys.argv[4]) if len(sys.argv) > 4 else 1600
pic = p[0].convert('RGB'); x = int(float(sys.argv[3]) * pic.width - W / 2); assert 0 <= x and x + W <= pic.width, 'the photo ends there'
I = np.asarray(pic)[:, x:x + W]; M = (np.asarray(p[2].convert('L').resize(pic.size, Image.LANCZOS))[:, x:x + W] > 127).astype('uint8')
M = cv2.morphologyEx(cv2.morphologyEx(M, cv2.MORPH_CLOSE, round_(41)), cv2.MORPH_OPEN, round_(41)) # the guess without its teeth
end = min(I.shape[0], int(M.argmax(0).max()) + 60); J, m = I[:end], M[:end] # below this there is only front
g = cv2.cvtColor(J, cv2.COLOR_RGB2GRAY).astype('float32'); rough = cv2.GaussianBlur(np.abs(g - cv2.GaussianBlur(g, (0, 0), 3)), (0, 0), 2.5)
far, near = cv2.dilate(m, round_(61)), cv2.erode(m, round_(61))
_, parts = cv2.connectedComponents(((rough < 1.6) & (near == 0)).astype('uint8')); up = [i for i in np.unique(parts[:3]) if i]
sky = np.isin(parts, up).astype('uint8') # what is smooth and reaches the top
tri = np.full(m.shape, .5); tri[(cv2.erode(sky, np.ones((5, 5), 'uint8')) == 1) | (far == 0)] = 0
tri[(near == 1) | ((cv2.erode(1 - sky, round_(27)) == 1) & (far == 1))] = 1
a = estimate_alpha_cf(J / 255., tri, laplacian_kwargs={'epsilon': 1e-6}); F = estimate_foreground_ml(J / 255., a).astype('float32')
# a hair further in, or the light of the old sky shines there at night
w = (a > .93).astype('float32'); d = cv2.GaussianBlur(w, (0, 0), 2)[..., None]; c = cv2.GaussianBlur(F * w[..., None], (0, 0), 2) / (d + 1e-3); k = np.clip(cv2.GaussianBlur(w, (0, 0), .8) * 1.3 - .3, 0, 1)[..., None]
F = np.where(d > .03, F * k + c * (1 - k), F); a = cv2.GaussianBlur(np.clip((a - .4) / .5, 0, 1).astype('float32'), (0, 0), .6)
A = np.ones(I.shape[:2], 'float32'); A[:end] = a; C = I / 255.; C[:end] = F; C[A < .004] = 0
top = int(np.argmax(A.max(1) > .02)); o = Image.fromarray((np.dstack([C, A])[top:] * 255).clip(0, 255).astype('uint8'), 'RGBA')
o.save(sys.argv[2], 'WEBP', quality=88, alpha_quality=95, method=6)
print(o.size, 'its peak at', int(A[top + 8].argmax()), round(len(open(sys.argv[2], 'rb').read()) / 1e6, 2), 'MB')
