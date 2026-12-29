package com.ohav.pixelforge.widget

import android.content.Context
import android.graphics.Bitmap
import android.graphics.BitmapFactory
import android.graphics.BitmapShader
import android.graphics.Canvas
import android.graphics.Color
import android.graphics.ColorSpace
import android.graphics.ImageDecoder
import android.graphics.Matrix
import android.graphics.Paint
import android.graphics.PointF
import android.graphics.Shader
import android.media.FaceDetector
import android.net.Uri
import org.json.JSONArray
import org.json.JSONObject
import java.io.File
import java.io.InputStream
import java.time.LocalDateTime
import kotlin.math.floor
import kotlin.math.max
import kotlin.math.min
import kotlin.math.roundToInt

/**
 * The photographs of a widget: which one is on now, and how each of them fills a box. studio/pics.js writes [tree] and draws the same way.
 * A touch on the home screen that asks for the next one is remembered here, under the [key] of the widget.
 */
class Photos(private val context: Context, private val key: String, private val tree: JSONObject, at: LocalDateTime, private val scale: Float = 1f) {
    class One(val id: String, val w: Int, val h: Int, val x: Float, val y: Float, val z: Float)

    val all: List<One> = tree.getJSONArray("l").let { l -> List(l.length()) { one(l.getJSONObject(it)) } }
    /** The place in the list of the one that is on. */
    val on = Math.floorMod(turn(tree.optInt("e", 60), at) - tree.optLong("s") + pushed(context, key, tree), all.size.toLong()).toInt()
    private val ground = tree.optString("bg").takeIf { it.isNotEmpty() }?.let { Scene.color(it) } ?: Color.DKGRAY
    val rtl = tree.optBoolean("rtl", true)

    fun at(k: Int) = all[Math.floorMod(on + k, all.size)]

    fun num(name: String): Double? = when (name) { "pix" -> on.toDouble(); "pno" -> all.size.toDouble(); else -> null }

    /** The words a person wrote on it, or the day that stands there until then. */
    fun text(key: String, he: Boolean, now: Now): String? = if (key.startsWith("cap:")) tree.optString("t").ifEmpty { now.text(key.substring(4), he) } else null

    /** What a touch does: a single picture has no next one to show, and the samples are nobody's. */
    fun action(a: String): String = if (a != "NEXT" && a != "VIEW") a else if (all[0].id.startsWith("s")) "EDIT" else if (all.size == 1) "VIEW" else a

    fun aloud(): String = (tree.optString("t").ifEmpty { null } ?: if (rtl) "תמונה" else "Photo") + if (all.size > 1) ", ${on + 1} / ${all.size}" else ""

    fun ink(paint: Paint, k: Int, x: Float, y: Float, w: Float, h: Float): Matrix? = dip(context, paint, at(k), x, y, w, h, scale, ground)
    fun dots(c: Canvas, paint: Paint, k: Int, x: Float, y: Float, w: Float, h: Float, cols: Int, neg: Boolean, own: Boolean) = grid(context, c, paint, at(k), x, y, w, h, cols, neg, own)

