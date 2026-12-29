// How near everything in a picture is: Depth Anything V2 (small; Apache 2.0, by Lihe Yang and others), worked out here and not by a library.
// Its numbers lie in assets/deep.bin, made by tools/deep/pack.py.
#pragma once
#include "sums.h"
#include <map>
#include <string>

struct Weights {
    struct At { int kind, rows, cols; size_t from; };
    const uint8_t* raw = nullptr; std::map<std::string, At> at;
    /// "DEEP1\n", how many, and for each: its name, 0 (half numbers) or 1 (bytes, each row after a size of its own), rows, columns, where.
    bool open(const uint8_t* b, size_t n) {
        if (n < 10 || memcmp(b, "DEEP1\n", 6)) return false;
        uint32_t k; memcpy(&k, b + 6, 4); size_t i = 10;
        for (uint32_t q = 0; q < k; q++) { std::string s((const char*)b + i); i += s.size() + 1; uint32_t v[4]; if (i + 16 > n) return false; memcpy(v, b + i, 16); i += 16; if (v[3] + (size_t)v[1] * v[2] * (v[0] ? 1 : 2) > n) return false; at[s] = {(int)v[0], (int)v[1], (int)v[2], v[3]}; }
        raw = b; return true;
    }
    static float half(uint16_t h) { uint32_t s = (uint32_t)(h & 0x8000) << 16, m = (uint32_t)(h & 0x7fff) << 13; float f, k; uint32_t p = 0x77800000u; memcpy(&f, &m, 4); memcpy(&k, &p, 4); f *= k; memcpy(&m, &f, 4); m |= s; memcpy(&f, &m, 4); return f; }
    Row get(const std::string& name) const {
        const At& e = at.at(name); Row o((size_t)e.rows * e.cols); const uint8_t* p = raw + e.from;
        if (!e.kind) { for (size_t i = 0; i < o.size(); i++) { uint16_t h; memcpy(&h, p + i * 2, 2); o[i] = half(h); } return o; }
        const uint8_t* b = p + e.rows * 4; for (int r = 0; r < e.rows; r++) { float k; memcpy(&k, p + r * 4, 4); const int8_t* s = (const int8_t*)b + (size_t)r * e.cols; float* d = &o[(size_t)r * e.cols]; for (int i = 0; i < e.cols; i++) d[i] = s[i] * k; }
        return o;
    }
};

