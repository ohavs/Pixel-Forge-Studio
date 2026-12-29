package com.ohav.pixelforge.widget

import android.app.WallpaperColors
import android.app.WallpaperManager
import android.content.Context
import android.graphics.Color
import org.json.JSONArray
import org.json.JSONObject

/**
 * The light behind a pane of glass (studio/glass.js). No app may read the wallpaper itself without a permission nobody should give, but its
 * three colours are open to all, and what is written in tones takes their hues.
 */
class Glass(private val tones: List<Tones>, private val light: Boolean) {
    fun num(name: String): Double? = if (name == "wlt") (if (light) 1.0 else 0.0) else null
    fun tone(t: JSONArray): Int = tones[t.optInt(2).coerceIn(0, 2)].of(t.getDouble(0), t.getDouble(1), 0, t.optDouble(3, 1.0))
    /** For the studio, which draws the same light. */
    fun json(): JSONObject = JSONObject().put("h", JSONArray(tones.map { it.first })).put("c", JSONArray(tones.map { it.strength })).put("light", light)

    companion object {
        private const val AWAY = .9 // how far a hue goes from the only colour of a wallpaper that has one

        fun of(c: Context): Glass = of(runCatching { WallpaperManager.getInstance(c).getWallpaperColors(WallpaperManager.FLAG_SYSTEM) }.getOrNull())

        fun of(w: WallpaperColors?): Glass {
            if (w == null) return Glass(listOf(Tones(-.02, -.02, 1.0), Tones(1.0, 1.0, 1.0), Tones(5.06, 5.06, 1.0)), false) // the colours of the studio's own picture
            val first = Tones.sees(w.primaryColor.toArgb())
            fun next(v: Color?, by: Double) = v?.let { Tones.sees(it.toArgb()) } ?: Tones(first.first + by, first.first + by, first.strength)
            return Glass(listOf(first, next(w.secondaryColor, AWAY), next(w.tertiaryColor, -AWAY)), android.os.Build.VERSION.SDK_INT >= 31 && w.colorHints and WallpaperColors.HINT_SUPPORTS_DARK_TEXT != 0)
        }
    }
}