    companion object {
        fun one(j: JSONObject) = One(j.getString("i"), j.getInt("w"), j.getInt("h"), j.optDouble("x", .5).toFloat(), j.optDouble("y", .5).toFloat(), j.optDouble("z", 1.0).toFloat())

        /** The place of a picture that covers a whole box, with the point that matters as near to the middle as it can come: left, top, width, height. */
        private fun lay(p: One, x: Float, y: Float, w: Float, h: Float): FloatArray {
            val s = max(w / p.w, h / p.h) * p.z
            val a = p.w * s; val b = p.h * s
            fun put(room: Float, size: Float, f: Float) = min(0f, max(room - size, room / 2 - f * size))
            return floatArrayOf(x + put(w, a, p.x), y + put(h, b, p.y), a, b)
        }

        /** Dips the pen in a picture. The matrix is where the picture lies, for whoever draws on a canvas that was moved. */
        fun dip(context: Context, paint: Paint, p: One, x: Float, y: Float, w: Float, h: Float, scale: Float, ground: Int): Matrix? {
            val (l, t, a, b) = lay(p, x, y, w, h)
            val image = read(context, p.id, (a * scale).roundToInt(), (b * scale).roundToInt())
            paint.color = ground
            if (image == null) return null
            val m = Matrix().apply { setScale(a / image.width, b / image.height); postTranslate(l, t) }
            paint.color = Color.BLACK
            paint.isFilterBitmap = true
            paint.shader = BitmapShader(image, Shader.TileMode.CLAMP, Shader.TileMode.CLAMP).apply { setLocalMatrix(m) }
            return m
        }

        /** A picture as dots, [cols] of them across and as many down as there is room for. */
        fun grid(context: Context, c: Canvas, paint: Paint, p: One, x: Float, y: Float, w: Float, h: Float, cols: Int, neg: Boolean, own: Boolean) {
            val s = w / cols
            val rows = max(1, floor(h / s + .01f).toInt())
            val side = 8
            val (l, t, a, b) = lay(p, 0f, 0f, w, rows * s)
            val z = side / s
            val image = read(context, p.id, (a * z).roundToInt(), (b * z).roundToInt()) ?: return
            val grid = Bitmap.createBitmap(cols * side, rows * side, Bitmap.Config.ARGB_8888)
            Canvas(grid).drawBitmap(image, null, android.graphics.RectF(l * z, t * z, (l + a) * z, (t + b) * z), Paint(Paint.FILTER_BITMAP_FLAG))
            val px = IntArray(grid.width * grid.height).also { grid.getPixels(it, 0, grid.width, 0, 0, grid.width, grid.height) }
            val mean = Array(rows * cols) { i ->
                val m = FloatArray(3)
                for (v in 0 until side) for (u in 0 until side) px[(i / cols * side + v) * grid.width + i % cols * side + u].let { m[0] += Color.red(it); m[1] += Color.green(it); m[2] += Color.blue(it) }
                for (n in m.indices) m[n] /= side * side.toFloat()
                m
            }
            val light = FloatArray(mean.size) { mean[it][0] * .3f + mean[it][1] * .59f + mean[it][2] * .11f }
            val order = light.sortedArray()
            val lo = order[floor(order.size * .04).toInt()]
            val hi = max(lo + 30, order[floor(order.size * .96).toInt()])
            val top = y + (h - rows * s) / 2
            for (i in light.indices) {
                val v = ((light[i] - lo) / (hi - lo)).coerceIn(0f, 1f).let { ((if (neg) 1 - it else it) * 12).roundToInt() / 12f }
                if (own) paint.color = Color.rgb(mean[i][0].roundToInt(), mean[i][1].roundToInt(), mean[i][2].roundToInt())
                c.drawCircle(x + (i % cols + .5f) * s, top + (i / cols + .5f) * s, s * if (own) .24f + .22f * v else .07f + .41f * v, paint)
            }
        }

        private fun prefs(c: Context) = c.getSharedPreferences("photos", Context.MODE_PRIVATE)
        private fun dir(c: Context) = File(c.filesDir, "photos")
        private val NAME = Regex("ph[a-z0-9]{10}")
        private val COVER = Regex("so[a-z0-9]{10}")

        /** The turn a moment belongs to, counted by the clock on the wall. */
        private fun turn(every: Int, t: LocalDateTime): Long = if (every <= 0) 0 else Math.floorDiv(t.toLocalDate().toEpochDay() * 1440 + t.hour * 60 + t.minute, every.toLong())

        /** How many times the next one was asked for since the studio wrote this list. */
        private fun pushed(c: Context, key: String, tree: JSONObject): Long =
            prefs(c).getString(key, null)?.split(':')?.takeIf { it.size == 2 && it[0] == "${tree.optLong("v")}" }?.get(1)?.toLongOrNull() ?: 0

        fun push(c: Context, home: File, by: Int = 1) {
            val tree = runCatching { JSONObject(File(home, "tree.json").readText()).getJSONObject("pics") }.getOrNull() ?: return
            prefs(c).edit().putString(home.name, "${tree.optLong("v")}:${pushed(c, home.name, tree) + by}").commit()
        }

        fun forget(c: Context, keys: Collection<String>) { val p = prefs(c); p.edit().apply { p.all.keys.filter { it !in keys }.forEach { remove(it) } }.apply() }

        /** Pictures that no design holds any more are thrown away. [held]: those the studio still knows. */
        fun keep(c: Context, held: Set<String>) {
            val used = held + File(c.filesDir, "widgets").listFiles().orEmpty().flatMap { d -> runCatching { NAME.findAll(File(d, "tree.json").readText()).map { it.value }.toList() }.getOrDefault(emptyList()) }
            val old = System.currentTimeMillis() - 24 * 3600_000L
            dir(c).listFiles()?.filter { it.name.substringBefore('.') !in used && it.lastModified() < old }?.forEach { it.delete() }
        }

        /** A picture for the studio's page; its small copy ends with .s */
        fun open(c: Context, name: String): InputStream? = File(dir(c), name).takeIf { NAME.matches(name.removeSuffix(".s")) && it.exists() }?.inputStream()

        internal fun stream(c: Context, id: String): InputStream? = if (NAME.matches(id)) open(c, id) else if (COVER.matches(id)) File(Music.dir(c), id).takeIf { it.exists() }?.inputStream() else if (id.length == 2) c.assets.open("studio/photos/$id.webp") else null

        /** Pictures that were read lately, at the size they were wanted: a widget is drawn again every minute. */
        private val lately = object : LinkedHashMap<String, Bitmap>(8, .75f, true) {
            override fun removeEldestEntry(e: MutableMap.MutableEntry<String, Bitmap>) = values.sumOf { it.byteCount } > 40_000_000
        }

        /** The picture at a size, without holding all of it: the reader halves it on the way in, and the rest is done here. */
        @Synchronized
        fun read(c: Context, id: String, w: Int, h: Int): Bitmap? = lately.getOrPut("$id $w $h") {
            runCatching {
                val size = BitmapFactory.Options().apply { inJustDecodeBounds = true; stream(c, id)?.use { BitmapFactory.decodeStream(it, null, this) } }
                var n = 1
                while (size.outWidth / (n * 2) >= w && size.outHeight / (n * 2) >= h) n *= 2
                val b = stream(c, id)?.use { BitmapFactory.decodeStream(it, null, BitmapFactory.Options().apply { inSampleSize = n }) } ?: return null
                if (b.width > w && b.height > h && w > 0 && h > 0) Bitmap.createScaledBitmap(b, w, h, true) else b
            }.getOrNull() ?: return null
        }

        /** A picture a person chose, copied into the app: upright, no larger than a screen needs, with the faces in it as the point that matters. */
        fun take(c: Context, uri: Uri): JSONObject? = runCatching {
            var b = ImageDecoder.decodeBitmap(ImageDecoder.createSource(c.contentResolver, uri)) { d, info, _ ->
                val (w, h) = info.size.let { it.width to it.height }
                val k = min(1f, min(1400f / min(w, h), 2400f / max(w, h)))
                d.allocator = ImageDecoder.ALLOCATOR_SOFTWARE
                d.setTargetSize(max(1, (w * k).roundToInt()), max(1, (h * k).roundToInt()))
                d.setTargetColorSpace(ColorSpace.get(ColorSpace.Named.SRGB))
                d.setOnPartialImageListener { true }
            }
            if (b.hasAlpha()) b = Bitmap.createBitmap(b.width, b.height, Bitmap.Config.ARGB_8888).also { o -> Canvas(o).apply { drawColor(Color.WHITE); drawBitmap(b, 0f, 0f, null) } }
            val id = "ph" + List(10) { "0123456789abcdefghijklmnopqrstuvwxyz".random() }.joinToString("")
            dir(c).mkdirs()
            fun put(name: String, x: Bitmap, q: Int) = File(dir(c), name).outputStream().use { check(x.compress(Bitmap.CompressFormat.JPEG, q, it)) }
            val k = min(1f, 480f / max(b.width, b.height))
            put("$id.s", if (k < 1) Bitmap.createScaledBitmap(b, max(1, (b.width * k).roundToInt()), max(1, (b.height * k).roundToInt()), true) else b, 84)
            put(id, b, 90)
            val at = faces(b) ?: PointF(.5f, if (b.height > b.width) .44f else .5f)
            JSONObject().put("i", id).put("w", b.width).put("h", b.height).put("x", (at.x * 1000).roundToInt() / 1000.0).put("y", (at.y * 1000).roundToInt() / 1000.0)
        }.getOrNull()

        /** The middle of the faces in a picture. A face far behind the others does not count. */
        private fun faces(b: Bitmap): PointF? = runCatching {
            val k = min(1f, 640f / max(b.width, b.height))
            val w = (b.width * k).roundToInt() / 2 * 2; val h = (b.height * k).roundToInt()
            val found = arrayOfNulls<FaceDetector.Face>(12)
            val small = Bitmap.createScaledBitmap(b, w, h, true).copy(Bitmap.Config.RGB_565, false)
            val n = FaceDetector(w, h, found.size).findFaces(small, found)
            val l = found.take(n).filterNotNull().filter { it.confidence() > .5f }
            val near = l.maxOfOrNull { it.eyesDistance() } ?: return null
            val mid = l.filter { it.eyesDistance() > near * .45f }.map { f -> PointF().also { f.getMidPoint(it); it.y += f.eyesDistance() * .35f } }
            PointF((mid.minOf { it.x } + mid.maxOf { it.x }) / 2 / w, (mid.minOf { it.y } + mid.maxOf { it.y }) / 2 / h).apply { x = x.coerceIn(0f, 1f); y = y.coerceIn(0f, 1f) }
        }.getOrNull()

        fun list(l: JSONArray) = List(l.length()) { l.getString(it) }.filterTo(HashSet()) { NAME.matches(it) }
    }
}
