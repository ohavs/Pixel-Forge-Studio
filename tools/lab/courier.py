"""Plays the phone for a watch on the emulator: hands it a face over Wi-Fi the way shared/wire/Wire.kt does.
usage: courier.py <face.apk> <face.token>   or   courier.py <wear.apk> app   (a new version of the watch app itself)   prints how long each step took"""
import sys, socket, struct, hashlib, json, base64, os, subprocess, time
apk = open(sys.argv[1], 'rb').read(); app = sys.argv[2] == 'app'; token = b'app' if app else open(sys.argv[2]).read().strip().encode(); STEP = 24 * 1024
parts = [apk[i:i + STEP] for i in range(0, len(apk), STEP)]
plan = hashlib.sha256(apk).digest() + struct.pack('>H', len(token)) + token + struct.pack('>i', len(parts)) + b''.join(hashlib.sha256(p).digest()[:8] + struct.pack('>H', len(p)) for p in parts)
srv = socket.socket(); srv.bind(('0.0.0.0', 0)); srv.listen(1); srv.settimeout(40); key = os.urandom(16)
hello = base64.b64encode(json.dumps({'trip': 1, 'key': base64.b64encode(key).decode(), 'port': srv.getsockname()[1], 'at': ['10.0.2.2'], **({'app': 2} if app else {})}).encode()).decode()
t0 = time.time(); ms = lambda: f'{(time.time() - t0) * 1000:.0f} ms'
subprocess.run(['adb', 'shell', 'am', 'start', '-n', 'com.ohav.pixelforge/.wear.LabActivity', '--es', 'hello', hello], stdout=subprocess.DEVNULL, timeout=30)
c, _ = srv.accept(); c.settimeout(60); print('TRIP road open', ms())
def take(n):
    b = b''
    while len(b) < n:
        x = c.recv(n - len(b))
        if not x: raise EOFError
        b += x
    return b
def say(kind, body=b''): c.sendall(struct.pack('>bi', kind, len(body)) + body)
assert take(16) == key; say(2, plan); have = 0
while True:
    kind, size = struct.unpack('>bi', take(5)); body = take(size)
    if kind == 3:
        want = [i for i in range(len(parts)) if i // 8 < len(body) and body[i // 8] >> (i % 8) & 1]; print(f'TRIP asks for {sum(len(parts[i]) for i in want) // 1024} of {len(apk) // 1024} KB', ms())
        for i in want: say(4, struct.pack('>ib', i, 0) + parts[i])
    elif kind == 5: have += 1
    elif kind == 6: print('TRIP all there, putting on', ms())
    elif kind == 7: print('TRIP', body.decode(), ms()); break
