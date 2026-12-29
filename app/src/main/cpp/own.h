// One picture of the user's own: how near everything in it is, where it can be cut, and the two layers between which a clock stands.
#pragma once
#include "cut.h"
#include "depth.h"

struct Own {
    typedef cut::Size Size; typedef std::function<bool(float)> Told;
    static const int MAP = 800; // how wide the map is once it was drawn to the edges
    Size z, m; Row rgb[3], near; // the picture, and the map: 0 the furthest, 1 the nearest

    Own(Row r, Row g, Row b, Size s) : z(s) { rgb[0].swap(r); rgb[1].swap(g); rgb[2].swap(b); m.w = std::min(MAP, z.w); m.h = (int)((long)m.w * z.h / z.w); }

    /// Finds out what is near. False when it was told to stop.
    bool look(const Weights& w, const Told& told) {
        float k = std::sqrt(std::clamp((float)z.w / z.h, .4f, 2.5f)); Size s{(int)std::lround(k * SEE / 14) * 14, (int)std::lround(SEE / k / 14) * 14};
        const float mean[3] = {.485f, .456f, .406f}, wide[3] = {.229f, .224f, .225f}; Row x; for (int c = 0; c < 3; c++) { Row p = cut::shrink(rgb[c].data(), z, s); for (float v : p) x.push_back((v - mean[c]) / wide[c]); }
        Row d = depth::run(std::move(x), s.h, s.w, w, [&](float t) { return told(t * .8f); }); if (d.empty()) return false;
        Row o = d; std::sort(o.begin(), o.end()); float lo = o[o.size() / 200], hi = o[o.size() - 1 - o.size() / 200], f = hi - lo > 1e-6f ? 1 / (hi - lo) : 0; for (float& v : d) v = std::pow(std::clamp((v - lo) * f, 0.f, 1.f), .6f); // what is far lies close together in what the model says: a mountain is told from its sky
        Row small[3]; for (int c = 0; c < 3; c++) small[c] = cut::shrink(rgb[c].data(), z, m);
        near = cut::settle(cut::stretch(d.data(), s, m), cut::edges(small, m), m, 300, [&](float t) { return told(.8f + t * .2f); }); return !near.empty();
    }
    static constexpr float SEE = 390; // the model sees about SEE×SEE points, in the shape of the picture

    /// The picture lower on the screen by `up` of its height. Above it goes on what is behind (seen past the front at `at`), turned over and softer the higher.
    void raise(float up, float at) {
        int U = (int)std::lround(up * z.h), w = z.w; if (U < 1 || U * 2 > z.h) return; Row a, F[3], B[3]; front(at, a, F, B); Size s{w, U * 2}; Row none(m.n()); int V = std::max(1, (int)std::lround(up * m.h));
        for (int c = 0; c < 3; c++) { Row p[4]; p[0].assign(B[c].begin(), B[c].begin() + s.n()); const float wide[4] = {0, w / 400.f, w / 90.f, w / 28.f}; for (int k = 1; k < 4; k++) { p[k] = p[0]; cut::blur(p[k], s, wide[k]); } Row o(z.n());
            for (int y = 0; y < U; y++) { int from = U - 1 - y; float t = std::min(2.999f, 3.2f * std::sqrt((float)from / U)); int k = (int)t; float f = t - k; for (int x = 0; x < w; x++) { size_t i = (size_t)from * w + x; o[(size_t)y * w + x] = std::clamp(p[k][i] * (1 - f) + p[k + 1][i] * f + (p[0][i] - p[1][i]) * std::min(1.f, t) * .7f, 0.f, 1.f); } } // its grain stays
            std::copy(rgb[c].begin(), rgb[c].end() - (size_t)U * w, o.begin() + (size_t)U * w); rgb[c].swap(o); }
        std::copy(near.begin(), near.end() - (size_t)V * m.w, none.begin() + (size_t)V * m.w); near.swap(none);
    }

    /// What stands in front of a clock that is `at` near: its share in every point, its colours, and what goes on behind it.
    void front(float at, Row& a, Row F[3], Row B[3]) const {
        Row big = cut::stretch(near.data(), m, z); std::vector<uint8_t> hard(z.n()); for (int i = 0; i < z.n(); i++) hard[i] = big[i] > at; cut::clean(hard, z.w, z.n() / 4000);
        Row h01(hard.begin(), hard.end()); int r = std::max(3, z.w / 110); a = share(h01, r);
        for (float& v : a) v = std::clamp((v - .06f) / .88f, 0.f, 1.f);
        std::vector<uint8_t> q(z.n()); for (int i = 0; i < z.n(); i++) q[i] = a[i] > .4f; auto was = q; cut::clean(q, z.w, z.n() / 6000); for (int i = 0; i < z.n(); i++) if (q[i] != was[i]) a[i] = q[i];
        cut::colours(rgb, a, z, F, B);
    }
    /// First at a quarter of the points, then at all of them. Where the edge is still soft at the end of what was looked at, it is looked for further away.
    Row share(const Row& hard, int r) const {
        Size s{z.w / 2, z.h / 2}; Row small[3]; for (int c = 0; c < 3; c++) small[c] = cut::shrink(rgb[c].data(), z, s); Row h = cut::shrink(hard.data(), z, s); for (float& v : h) v = v > .5f; int q = std::max(2, r / 2);
        Row hi = cut::reach(h, s, q, true), lo = cut::reach(h, s, q, false), known(s.n()), a = h; auto lay = [&] { for (int i = 0; i < s.n(); i++) { known[i] = lo[i] > .5f ? 1 : hi[i] < .5f ? 0 : -1; if (known[i] >= 0) a[i] = known[i]; } }; lay(); cut::matte(small, known, a, s, 160);
        for (int turn = 0; turn < 3; turn++) { Row rim(s.n()); int n = 0; for (int y = 1; y < s.h - 1; y++) for (int x = 1; x < s.w - 1; x++) { int i = y * s.w + x; if (known[i] >= 0 || (known[i - 1] < 0 && known[i + 1] < 0 && known[i - s.w] < 0 && known[i + s.w] < 0)) continue; float k = known[i - 1] >= 0 ? known[i - 1] : known[i + 1] >= 0 ? known[i + 1] : known[i - s.w] >= 0 ? known[i - s.w] : known[i + s.w]; if (std::fabs(a[i] - k) > .12f) { rim[i] = 1; n++; } }
            if (n < 20) break; rim = cut::reach(rim, s, q * 2, true); for (int i = 0; i < s.n(); i++) if (rim[i] > 0 && known[i] >= 0) known[i] = -1; cut::matte(small, known, a, s, 120); }
        Row far = cut::stretch(known.data(), s, z), o = cut::stretch(a.data(), s, z); // a point is known only where all around it are
        for (int i = 0; i < z.n(); i++) far[i] = far[i] >= 1 ? 1 : far[i] == 0 ? 0 : -1; for (int i = 0; i < z.n(); i++) if (far[i] < 0 && (o[i] < .004f || o[i] > .996f)) far[i] = std::round(o[i]); cut::matte(rgb, far, o, z, 60); return o;
    }
};
