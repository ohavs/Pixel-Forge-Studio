package com.ohav.pixelforge.widget

import android.content.Context
import android.content.Intent
import android.graphics.Bitmap
import android.util.Base64
import androidx.core.graphics.drawable.toBitmap
import org.json.JSONArray
import org.json.JSONObject
import java.io.ByteArrayOutputStream
import java.text.Collator

/** The apps on this phone, as its launcher shows them: what a place on a widget can open. */
object Apps {
    fun list(c: Context): JSONArray {
        val m = c.packageManager
        val main = Intent(Intent.ACTION_MAIN).addCategory(Intent.CATEGORY_LAUNCHER)
        val names = Collator.getInstance()
        val out = JSONArray()
        m.queryIntentActivities(main, 0)
            .filter { it.activityInfo.packageName != c.packageName }
            .map { it to it.loadLabel(m).toString() }
            .distinctBy { (r, n) -> r.activityInfo.packageName + n }
            .sortedWith { a, b -> names.compare(a.second, b.second) }
            .forEach { (r, n) ->
                val icon = runCatching {
                    val b = ByteArrayOutputStream()
                    @Suppress("DEPRECATION")
                    r.loadIcon(m).toBitmap(96, 96).compress(if (android.os.Build.VERSION.SDK_INT >= 30) Bitmap.CompressFormat.WEBP_LOSSY else Bitmap.CompressFormat.WEBP, 82, b)
                    "data:image/webp;base64," + Base64.encodeToString(b.toByteArray(), Base64.NO_WRAP)
                }.getOrDefault("")
                out.put(JSONObject().put("p", r.activityInfo.packageName + "/" + r.activityInfo.name).put("n", n).put("i", icon))
            }
        return out
    }
}
