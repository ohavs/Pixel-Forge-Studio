package com.ohav.pixelforge.wall

import android.content.Context
import android.graphics.Bitmap
import android.graphics.Canvas
import android.graphics.ImageDecoder
import android.graphics.Paint
import android.graphics.Rect
import android.graphics.RectF
import android.net.Uri
import org.json.JSONArray
import org.json.JSONObject
import java.io.File
import java.io.InputStream
import java.nio.ByteBuffer
import java.nio.channels.FileChannel
import kotlin.math.max
import kotlin.math.min
import kotlin.math.roundToInt

/**
 * Wallpapers out of the person's own pictures. Everything happens on the phone: nothing is sent anywhere. What is kept, in files/wall/own:
 * pick.jpg is the picture as it was chosen; NAME.jpg the part of it that is a wallpaper, 1600×3120 or less in that shape; NAME.map how near everything in
 * it is; NAME-z.png and NAME-s.jpg the same two, small, for the studio, which finds the place of the clock (studio/ownmath.js); and for each height at
 * which it was cut, NAME_HEIGHT-f.webp and NAME_HEIGHT-b.webp, what is before the clock and what is behind it, with small ones for the gallery (-fs, -bs).
 */
object Own {
    private fun home(c: Context) = File(c.filesDir, "wall/own").apply { mkdirs() }
    fun file(c: Context, name: String) = File(home(c), name)
    /** For the page of the studio. */
    fun open(c: Context, name: String): Pair<String, InputStream>? {
        if (!Regex("[A-Za-z0-9_-]+\\.(webp|jpg|png)").matches(name)) return null
        val f = file(c, name); return if (f.isFile) "image/" + f.extension.replace("jpg", "jpeg") to f.inputStream() else null
    }

    private fun put(c: Context, name: String, b: Bitmap, how: Bitmap.CompressFormat, q: Int) { val t = file(c, "$name.new"); t.outputStream().use { check(b.compress(how, q, it)) }; check(t.renameTo(file(c, name))) }
    private fun read(f: File): Bitmap = ImageDecoder.decodeBitmap(ImageDecoder.createSource(f)) { d, _, _ -> d.allocator = ImageDecoder.ALLOCATOR_SOFTWARE; d.setTargetColorSpace(android.graphics.ColorSpace.get(android.graphics.ColorSpace.Named.SRGB)) }
    private fun small(b: Bitmap, w: Int, h: Int): Bitmap { var s = b; while (s.width / 2 >= w && s.height / 2 >= h) s = Bitmap.createScaledBitmap(s, s.width / 2, s.height / 2, true); return Bitmap.createScaledBitmap(s, w, h, true) }

    /** Takes in the picture that was chosen, upright and not larger than anything needs. */
    fun take(c: Context, from: Uri): JSONObject {
        val b = ImageDecoder.decodeBitmap(ImageDecoder.createSource(c.contentResolver, from)) { d, i, _ ->
            d.allocator = ImageDecoder.ALLOCATOR_SOFTWARE; d.setTargetColorSpace(android.graphics.ColorSpace.get(android.graphics.ColorSpace.Named.SRGB))
            val k = min(1f, max(1600f / i.size.width, 3120f / i.size.height) * 1.6f).let { min(it, 5000f / max(i.size.width, i.size.height)) }
            if (k < 1) d.setTargetSize((i.size.width * k).roundToInt(), (i.size.height * k).roundToInt())
        }
        if (min(b.width, b.height) < 200) return JSONObject().put("small", true)
        put(c, "pick.jpg", b, Bitmap.CompressFormat.JPEG, 96); return JSONObject().put("w", b.width).put("h", b.height)
    }

    // the one that is being worked on
    private var now = ""; private var held = 0L
    private fun let() { if (held != 0L) Cut.close(held); held = 0; now = "" }

