"""A watch of our own, with nobody's name on it. The labs photograph and film it."""
from parts import *
CODE, MAKER, NAMES = 'x', 'Rega', dict(diver='Diver'); COLOURS = dict(diver=[dict(bg='#0b3a4a', ink='#eef0ee', a='#e0662a')])
F = lambda: font('Montserrat', wght=600)
def diver(w):
    m, l, e, k = w.metal('white', .1), w.lume(), w.metal('steel', .09), w.printed('#eef0ee'); R = 152
    flange(w, R, R + 12, 19, w.metal('steel', .14), e, 178); knurl(w, 218, 227, 72, e, 15, 6)
    marks = [at(rrect(9, 28, .6), 200, a * 6) for a in range(5, 60, 5) if a % 10] + [at(text(str(n), 23, F(), 0, 0, .04), 200, n * 6) for n in range(10, 60, 10)] + [AF.translate(Polygon([(-20, 0), (20, 0), (0, -30)]), 0, 215)]
    insert(w, 180, 24, 216, 15, w.ceramic('#0a2c38'), join(marks), w.lacquer('#c6c9cb', .4, 0), e)
    bed(w, R, w.sunray('#0b4a60'), rrect(52, 34, 2, 104, 0)); bars(w, [(rrect(13, 40), 124, i * 30) for i in range(1, 12) if i != 3], m, l); w.framed(AF.translate(rrect(26, 40), 0, 124), 0, 4.2, m, l, 2.3, .9); minute_track(w, R - 2, 8, 5, 1.7, 1.0, k)
    w.solid(join([text('rega', 17, F(), 0, 54, .02), text('AUTOMATIC', 6, F(), 0, -52, .12)]), 0, .25, k); date_window(w, 104, 0, 52, 34, m); cyclops(w, 104, 0, 76, 62, 24)
    w.on('H'); slot_hand(w, 92, 12, 34, 86, 6.4, m, l, 24, 0, 10); w.on('M'); slot_hand(w, 140, 10.5, 34, 134, 5.6, m, l, 28, 0, 10)
    w.on('G', 'D'); w.solid(join([box(-1.4, -30, 1.4, 112), Polygon([(-8, 108), (0, 124), (8, 108)]), disc(8)]), 0, 1.6, w.lacquer('#e0662a', .3, .6), .4); w.on('S'); lollipop(w, 140, 50, 6.8, 84, m, l, 0, 1.9, 4.4)
MODELS = dict(diver=[('Petrol', diver)])
