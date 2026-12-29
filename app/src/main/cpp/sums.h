// The heavy sums of this folder: work split between the cores of the phone, and the product of two tables.
#pragma once
#include <algorithm>
#include <cmath>
#include <cstdint>
#include <cstring>
#include <functional>
#include <thread>
#include <vector>
typedef std::vector<float> Row;

inline int cores() { static int n = std::max(1, std::min(8, (int)std::thread::hardware_concurrency())); return n; }
/// Splits 0..n between the cores: f(from, to). `least` is how much is worth a thread of its own.
template <class F> void split(int n, int least, F f) {
    int t = std::max(1, std::min(cores(), n / std::max(1, least)));
    if (t == 1) { f(0, n); return; }
    std::vector<std::thread> all; int each = (n + t - 1) / t;
    for (int i = 1; i < t; i++) if (i * each < n) all.emplace_back(f, i * each, std::min(n, (i + 1) * each));
    f(0, std::min(n, each)); for (auto& x : all) x.join();
}

#if defined(__AVX2__)
typedef float Vec __attribute__((vector_size(32), aligned(4)));
static const int MR = 6, NV = 2, VL = 8;
#elif defined(__x86_64__)
typedef float Vec __attribute__((vector_size(16), aligned(4)));
static const int MR = 4, NV = 2, VL = 4;
#else
typedef float Vec __attribute__((vector_size(16), aligned(4)));
static const int MR = 8, NV = 3, VL = 4;
#endif
static const int NR = NV * VL, KC = 256, MC = MR * 16;

inline void tile(int k, const float* a, const float* b, float* c) {
    Vec r[MR][NV]; memset(r, 0, sizeof r);
    for (int p = 0; p < k; p++, a += MR, b += NR) {
        Vec v[NV]; memcpy(v, b, sizeof v);
#pragma clang loop unroll(full)
        for (int y = 0; y < MR; y++) {
#pragma clang loop unroll(full)
            for (int j = 0; j < NV; j++) r[y][j] += v[j] * a[y];
        }
    }
    memcpy(c, r, sizeof r);
}
/// c (m×n, its rows `cs` apart) = a (m×k) · b (k×n). a and b are read with steps (ar, ac), (br, bc), so that either can be turned.
inline void mul(int m, int k, int n, const float* a, int ar, int ac, const float* b, int br, int bc, float* c, int cs, bool one = false) {
    for (int i = 0; i < m; i++) memset(c + (size_t)i * cs, 0, n * sizeof(float));
    int cols = (n + NR - 1) / NR; Row pack((size_t)cols * NR * std::min(KC, k));
    for (int k0 = 0; k0 < k; k0 += KC) {
        int kc = std::min(KC, k - k0);
        auto lay = [&](int from, int to) { for (int j = from; j < to; j++) { float* o = &pack[(size_t)j * NR * kc]; int w = std::min(NR, n - j * NR);
            for (int p = 0; p < kc; p++, o += NR) { const float* s = b + (size_t)(k0 + p) * br + (size_t)j * NR * bc; int x = 0; for (; x < w; x++) o[x] = s[(size_t)x * bc]; for (; x < NR; x++) o[x] = 0; } } };
        auto work = [&](int from, int to) {
            Row pa((size_t)MC * kc); float t[MR * NR];
            for (int g = from; g < to; g++) { int i0 = g * MC, mc = std::min(MC, m - i0);
                for (int i = 0; i < mc; i += MR) { float* o = &pa[(size_t)i * kc]; int h = std::min(MR, mc - i); for (int p = 0; p < kc; p++, o += MR) { const float* s = a + (size_t)(i0 + i) * ar + (size_t)(k0 + p) * ac; int y = 0; for (; y < h; y++) o[y] = s[(size_t)y * ar]; for (; y < MR; y++) o[y] = 0; } }
                for (int j = 0; j < cols; j++) { int w = std::min(NR, n - j * NR); const float* pb = &pack[(size_t)j * NR * kc];
                    for (int i = 0; i < mc; i += MR) { tile(kc, &pa[(size_t)i * kc], pb, t); int h = std::min(MR, mc - i); for (int y = 0; y < h; y++) { float* d = c + (size_t)(i0 + i + y) * cs + j * NR; const float* s = t + y * NR; for (int x = 0; x < w; x++) d[x] += s[x]; } } }
            }
        };
        int groups = (m + MC - 1) / MC; if (one) { lay(0, cols); work(0, groups); } else { split(cols, 16, lay); split(groups, 1, work); }
    }
}
