// A picture of the user's own gets a front: what is nearer than the clock, cut along the edges of the picture itself, and what goes on behind it.
// The map of what is near (depth.h) is small and rough. First it is drawn to the edges of the picture; then every point near an edge is divided
// between the colours on both sides of it ("A Closed Form Solution to Natural Image Matting", Levin, Lischinski and Weiss, 2008), and these colours
// are found ("Fast Multi-Level Foreground Estimation", Germer and others, 2020). Built-in wallpapers were made in the same way, by tools/wall/make.py.
#pragma once
#include "sums.h"

namespace cut {
struct Size { int w, h; int n() const { return w * h; } };
inline float smooth(float x) { x = std::clamp(x, 0.f, 1.f); return x * x * (3 - 2 * x); }

/// The mean over a square around each point, three times over: nearly a gaussian of width `s`.
inline void lines(const float* p, float* q, int w, int h, int r) { r = std::min(r, w - 1); split(h, 32, [=](int a, int b) { Row o(w); for (int y = a; y < b; y++) { const float* s = p + (size_t)y * w; double t = 0; for (int x = 0; x < r; x++) t += s[x];
    for (int x = 0; x < w; x++) { if (x + r < w) t += s[x + r]; if (x > r) t -= s[x - r - 1]; o[x] = (float)(t / (std::min(x + r, w - 1) - std::max(0, x - r) + 1)); } for (int x = 0; x < w; x++) q[(size_t)x * h + y] = o[x]; } }); }
inline void blur(Row& p, Size z, float s) { int r = std::max(1, (int)std::lround((std::sqrt(s * s * 4 + 1) - 1) / 2)); Row q(p.size()); for (int i = 0; i < 3; i++) { lines(p.data(), q.data(), z.w, z.h, r); lines(q.data(), p.data(), z.h, z.w, r); } }
inline Row stretch(const float* s, Size a, Size b) { Row o(b.n()); split(b.h, 16, [&](int f, int t) { for (int y = f; y < t; y++) { float v = std::clamp((y + .5f) * a.h / b.h - .5f, 0.f, a.h - 1.f); int y0 = (int)v, y1 = std::min(y0 + 1, a.h - 1); float fy = v - y0; const float *p = s + (size_t)y0 * a.w, *q = s + (size_t)y1 * a.w;
    for (int x = 0; x < b.w; x++) { float u = std::clamp((x + .5f) * a.w / b.w - .5f, 0.f, a.w - 1.f); int x0 = (int)u, x1 = std::min(x0 + 1, a.w - 1); float fx = u - x0; o[(size_t)y * b.w + x] = (p[x0] * (1 - fx) + p[x1] * fx) * (1 - fy) + (q[x0] * (1 - fx) + q[x1] * fx) * fy; } } }); return o; }
/// Smaller: every new point is the mean of what it covers.
inline Row shrink(const float* s, Size a, Size b) { Row o(b.n()); split(b.h, 16, [&](int f, int t) { for (int y = f; y < t; y++) { int y0 = (int)((long)y * a.h / b.h), y1 = std::max(y0 + 1, (int)((long)(y + 1) * a.h / b.h)); for (int x = 0; x < b.w; x++) { int x0 = (int)((long)x * a.w / b.w), x1 = std::max(x0 + 1, (int)((long)(x + 1) * a.w / b.w)); float v = 0; for (int j = y0; j < y1; j++) for (int i = x0; i < x1; i++) v += s[(size_t)j * a.w + i]; o[(size_t)y * b.w + x] = v / ((y1 - y0) * (x1 - x0)); } } }); return o; }
/// The largest value within `r` points, or the smallest.
inline Row reach(const Row& p, Size z, int r, bool most) { auto pass = [&](const Row& p, int w, int h) { Row q(p.size()); split(h, 32, [&](int f, int t) { std::vector<float> a(w + 2 * r), b(w + 2 * r); int n = 2 * r + 1, m = w + 2 * r; for (int y = f; y < t; y++) { const float* s = &p[(size_t)y * w]; auto at = [&](int i) { return s[std::clamp(i - r, 0, w - 1)]; }; auto pick = [&](float x, float y) { return most ? std::max(x, y) : std::min(x, y); };
    for (int i = 0; i < m; i++) a[i] = i % n ? pick(a[i - 1], at(i)) : at(i); for (int i = m - 1; i >= 0; i--) b[i] = i == m - 1 || i % n == n - 1 ? at(i) : pick(b[i + 1], at(i)); for (int x = 0; x < w; x++) q[(size_t)x * h + y] = pick(b[x], a[x + 2 * r]); } }); return q; };
    return pass(pass(p, z.w, z.h), z.h, z.w); }
/// Drops islands of fewer than `n` points, dark ones in the light and light ones in the dark.
inline void clean(std::vector<uint8_t>& m, int w, int n) { for (int want = 1; want >= 0; want--) { std::vector<uint8_t> seen(m.size()); std::vector<int> todo, all; int N = (int)m.size();
    for (int i = 0; i < N; i++) { if (seen[i] || m[i] != want) continue; todo.assign(1, i); all.clear(); seen[i] = 1; while (!todo.empty()) { int k = todo.back(); todo.pop_back(); all.push_back(k); int x = k % w; auto go = [&](int j) { if (!seen[j] && m[j] == want) { seen[j] = 1; todo.push_back(j); } }; if (x) go(k - 1); if (x + 1 < w) go(k + 1); if (k >= w) go(k - w); if (k + w < N) go(k + w); }
        if ((int)all.size() < n) for (int k : all) m[k] = !want; } } }

/// How little a step costs at every point: 1 where nothing happens in the picture, near 0 on an edge.
inline Row edges(const Row rgb[3], Size z) { Row p[3], e(z.n()); for (int k = 0; k < 3; k++) { p[k] = rgb[k]; blur(p[k], z, .8f); }
    split(z.h, 32, [&](int f, int t) { for (int y = f; y < t; y++) for (int x = 0; x < z.w; x++) { int l = std::max(0, x - 1), r = std::min(z.w - 1, x + 1); size_t c = (size_t)y * z.w, u = (size_t)std::max(0, y - 1) * z.w, d = (size_t)std::min(z.h - 1, y + 1) * z.w; float s = 0; for (auto& q : p) { float a = q[c + r] - q[c + l], b = q[d + x] - q[u + x]; s += a * a + b * b; } e[c + x] = std::sqrt(s); } });
    Row s; for (size_t i = 0; i < e.size(); i += 17) s.push_back(e[i]); std::nth_element(s.begin(), s.begin() + s.size() * 7 / 10, s.end()); float k = std::max(.03f, s[s.size() * 7 / 10]); for (float& v : e) v = .03f + .97f / (1 + v / k * v / k); return e; }
/// The rough map drawn to the edges of the picture: one thing becomes one distance, and distances change where the picture changes.
/// It is the map closest to `z` whose steps are short and lie on edges. Every height of it cuts the picture in the best place for that height. Chambolle and Pock, 2011, algorithm 2.
inline Row settle(const Row& z, const Row& g, Size s, int times, const std::function<bool(float)>& told) {
    int w = s.w, h = s.h; Row v = z, bar = z, px(s.n()), py(s.n()); float tau = .35f, sig = .35f; // the steps of the map (px, py) are pushed below what an edge allows
    for (int n = 0; n < times; n++) { if (n % 20 == 0 && !told((float)n / times)) return {};
        split(h, 64, [&](int f, int t) { for (int y = f; y < t; y++) { const float *r = &bar[(size_t)y * w], *q = y + 1 < h ? r + w : r, *c = &g[(size_t)y * w]; float *a = &px[(size_t)y * w], *b = &py[(size_t)y * w];
            for (int x = 0; x < w - 1; x++) a[x] += sig * (r[x + 1] - r[x]); for (int x = 0; x < w; x++) b[x] += sig * (q[x] - r[x]); for (int x = 0; x < w; x++) { float k = 1 / std::max(1.f, std::sqrt(a[x] * a[x] + b[x] * b[x]) / c[x]); a[x] *= k; b[x] *= k; } } });
        float on = 1 / std::sqrt(1 + 1.4f * tau), part = 1 / (1 + tau);
        split(h, 64, [&](int f, int t) { Row none(w); for (int y = f; y < t; y++) { size_t c = (size_t)y * w; const float *a = &px[c], *b = &py[c], *u = y ? b - w : none.data(); float *o = &v[c], *m = &bar[c]; const float* e = &z[c];
            for (int x = 0; x < w; x++) { float d = a[x] - (x ? a[x - 1] : 0) + b[x] - u[x], k = (o[x] + tau * d + tau * e[x]) * part; m[x] = k + on * (k - o[x]); o[x] = k; } } });
        tau *= on; sig /= on; }
    return v; }

/// The share of the front in each point that is not known (known: 0 or 1, not known: below 0). `a` brings a first guess and takes the answer. The sum is
/// matting's own: in every square of 3×3 the share follows the colours along one line. Conjugate gradients, and only over squares that hold something unknown.
inline void matte(const Row rgb[3], const Row& known, Row& a, Size z, int times) {
    const float EPS = 1e-6f, HOLD = 100; int w = z.w, h = z.h; struct Win { int i; float m[3], c[6]; }; std::vector<Win> all; std::vector<std::vector<Win>> part(h); std::vector<int> todo; std::vector<uint8_t> use(z.n());
    split(h - 2, 32, [&](int f, int t) { for (int y = f + 1; y < t + 1; y++) for (int x = 1; x < w - 1; x++) { int c = y * w + x; bool any = false; for (int j = -w; j <= w; j += w) for (int i = -1; i < 2; i++) any |= known[c + j + i] < 0; if (!any) continue;
        Win q{c, {}, {}}; float s[6] = {}; for (int j = -w; j <= w; j += w) for (int i = -1; i < 2; i++) { float r = rgb[0][c + j + i], g = rgb[1][c + j + i], b = rgb[2][c + j + i]; q.m[0] += r; q.m[1] += g; q.m[2] += b; s[0] += r * r; s[1] += r * g; s[2] += r * b; s[3] += g * g; s[4] += g * b; s[5] += b * b; }
        for (float& v : q.m) v /= 9; const float *m = q.m; double A = s[0] / 9 - m[0] * m[0] + EPS / 9, B = s[1] / 9 - m[0] * m[1], C = s[2] / 9 - m[0] * m[2], D = s[3] / 9 - m[1] * m[1] + EPS / 9, E = s[4] / 9 - m[1] * m[2], F = s[5] / 9 - m[2] * m[2] + EPS / 9;
        double ca = D * F - E * E, cb = C * E - B * F, cc = B * E - C * D, det = 1 / (A * ca + B * cb + C * cc); q.c[0] = ca * det; q.c[1] = cb * det; q.c[2] = cc * det; q.c[3] = (A * F - C * C) * det; q.c[4] = (B * C - A * E) * det; q.c[5] = (A * D - B * B) * det; part[y].push_back(q); } });
    std::vector<int> start; for (auto& p : part) { start.push_back((int)all.size()); all.insert(all.end(), p.begin(), p.end()); std::vector<Win>().swap(p); } start.push_back((int)all.size()); if (all.empty()) return;
    // what touches a square, row by row: the sum is taken in stripes of three rows, so that no two threads write in one place
    auto times_L = [&](const Row& p, Row& o) { std::fill(o.begin(), o.end(), 0.f); for (int turn = 0; turn < 2; turn++) { int S = 8, many = (h + 2 * S - 1) / (2 * S); split(many, 1, [&](int f, int t) { for (int g = f; g < t; g++) for (int y = (2 * g + turn) * S; y < std::min(h, (2 * g + turn + 1) * S); y++) for (int n = start[y]; n < start[y + 1]; n++) { const Win& q = all[n]; int c = q.i; float s = 0, d[3] = {}, v[9]; int k = 0;
        for (int j = -w; j <= w; j += w) for (int i = -1; i < 2; i++, k++) { v[k] = p[c + j + i]; s += v[k]; } s /= 9; k = 0; for (int j = -w; j <= w; j += w) for (int i = -1; i < 2; i++, k++) { float e = v[k] - s; d[0] += e * rgb[0][c + j + i]; d[1] += e * rgb[1][c + j + i]; d[2] += e * rgb[2][c + j + i]; }
        float e0 = (q.c[0] * d[0] + q.c[1] * d[1] + q.c[2] * d[2]) / 9, e1 = (q.c[1] * d[0] + q.c[3] * d[1] + q.c[4] * d[2]) / 9, e2 = (q.c[2] * d[0] + q.c[4] * d[1] + q.c[5] * d[2]) / 9, b = s - e0 * q.m[0] - e1 * q.m[1] - e2 * q.m[2]; k = 0;
        for (int j = -w; j <= w; j += w) for (int i = -1; i < 2; i++, k++) o[c + j + i] += v[k] - b - e0 * rgb[0][c + j + i] - e1 * rgb[1][c + j + i] - e2 * rgb[2][c + j + i]; } }); } };
    // how much every point weighs by itself makes the way shorter
    Row diag(z.n()); for (const Win& q : all) for (int j = -w; j <= w; j += w) for (int i = -1; i < 2; i++) { float r = rgb[0][q.i + j + i] - q.m[0], g = rgb[1][q.i + j + i] - q.m[1], b = rgb[2][q.i + j + i] - q.m[2]; diag[q.i + j + i] += 1 - (1 + r * (q.c[0] * r + 2 * q.c[1] * g + 2 * q.c[2] * b) + g * (q.c[3] * g + 2 * q.c[4] * b) + b * q.c[5] * b) / 9; }
    for (int i = 0; i < z.n(); i++) if (diag[i] > 0) { todo.push_back(i); if (known[i] >= 0) { diag[i] += HOLD; a[i] = known[i]; } }
    Row r(z.n()), p(z.n()), q(z.n()); auto apply = [&](const Row& x, Row& o) { times_L(x, o); for (int i : todo) if (known[i] >= 0) o[i] += HOLD * x[i]; }; apply(a, q); double rz = 0; for (int i : todo) { r[i] = (known[i] >= 0 ? HOLD * known[i] : 0) - q[i]; p[i] = r[i] / diag[i]; rz += (double)r[i] * p[i]; } double first = rz;
    for (int n = 0; n < times && rz > first * 1e-8 && rz > 1e-9; n++) { apply(p, q); double pq = 0; for (int i : todo) pq += (double)p[i] * q[i]; if (!(pq > 0)) break; float k = (float)(rz / pq); double nz = 0; for (int i : todo) { a[i] += k * p[i]; r[i] -= k * q[i]; nz += (double)r[i] * r[i] / diag[i]; } float b = (float)(nz / rz); rz = nz; for (int i : todo) p[i] = r[i] / diag[i] + b * p[i]; }
    for (int i : todo) a[i] = std::clamp(a[i], 0.f, 1.f); }

/// The colours on both sides of every edge: F of the front, B of what is behind it. From a picture of one point up to the whole one.
inline void colours(const Row rgb[3], const Row& a, Size z, Row F[3], Row B[3]) { const float REG = 1e-5f; Size s{1, 1}; Row f[3], b[3]; for (int k = 0; k < 3; k++) { f[k] = {0}; b[k] = {0}; } int L = (int)std::ceil(std::log2((double)std::max(z.w, z.h)));
    for (int l = 0; l <= L; l++) { Size t{std::max(1, (int)std::lround(std::pow((double)z.w, (double)l / L))), std::max(1, (int)std::lround(std::pow((double)z.h, (double)l / L)))}; bool last = l == L; Row I[3], A; if (!last) { for (int k = 0; k < 3; k++) I[k] = shrink(rgb[k].data(), z, t); A = shrink(a.data(), z, t); } const Row* P = last ? rgb : I; const Row& Q = last ? a : A;
        for (int k = 0; k < 3; k++) for (Row* q : {&f[k], &b[k]}) { Row n(t.n()); for (int y = 0; y < t.h; y++) for (int x = 0; x < t.w; x++) n[(size_t)y * t.w + x] = (*q)[(size_t)std::min(s.h - 1, y * s.h / t.h) * s.w + std::min(s.w - 1, x * s.w / t.w)]; q->swap(n); }
        int turns = std::max(t.w, t.h) <= 32 ? 10 : 2; for (int n = 0; n < turns; n++) split(t.h, 48, [&](int from, int to) { for (int y = from; y < to; y++) for (int x = 0; x < t.w; x++) { size_t i = (size_t)y * t.w + x; float a0 = Q[i], a1 = 1 - a0; if (last && (a0 <= 0 || a0 >= 1)) { bool alone = true; for (int j = -2; j < 3 && alone; j++) { int e = std::clamp(x + j * 4, 0, t.w - 1), g = std::clamp(y + j * 4, 0, t.h - 1); alone = Q[(size_t)y * t.w + e] == a0 && Q[(size_t)g * t.w + x] == a0; } if (alone) { for (int k = 0; k < 3; k++) (a0 > 0 ? f : b)[k][i] = P[k][i]; continue; } }
            float a00 = a0 * a0, a01 = a0 * a1, a11 = a1 * a1, bf[3] = {a0 * P[0][i], a0 * P[1][i], a0 * P[2][i]}, bb[3] = {a1 * P[0][i], a1 * P[1][i], a1 * P[2][i]}; const int dx[4] = {-1, 1, 0, 0}, dy[4] = {0, 0, -1, 1};
            for (int d = 0; d < 4; d++) { size_t j = (size_t)std::clamp(y + dy[d], 0, t.h - 1) * t.w + std::clamp(x + dx[d], 0, t.w - 1); float g = REG + std::fabs(a0 - Q[j]); a00 += g; a11 += g; for (int k = 0; k < 3; k++) { bf[k] += g * f[k][j]; bb[k] += g * b[k][j]; } }
            float det = 1 / (a00 * a11 - a01 * a01); for (int k = 0; k < 3; k++) { f[k][i] = std::clamp((a11 * bf[k] - a01 * bb[k]) * det, 0.f, 1.f); b[k][i] = std::clamp((a00 * bb[k] - a01 * bf[k]) * det, 0.f, 1.f); } } });
        s = t; }
    for (int k = 0; k < 3; k++) { F[k].swap(f[k]); B[k].swap(b[k]); } }
}
