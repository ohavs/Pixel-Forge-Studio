"""Changed copies of a baked face, to find out what makes a watch draw a film wrong. usage: variant.py out/<name>"""
import sys, os, re, shutil, struct
out = sys.argv[1]; n = os.path.basename(out); base = os.path.join(os.path.dirname(out), 'x2')
shutil.rmtree(out, ignore_errors=True); shutil.copytree(base, out)
xml = open(out + '/watchface.xml').read()

def films(fn):
    for f in os.listdir(out + '/drawable'):
        p = f'{out}/drawable/{f}'; b = bytearray(open(p, 'rb').read()); o = 12; frames = []
        while o + 8 <= len(b):
            l = struct.unpack('<I', b[o + 4:o + 8])[0]
            if b[o:o + 4] == b'ANMF': frames.append(o)
            o += 8 + l + (l & 1)
        if len(frames) > 1: b = fn(b, frames); open(p, 'wb').write(b)

if n == 'x3':  # nothing hidden under the film
    xml = re.sub(r'<PartAnimatedImage [^>]*blendMode="DST_OUT">.*?</PartAnimatedImage>', '', xml)
if n == 'x4':  # every frame clears the canvas behind it
    def f(b, fr):
        for o in fr: b[o + 23] = 3
        return b
    films(f)
if n == 'x5':  # a third of the frames, each three times as long
    def f(b, fr):
        ends = fr[1:] + [len(b)]; keep = b[:fr[0]]; ms = lambda o: int.from_bytes(b[o + 20:o + 23], 'little')
        for i in range(0, len(fr), 3):
            q = b[fr[i]:ends[i]]; q[20:23] = sum(ms(o) for o in fr[i:i + 3]).to_bytes(3, 'little'); keep += q
        keep[4:8] = struct.pack('<I', len(keep) - 8); return keep
    films(f)
if n == 'x6':  # the film outside of the digit switch: drawn straight in its group, no blending group
    xml = re.sub(r' blendMode="DST_OUT"', '', xml)
open(out + '/watchface.xml', 'w').write(xml)