    /** The part of the chosen picture that will be the wallpaper (left, top, width and height, in parts of it), and how near everything in it is. Null: it was told to stop. */
    @Synchronized fun cut(c: Context, x: Double, y: Double, w: Double, h: Double, told: (Float) -> Boolean): JSONObject? {
        val all = read(file(c, "pick.jpg")); val r = RectF((x * all.width).toFloat(), (y * all.height).toFloat(), ((x + w) * all.width).toFloat(), ((y + h) * all.height).toFloat())
        val wide = r.width().roundToInt().coerceIn(800, 1600) / 2 * 2; val high = (wide * Paper.HIGH / Paper.WIDE).roundToInt() / 2 * 2
        var from = all; val k = r.width() / wide; if (k >= 2) from = small(all, (all.width / 2), (all.height / 2)) // twice as large or more: halved first, so that no point is skipped
        val f = from.width / all.width.toFloat(); val pic = Bitmap.createBitmap(wide, high, Bitmap.Config.ARGB_8888)
        Canvas(pic).drawBitmap(from, Rect((r.left * f).roundToInt(), (r.top * f).roundToInt(), (r.right * f).roundToInt(), (r.bottom * f).roundToInt()), Rect(0, 0, wide, high), Paint(Paint.FILTER_BITMAP_FLAG))
        let(); val q = Cut.open(pic); check(q != 0L); held = q
        val numbers = c.assets.openFd("deep.bin").use { a -> a.createInputStream().channel.use { it.map(FileChannel.MapMode.READ_ONLY, a.startOffset, a.length) } }
        if (!Cut.look(q, numbers, told)) { let(); return null }
        now = "my" + System.currentTimeMillis().toString(36); save(c, now, pic); return JSONObject().put("id", now)
    }
    private fun save(c: Context, id: String, pic: Bitmap) {
        put(c, "$id.jpg", pic, Bitmap.CompressFormat.JPEG, 96); put(c, "$id-s.jpg", small(pic, 400, 780), Bitmap.CompressFormat.JPEG, 90)
        file(c, "$id.map").writeBytes(Cut.map(held, Cut.wide(held), Cut.high(held)))
        val z = Cut.map(held, 200, 390); put(c, "$id-z.png", Bitmap.createBitmap(IntArray(z.size) { val v = z[it].toInt() and 255; (255 shl 24) or (v shl 16) or (v shl 8) or v }, 200, 390, Bitmap.Config.ARGB_8888), Bitmap.CompressFormat.PNG, 100)
    }

    /**
     * Cuts it at one height, 0 to 255: what is nearer stands before the clock. up: how much lower the picture has to be first, for a clock that finds no room above it.
     * Tells where the front is, in parts of the picture.
     */
    @Synchronized fun front(c: Context, id: String, at: Int, up: Float): JSONObject {
        require(id.startsWith("my") && id.all(Char::isLetterOrDigit)); val name = "${id}_$at"; val box = file(c, "$name.json")
        if (up <= 0 && box.exists() && file(c, "$name-f.webp").exists() && file(c, "$name-b.webp").exists()) return JSONObject(box.readText())
        if (now != id) { let(); val q = Cut.open(read(file(c, "$id.jpg"))); check(q != 0L); held = q; now = id; check(Cut.again(q, file(c, "$id.map").readBytes())) }
        val size = android.graphics.BitmapFactory.Options().also { it.inJustDecodeBounds = true; android.graphics.BitmapFactory.decodeFile(file(c, "$id.jpg").path, it) }; val w = size.outWidth; val h = size.outHeight
        if (up > 0) { val pic = Bitmap.createBitmap(w, h, Bitmap.Config.ARGB_8888); Cut.raise(held, up, at / 255f, pic); save(c, id, pic) }
        val f = Bitmap.createBitmap(w, h, Bitmap.Config.ARGB_8888); val b = Bitmap.createBitmap(w, h, Bitmap.Config.ARGB_8888); val r = checkNotNull(Cut.front(held, at / 255f, f, b))
        val x0 = r[0] / 2 * 2; val y0 = r[1] / 2 * 2; val o = JSONObject().put("at", JSONArray(listOf(x0 / w.toDouble(), y0 / h.toDouble(), r[2] / w.toDouble(), r[3] / h.toDouble())))
        val jobs = listOf({ put(c, "$name-f.webp", Bitmap.createBitmap(f, x0, y0, r[2] - x0, r[3] - y0), Bitmap.CompressFormat.WEBP_LOSSY, 90) }, { put(c, "$name-b.webp", b, Bitmap.CompressFormat.WEBP_LOSSY, 90) },
            { put(c, "$name-fs.webp", small(f, 330, 644), Bitmap.CompressFormat.WEBP_LOSSY, 82); put(c, "$name-bs.webp", small(b, 330, 644), Bitmap.CompressFormat.WEBP_LOSSY, 82) })
        val fail = java.util.concurrent.atomic.AtomicReference<Throwable>(); jobs.map { j -> kotlin.concurrent.thread { runCatching(j).onFailure(fail::set) } }.forEach(Thread::join); fail.get()?.let { throw it }
        box.writeText(o.toString()); return o
    }

    /** Forgets the pictures the studio does not have any more, but never one that the phone still wears. Lets go of the one in hand. */
    @Synchronized fun keep(c: Context, ids: List<String>) {
        let(); val worn = listOfNotNull(runCatching { JSONObject(Paper.kept(c)) }.getOrNull(), Paper.gate(c)?.let(::JSONObject)).map { it.optString("key").substringBefore('_') }
        for (f in home(c).listFiles().orEmpty()) { val id = f.name.takeWhile(Char::isLetterOrDigit); if (id !in ids && id !in worn) f.delete() }
    }
}
