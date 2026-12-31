package com.ohav.pixelforge.widget

import android.app.ActivityOptions
import android.content.Intent
import android.hardware.biometrics.BiometricManager
import android.hardware.biometrics.BiometricManager.Authenticators.BIOMETRIC_WEAK
import android.hardware.biometrics.BiometricManager.Authenticators.DEVICE_CREDENTIAL
import android.hardware.biometrics.BiometricPrompt
import android.os.CancellationSignal
import android.text.TextUtils
import android.view.Gravity
import android.view.View
import android.view.ViewGroup.LayoutParams.MATCH_PARENT
import android.view.ViewGroup.LayoutParams.WRAP_CONTENT
import android.widget.ImageView
import android.widget.LinearLayout
import android.widget.ScrollView
import android.widget.TextView
import android.widget.Toast
import org.json.JSONObject
import java.io.File
import java.time.LocalTime

/**
 * A folder widget, opened: everything inside it over the home screen, growing out of the widget itself.
 * With [ITEM] it only counts what was touched and goes there, and nothing is seen of it.
 */
class FolderActivity : CardActivity() {
    override fun begin(intent: Intent) {
        val fold = runCatching { JSONObject(File(Widgets.home(this, key), "tree.json").readText()).getJSONObject("fold") }.getOrNull() ?: return finish()
        val folder = Folder(this, Widgets.home(this, key).name, fold, LocalTime.now().hour, ::face)
        intent.getStringExtra(ITEM)?.let { id ->
            go(folder, folder.items.firstOrNull { it.id == id } ?: Folder.Item(id.substringBefore(':'), id.substringAfter(':'), ""), null)
            return finish()
        }
        // the lines of a list that lies on its side are not where the launcher says
        fold.optJSONObject("grid")?.let(::Rows)?.let { g -> if (g.side) intent.sourceBounds?.let { intent.sourceBounds = Rows.stood(it, g.rtl(folder), g.times) } }
        clear()
        if (folder.shut) unlock(folder) else show(folder)
    }

    private fun unlock(folder: Folder) {
        val by = BIOMETRIC_WEAK or DEVICE_CREDENTIAL
        if (getSystemService(BiometricManager::class.java).canAuthenticate(by) != BiometricManager.BIOMETRIC_SUCCESS) {
            Toast.makeText(this, "אין נעילת מסך בטלפון. אפשר לבטל את נעילת התיקייה בעריכת הווידג׳ט", Toast.LENGTH_LONG).show()
            return finish()
        }
        BiometricPrompt.Builder(this).setTitle(folder.name()).setAllowedAuthenticators(by).build().authenticate(CancellationSignal(), mainExecutor, object : BiometricPrompt.AuthenticationCallback() {
            override fun onAuthenticationSucceeded(result: BiometricPrompt.AuthenticationResult) = show(Folder(this@FolderActivity, Widgets.home(this@FolderActivity, key).name, open(key), LocalTime.now().hour, ::face))
            override fun onAuthenticationError(code: Int, words: CharSequence) = finish()
        })
    }

    /** The folder as it is behind its lock. */
    private fun open(key: String) = JSONObject(File(Widgets.home(this, key), "tree.json").readText()).getJSONObject("fold").apply { remove("lock") }

    private fun show(folder: Folder) {
        val each = (wide - 24.dp()) / 4
        val col = column(folder.ground, folder.rtl)
        col.addView(head(folder.name(), folder.ink, "עריכה"), LinearLayout.LayoutParams(MATCH_PARENT, 60.dp()))
        val rows = LinearLayout(this).apply { orientation = LinearLayout.VERTICAL; setPadding(0, 4.dp(), 0, 16.dp()) }
        if (folder.items.isEmpty()) rows.addView(TextView(this).apply { text = "אין כאן עדיין כלום. העיפרון למעלה פותח את העריכה"; textSize = 16f; typeface = face("heebo5"); setTextColor(folder.ink); gravity = Gravity.CENTER; setPadding(16.dp(), 20.dp(), 16.dp(), 28.dp()) })
        folder.items.indices.chunked(4).forEach { l ->
            rows.addView(LinearLayout(this).apply {
                for (i in l) addView(LinearLayout(this@FolderActivity).apply {
                    val it = folder.items[i]
                    orientation = LinearLayout.VERTICAL; gravity = Gravity.CENTER_HORIZONTAL; background = ripple(folder.ink, 20f); contentDescription = listOfNotNull(it.name, it.says).joinToString()
                    setPadding(2.dp(), 10.dp(), 2.dp(), 8.dp())
                    addView(ImageView(context).apply { setImageBitmap(folder.place(i, 60.dp())) }, LinearLayout.LayoutParams(60.dp(), 60.dp()))
                    addView(TextView(context).apply { text = it.name; textSize = 13f; typeface = face("heebo5"); setTextColor(folder.ink); alpha = .86f; gravity = Gravity.CENTER; maxLines = 1; ellipsize = TextUtils.TruncateAt.END; setPadding(0, 6.dp(), 0, 0); importantForAccessibility = View.IMPORTANT_FOR_ACCESSIBILITY_NO }, LinearLayout.LayoutParams(MATCH_PARENT, WRAP_CONTENT))
                    setOnClickListener { v -> go(folder, it, v); leave() }
                }, LinearLayout.LayoutParams(each, WRAP_CONTENT))
            })
        }
        // the same order as in the widget, from the same side
        folder.grid?.let { rows.layoutDirection = if (Rows(it).rtl(folder)) View.LAYOUT_DIRECTION_RTL else View.LAYOUT_DIRECTION_LTR }
        col.addView(ScrollView(this).apply { isVerticalScrollBarEnabled = false; overScrollMode = View.OVER_SCROLL_IF_CONTENT_SCROLLS; addView(rows) }, LinearLayout.LayoutParams(MATCH_PARENT, WRAP_CONTENT, 1f))
        grow(col)
    }

    private fun go(folder: Folder, it: Folder.Item, v: View?) {
        folder.opened(it.id)
        // what only turns something on or off opens nothing
        if (it.t == "act" && Keys.flip(this, it.v)) return sendBroadcast(Intent(this, WidgetTick::class.java))
        val i = runCatching { Widgets.target(this, Folder.action(it)) }.getOrNull()
        val how = v?.let { ActivityOptions.makeClipRevealAnimation(it, 0, 0, it.width, it.height).toBundle() }
        if (i == null || runCatching { startActivity(i, how) }.isFailure) Toast.makeText(this, "אין בטלפון אפליקציה שפותחת את זה", Toast.LENGTH_SHORT).show()
        sendBroadcast(Intent(this, WidgetTick::class.java)) // the order may have changed
    }

    companion object { const val ITEM = "item" }
}