namespace depth {
static const int D = 384, HEADS = 6, HD = D / HEADS, SQ = 14;
struct Map { int c, h, w; Row v; };

inline Map conv(const Map& x, const Row& w, const Row* bias, int out, int size, int pad, int step) {
    int h = (x.h + 2 * pad - size) / step + 1, wd = (x.w + 2 * pad - size) / step + 1, k = x.c * size * size, strip = std::max(1, std::min(h, 4096 / wd));
    Map y{out, h, wd, Row((size_t)out * h * wd)}; Row cols((size_t)k * strip * wd);
    for (int y0 = 0; y0 < h; y0 += strip) { int m = std::min(strip, h - y0), n = m * wd;
        split(k, 24, [&](int a, int b) { for (int i = a; i < b; i++) { int c = i / (size * size), ky = i / size % size, kx = i % size; const float* plane = &x.v[(size_t)c * x.h * x.w]; float* o = &cols[(size_t)i * n];
            for (int yy = 0; yy < m; yy++, o += wd) { int sy = (y0 + yy) * step + ky - pad; if (sy < 0 || sy >= x.h) { memset(o, 0, wd * 4); continue; } const float* s = plane + (size_t)sy * x.w;
                if (step == 1) { int l = std::max(0, pad - kx), r = std::min(wd, x.w + pad - kx); for (int q = 0; q < l; q++) o[q] = 0; if (r > l) memcpy(o + l, s + l + kx - pad, (r - l) * 4); for (int q = std::max(l, r); q < wd; q++) o[q] = 0; }
                else for (int q = 0; q < wd; q++) { int sx = q * step + kx - pad; o[q] = sx < 0 || sx >= x.w ? 0 : s[sx]; } } } });
        mul(out, k, n, w.data(), k, 1, cols.data(), n, 1, &y.v[(size_t)y0 * wd], h * wd); }
    if (bias) for (int o = 0; o < out; o++) { float b = (*bias)[o]; float* p = &y.v[(size_t)o * h * wd]; for (int i = 0; i < h * wd; i++) p[i] += b; }
    return y;
}
/// The opposite: every point becomes a square.
inline Map grow(const Map& x, const Row& w, const Row& bias, int out, int size) {
    int n = x.h * x.w, q = out * size * size; Row t((size_t)q * n); mul(q, x.c, n, w.data(), 1, q, x.v.data(), n, 1, t.data(), n);
    Map y{out, x.h * size, x.w * size, Row((size_t)q * n)};
    for (int o = 0; o < out; o++) for (int ky = 0; ky < size; ky++) for (int kx = 0; kx < size; kx++) { const float* s = &t[(size_t)(o * size * size + ky * size + kx) * n]; for (int i = 0; i < n; i++) y.v[((size_t)o * y.h + (i / x.w) * size + ky) * y.w + (i % x.w) * size + kx] = s[i] + bias[o]; }
    return y;
}
inline Map relu(Map x) { for (float& v : x.v) v = std::max(v, 0.f); return x; }
inline Map stretch(const Map& x, int h, int w) {
    Map y{x.c, h, w, Row((size_t)x.c * h * w)}; float sy = (float)(x.h - 1) / std::max(1, h - 1), sx = (float)(x.w - 1) / std::max(1, w - 1);
    split(x.c, 4, [&](int a, int b) { for (int c = a; c < b; c++) { const float* s = &x.v[(size_t)c * x.h * x.w]; float* o = &y.v[(size_t)c * h * w];
        for (int j = 0; j < h; j++) { float fy = j * sy; int y0 = std::min((int)fy, x.h - 1), y1 = std::min(y0 + 1, x.h - 1); float ty = fy - y0; const float *p = s + y0 * x.w, *q = s + y1 * x.w;
            for (int i = 0; i < w; i++) { float fx = i * sx; int x0 = std::min((int)fx, x.w - 1), x1 = std::min(x0 + 1, x.w - 1); float tx = fx - x0; *o++ = (p[x0] * (1 - tx) + p[x1] * tx) * (1 - ty) + (q[x0] * (1 - tx) + q[x1] * tx) * ty; } } } });
    return y;
}
inline Row norm(const Row& x, const Row& g, const Row& b) {
    Row y = x; split((int)(x.size() / D), 64, [&](int from, int to) { for (int r = from; r < to; r++) { float *p = &y[(size_t)r * D], m = 0, v = 0; for (int i = 0; i < D; i++) m += p[i]; m /= D; for (int i = 0; i < D; i++) v += (p[i] - m) * (p[i] - m); float s = 1 / std::sqrt(v / D + 1e-6f); for (int i = 0; i < D; i++) p[i] = (p[i] - m) * s * g[i] + b[i]; } }); return y;
}
inline Row line(const Row& x, const Row& w, const Row& b, int from, int to) {
    int n = (int)(x.size() / from); Row y((size_t)n * to); mul(n, from, to, x.data(), from, 1, w.data(), 1, from, y.data(), to);
    for (int r = 0; r < n; r++) for (int i = 0; i < to; i++) y[(size_t)r * to + i] += b[i]; return y;
}
inline float ex(float x) { x = std::max(x, -87.f) * 1.44269504f; float i = std::floor(x + .5f), f = x - i, p = 1 + f * (.6931472f + f * (.2402265f + f * (.0555041f + f * (.00961813f + f * (.00133336f + f * .000154f))))); int32_t e = ((int32_t)i + 127) << 23; float s; memcpy(&s, &e, 4); return p * s; } // good to one part in a million
inline float gelu(float x) { float z = std::fabs(x) * .70710678f, t = 1 / (1 + .3275911f * z), e = 1 - t * (.2548296f + t * (-.28449674f + t * (1.4214137f + t * (-1.453152f + t * 1.0614054f)))) * ex(-z * z); return .5f * x * (1 + (x < 0 ? -e : e)); }

inline Row attention(const Row& x, const Weights& w, const std::string& n) {
    int m = (int)(x.size() / D); Row q = line(x, w.get(n + ".qkv.weight"), w.get(n + ".qkv.bias"), D, 3 * D), y((size_t)m * D); const float k = 1 / std::sqrt((float)HD); const int STRIP = 96, many = (m + STRIP - 1) / STRIP;
    split(HEADS * many, 1, [&](int a, int b) { Row att((size_t)STRIP * m), out((size_t)STRIP * HD); // every head by itself, in strips: the full table of all to all is never held
        for (int j = a; j < b; j++) { int h = j / many, r0 = j % many * STRIP, s = std::min(STRIP, m - r0);
            mul(s, HD, m, &q[(size_t)r0 * 3 * D + h * HD], 3 * D, 1, &q[D + h * HD], 1, 3 * D, att.data(), m, true);
            for (int r = 0; r < s; r++) { float *p = &att[(size_t)r * m], top = -1e30f, sum = 0; for (int i = 0; i < m; i++) top = std::max(top, p[i]); for (int i = 0; i < m; i++) { p[i] = ex((p[i] - top) * k); sum += p[i]; } sum = 1 / sum; for (int i = 0; i < m; i++) p[i] *= sum; }
            mul(s, m, HD, att.data(), m, 1, &q[2 * D + h * HD], 3 * D, 1, out.data(), HD, true);
            for (int r = 0; r < s; r++) memcpy(&y[(size_t)(r0 + r) * D + h * HD], &out[(size_t)r * HD], HD * 4); } });
    return line(y, w.get(n + ".proj.weight"), w.get(n + ".proj.bias"), D, D);
}
/// Where each square stands: learned for 37×37, and stretched (bicubic) to another shape.
inline Row places(const Row& p, int h, int w) {
    if (h == 37 && w == 37) return p;
    auto cubic = [](float x) { const float a = -.75f; x = std::fabs(x); return x <= 1 ? ((a + 2) * x - (a + 3)) * x * x + 1 : x < 2 ? ((x - 5) * x + 8) * x * a - 4 * a : 0.f; };
    Row o((size_t)(h * w + 1) * D); std::copy(p.begin(), p.begin() + D, o.begin());
    for (int j = 0; j < h; j++) for (int i = 0; i < w; i++) { float sy = (j + .5f) * 37 / h - .5f, sx = (i + .5f) * 37 / w - .5f; int y = (int)std::floor(sy), x = (int)std::floor(sx); float* d = &o[(size_t)(j * w + i + 1) * D];
        for (int a = -1; a < 3; a++) for (int b = -1; b < 3; b++) { float k = cubic(sy - y - a) * cubic(sx - x - b); const float* s = &p[(size_t)(std::clamp(y + a, 0, 36) * 37 + std::clamp(x + b, 0, 36) + 1) * D]; for (int c = 0; c < D; c++) d[c] += s[c] * k; } }
    return o;
}
/// `x`: three planes h×w, both a multiple of 14, already evened out. Near is a large number. `told` hears how far it is, 0 to 1, and says whether to go on.
inline Row run(Row x, int h, int w, const Weights& z, const std::function<bool(float)>& told) {
    int gh = h / SQ, gw = w / SQ, n = gh * gw + 1; auto g = [&](const std::string& s) { return z.get("pretrained." + s); };
    Row t((size_t)n * D); { Row b = g("patch_embed.proj.bias"); Map p = conv({3, h, w, std::move(x)}, g("patch_embed.proj.weight"), &b, D, SQ, 0, SQ); Row c = g("cls_token"), at = places(g("pos_embed"), gh, gw); std::copy(c.begin(), c.end(), t.begin()); for (int i = 0; i < n - 1; i++) for (int d = 0; d < D; d++) t[(size_t)(i + 1) * D + d] = p.v[(size_t)d * (n - 1) + i]; for (size_t i = 0; i < t.size(); i++) t[i] += at[i]; }
    Row ng = g("norm.weight"), nb = g("norm.bias"); std::vector<Map> kept; auto add = [&](const Row& y, const Row& l) { for (size_t i = 0; i < t.size(); i++) t[i] += y[i] * l[i % D]; };
    for (int b = 0; b < 12; b++) { if (!told(.62f * b / 12)) return {}; std::string q = "blocks." + std::to_string(b) + ".";
        add(attention(norm(t, g(q + "norm1.weight"), g(q + "norm1.bias")), z, "pretrained." + q + "attn"), g(q + "ls1.gamma"));
        Row y = line(norm(t, g(q + "norm2.weight"), g(q + "norm2.bias")), g(q + "mlp.fc1.weight"), g(q + "mlp.fc1.bias"), D, 4 * D); split(n, 32, [&](int a, int b) { for (size_t i = (size_t)a * 4 * D; i < (size_t)b * 4 * D; i++) y[i] = gelu(y[i]); });
        add(line(y, g(q + "mlp.fc2.weight"), g(q + "mlp.fc2.bias"), 4 * D, D), g(q + "ls2.gamma"));
        if (b % 3 == 2) { Row y = norm(t, ng, nb); Map m{D, gh, gw, Row((size_t)D * (n - 1))}; for (int i = 0; i < n - 1; i++) for (int d = 0; d < D; d++) m.v[(size_t)d * (n - 1) + i] = y[(size_t)(i + 1) * D + d]; kept.push_back(std::move(m)); } }
    auto e = [&](const std::string& s) { return z.get("depth_head." + s); };
    auto c = [&](const Map& m, const std::string& s, int out, int size, int step = 1) { Row b = e(s + ".bias"); return conv(m, e(s + ".weight"), &b, out, size, size / 2, step); };
    auto rn = [&](int i, const Map& m) { return conv(m, e("scratch.layer" + std::to_string(i) + "_rn.weight"), nullptr, 64, 3, 1, 1); };
    Map l4 = rn(4, c(c(kept[3], "projects.3", 384, 1), "resize_layers.3", 384, 3, 2)), l3 = rn(3, c(kept[2], "projects.2", 192, 1)), l2 = rn(2, grow(c(kept[1], "projects.1", 96, 1), e("resize_layers.1.weight"), e("resize_layers.1.bias"), 96, 2)), l1 = rn(1, grow(c(kept[0], "projects.0", 48, 1), e("resize_layers.0.weight"), e("resize_layers.0.bias"), 48, 4)); kept.clear();
    auto unit = [&](Map x, int i, int u) { std::string q = "scratch.refinenet" + std::to_string(i) + ".resConfUnit" + std::to_string(u) + ".conv"; Map y = c(relu(c(relu(x), q + "1", 64, 3)), q + "2", 64, 3); for (size_t j = 0; j < y.v.size(); j++) y.v[j] += x.v[j]; return y; };
    float at = .66f; auto fuse = [&](int i, Map* up, Map side, int h, int w) { told(at += .05f); Map x; if (!up) x = std::move(side); else { x = std::move(*up); Map s = unit(std::move(side), i, 1); for (size_t j = 0; j < x.v.size(); j++) x.v[j] += s.v[j]; } return c(stretch(unit(std::move(x), i, 2), h, w), "scratch.refinenet" + std::to_string(i) + ".out_conv", 64, 1); };
    Map p = fuse(4, nullptr, l4, l3.h, l3.w); p = fuse(3, &p, l3, l2.h, l2.w); p = fuse(2, &p, l2, l1.h, l1.w); p = fuse(1, &p, l1, l1.h * 2, l1.w * 2);
    p = stretch(c(p, "scratch.output_conv1", 32, 3), h, w); if (!told(.93f)) return {}; p = relu(c(p, "scratch.output_conv2.0", 32, 3)); return relu(c(p, "scratch.output_conv2.2", 1, 1)).v;
}
}
