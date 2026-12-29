// What Kotlin asks for (wall/Cut.kt).
#include <android/bitmap.h>
#include <jni.h>
#include "own.h"

namespace {
Own* at(jlong h) { return reinterpret_cast<Own*>(h); }
/// The points of a bitmap, four bytes each, for as long as this lives.
struct Points { JNIEnv* e; jobject b; AndroidBitmapInfo i{}; uint8_t* p = nullptr;
    Points(JNIEnv* e, jobject b) : e(e), b(b) { void* v = nullptr; if (!AndroidBitmap_getInfo(e, b, &i) && i.format == ANDROID_BITMAP_FORMAT_RGBA_8888 && !AndroidBitmap_lockPixels(e, b, &v)) p = (uint8_t*)v; }
    ~Points() { if (p) AndroidBitmap_unlockPixels(e, b); }
    uint8_t* row(int y) { return p + (size_t)y * i.stride; } };
uint8_t byte(float v) { return (uint8_t)(std::clamp(v, 0.f, 1.f) * 255 + .5f); }
}
#define JAVA(T, name) extern "C" JNIEXPORT T JNICALL Java_com_ohav_pixelforge_wall_Cut_##name

JAVA(jlong, open)(JNIEnv* e, jobject, jobject pic) {
    Points p(e, pic); if (!p.p) return 0; int w = p.i.width, h = p.i.height; Row c[3]; for (auto& r : c) r.resize((size_t)w * h);
    for (int y = 0; y < h; y++) { const uint8_t* s = p.row(y); for (int x = 0; x < w; x++) for (int k = 0; k < 3; k++) c[k][(size_t)y * w + x] = s[x * 4 + k] / 255.f; }
    return reinterpret_cast<jlong>(new Own(std::move(c[0]), std::move(c[1]), std::move(c[2]), {w, h}));
}
JAVA(void, close)(JNIEnv*, jobject, jlong h) { delete at(h); }
JAVA(jboolean, look)(JNIEnv* e, jobject, jlong h, jobject numbers, jobject told) {
    Weights w; if (!w.open((const uint8_t*)e->GetDirectBufferAddress(numbers), (size_t)e->GetDirectBufferCapacity(numbers))) return false;
    jmethodID m = e->GetMethodID(e->GetObjectClass(told), "at", "(F)Z"); if (!m) return false;
    return at(h)->look(w, [&](float t) { bool on = e->CallBooleanMethod(told, m, t); return on && !e->ExceptionCheck(); });
}
/// How near everything is, 0 to 255, w×h points.
JAVA(jbyteArray, map)(JNIEnv* e, jobject, jlong h, jint w, jint ht) {
    Own* o = at(h); Row s = w == o->m.w && ht == o->m.h ? o->near : cut::shrink(o->near.data(), o->m, {w, ht}); std::vector<jbyte> b(s.size()); for (size_t i = 0; i < s.size(); i++) b[i] = (jbyte)byte(s[i]);
    jbyteArray a = e->NewByteArray((jsize)b.size()); e->SetByteArrayRegion(a, 0, (jsize)b.size(), b.data()); return a;
}
JAVA(jint, wide)(JNIEnv*, jobject, jlong h) { return at(h)->m.w; }
JAVA(jint, high)(JNIEnv*, jobject, jlong h) { return at(h)->m.h; }
/// The map as it was before, so that the picture does not have to be looked at again.
JAVA(jboolean, again)(JNIEnv* e, jobject, jlong h, jbyteArray a) {
    Own* o = at(h); if (e->GetArrayLength(a) != o->m.n()) return false; std::vector<jbyte> b(o->m.n()); e->GetByteArrayRegion(a, 0, o->m.n(), b.data()); o->near.resize(b.size()); for (size_t i = 0; i < b.size(); i++) o->near[i] = (uint8_t)b[i] / 255.f; return true;
}
/// The picture goes lower, and out into `pic`.
JAVA(void, raise)(JNIEnv* e, jobject, jlong h, jfloat up, jfloat from, jobject pic) {
    Own* o = at(h); o->raise(up, from); Points p(e, pic); if (!p.p) return;
    for (int y = 0; y < o->z.h; y++) { uint8_t* d = p.row(y); for (int x = 0; x < o->z.w; x++) { for (int k = 0; k < 3; k++) d[x * 4 + k] = byte(o->rgb[k][(size_t)y * o->z.w + x]); d[x * 4 + 3] = 255; } }
}
/// Both layers. The front as Android holds it, its colours times its share. Tells where the front is: left, top, right, bottom.
JAVA(jintArray, front)(JNIEnv* e, jobject, jlong h, jfloat from, jobject front, jobject back) {
    Own* o = at(h); Row a, F[3], B[3]; o->front(from, a, F, B); int w = o->z.w, x0 = w, y0 = o->z.h, x1 = 0, y1 = 0; Points f(e, front), b(e, back); if (!f.p || !b.p) return nullptr;
    for (int y = 0; y < o->z.h; y++) { uint8_t *p = f.row(y), *q = b.row(y); for (int x = 0; x < w; x++) { size_t i = (size_t)y * w + x; float s = a[i] < .012f ? 0 : a[i]; for (int k = 0; k < 3; k++) { p[x * 4 + k] = byte(F[k][i] * s); q[x * 4 + k] = byte(B[k][i]); } p[x * 4 + 3] = byte(s); q[x * 4 + 3] = 255; if (s > 0) { x0 = std::min(x0, x); x1 = std::max(x1, x + 1); y0 = std::min(y0, y); y1 = std::max(y1, y + 1); } } }
    jint v[4] = {x0, y0, x1, y1}; if (x1 <= x0) { v[0] = v[1] = 0; v[2] = v[3] = 2; } jintArray r = e->NewIntArray(4); e->SetIntArrayRegion(r, 0, 4, v); return r;
}
