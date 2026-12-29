"""Packs the numbers of Depth Anything V2 Small for the phone: every table as bytes, with a size of its own for each row; what is small stays half numbers.

usage: pack.py depth.bin depth.txt OUT      (as noon keeps them: half numbers one after another, and a list "name count from")
The model is by Lihe Yang and others, Apache License 2.0: https://github.com/DepthAnything/Depth-Anything-V2
"""
import struct, sys
import numpy as np

raw = np.fromfile(sys.argv[1], '<f2'); names = [l.split() for l in open(sys.argv[2])]; o = []
size = {n: int(c) for n, c, _ in names}
def rows(n):
    """How many rows a table has: what comes out of it, but what goes in for the two that make a picture larger."""
    if not n.endswith('.weight') or 'norm' in n: return 0
    if n in ('depth_head.resize_layers.0.weight', 'depth_head.resize_layers.1.weight'): return size[n[:-6] + 'bias']
    if '_rn.' in n: return 64
    return size[n[:-6] + 'bias']
for n, c, at in names:
    v = raw[int(at):int(at) + int(c)].astype('float32'); r = rows(n)
    if not r: o.append((n, 0, 1, len(v), v.astype('<f2').tobytes())); continue
    v = v.reshape(r, -1); k = np.maximum(np.abs(v).max(1), 1e-12) / 127
    o.append((n, 1, r, v.shape[1], k.astype('<f4').tobytes() + np.rint(v / k[:, None]).astype('i1').tobytes()))
head = 10 + sum(len(n) + 17 for n, *_ in o); head += -head % 16; at = head; h = b'DEEP1\n' + struct.pack('<I', len(o)); body = b''
for n, kind, r, c, b in o: b += bytes(-len(b) % 4); h += n.encode() + b'\0' + struct.pack('<4I', kind, r, c, at); at += len(b); body += b
open(sys.argv[3], 'wb').write(h + bytes(head - len(h)) + body); print(at / 1e6, 'MB')
