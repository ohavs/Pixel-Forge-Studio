package com.ohav.pixelforge

import android.Manifest
import android.content.pm.PackageManager
import android.content.ClipData
import android.content.ClipboardManager
import android.os.Build
import android.text.format.DateFormat
import android.util.Base64
import android.view.HapticFeedbackConstants
import android.webkit.JavascriptInterface
import androidx.lifecycle.lifecycleScope
import com.ohav.pixelforge.link.Adb
import com.ohav.pixelforge.link.LinkException
import com.ohav.pixelforge.link.LinkKey
import com.ohav.pixelforge.link.Pairing
import com.ohav.pixelforge.link.Place
import com.ohav.pixelforge.link.WatchFinder
import com.ohav.pixelforge.link.WatchInstaller
import com.ohav.pixelforge.update.KeyException
import com.ohav.pixelforge.update.Release
import com.ohav.pixelforge.update.UpdateManager
import com.ohav.pixelforge.watch.FaceBuilder
import com.ohav.pixelforge.watch.WatchLink
import com.ohav.pixelforge.widget.Weather
import com.ohav.pixelforge.widget.Widgets
import kotlinx.coroutines.CancellationException
import kotlinx.coroutines.Dispatchers
import kotlinx.coroutines.TimeoutCancellationException
import kotlinx.coroutines.delay
import kotlinx.coroutines.launch
import kotlinx.coroutines.withContext
import kotlinx.coroutines.withTimeoutOrNull
import org.json.JSONArray
import org.json.JSONObject
import java.io.File

/**
 * What the page may ask of the phone. Every call answers through window.__native(id, result);
 * a result with "error" rejects the call in the page.
 */
class Bridge(private val a: MainActivity) {
    private var release: Release? = null
    private var finder: WatchFinder? = null

    @JavascriptInterface
    fun haptic(kind: String) {
        val c = when (kind) {
            "ok" -> HapticFeedbackConstants.CONFIRM
            "err" -> HapticFeedbackConstants.REJECT
            "pop" -> HapticFeedbackConstants.CONTEXT_CLICK
            else -> HapticFeedbackConstants.CLOCK_TICK
        }
        a.runOnUiThread { a.web.performHapticFeedback(c) }
    }

    @JavascriptInterface
    fun post(id: Int, op: String, json: String) {
        a.lifecycleScope.launch {
            val out = try {
                run(op, JSONObject(json))
            } catch (e: TimeoutCancellationException) {
                Journal.add(a, op, e)
                JSONObject().put("error", "השעון לא ענה בזמן. כדאי לקרב אותו לטלפון ולנסות שוב")
            } catch (e: CancellationException) {
                throw e
            } catch (e: LinkException) {
                Journal.add(a, "$op ${e.why}", e)
                JSONObject().put("why", e.why).put("error", explain(e)).put("log", e.why == "install" || e.why == "lost")
            } catch (e: KeyException) {
                Journal.add(a, op, e)
                JSONObject().put("why", "key").put("error", e.message)
            } catch (e: Throwable) {
                // The app's own explanations are in Hebrew. Anything else is a fault inside: it goes to the journal, and the person gets a plain sentence.
                val plain = e.message?.takeIf { m -> m.any { it in 'א'..'ת' } }
                Journal.add(a, op, e)
                JSONObject().put("error", plain ?: sorry(op)).put("log", plain == null)
            }
            a.web.evaluateJavascript("__native($id,$out)", null)
        }
    }

    private fun event(name: String, value: Any) = a.runOnUiThread { a.web.evaluateJavascript("__native('$name',$value)", null) }

    private fun tellPlaces() = finder?.let { f ->
        fun json(p: Place?) = p?.let { JSONObject().put("host", it.host).put("port", it.port) } ?: JSONObject.NULL
        event("link", JSONObject().put("pair", json(f.pair)).put("link", json(f.link)))
    }

    /** Pairs when there is a code, connects, and puts the watch app that is packed inside this one on the watch. True when the watch app already answers. */
    private suspend fun linkInstall(q: JSONObject): Boolean = withContext(Dispatchers.IO) {
        fun place(k: String) = q.optJSONObject(k)?.let { Place(it.getString("host"), it.getInt("port")) }
        val key = LinkKey.load(File(a.noBackupFilesDir, "link")) // never leaves this phone, not even in a backup
        val code = q.optString("code")
        val pair = place("pair")
        if (code.isNotEmpty()) Pairing.run((pair ?: throw LinkException("reach")).host, pair.port, code, key, "rega@${Build.MODEL.replace(' ', '-')}")
        event("linkstep", "'install'")
        var at = place("link") ?: finder?.link
        if (pair != null && at?.host != pair.host) for (i in 0 until 20) { at = finder?.linkAt(pair.host); if (at != null) break; delay(500) }
        val apk = File(a.cacheDir, "wear.apk").also { f -> a.assets.open("wear.apk").use { i -> f.outputStream().use(i::copyTo) } }
        val to = at ?: throw LinkException("where")
        (if (code.isEmpty()) Adb.connect(to.host, to.port, key) else Adb.connectAfterPairing(to.host, to.port, key)).use { adb ->
            var last = -1
            WatchInstaller.install(adb, apk) { p -> (p * 100).toInt().let { if (it != last) { last = it; event("linkp", p) } } }
        }
        for (i in 0 until 20) { if (WatchLink.state(a).first == "ok") return@withContext true; delay(700) }
        false
    }

    private fun sorry(op: String) = when (op) {
        "push", "build", "begin", "files" -> "העיצוב לא הגיע לשעון. אפשר לנסות שוב"
        "pin", "widget", "widgets" -> "הווידג׳ט לא נוצר. אפשר לנסות שוב"
        "update", "install" -> "העדכון לא הצליח. אפשר לנסות שוב"
        "linkfind", "linkinstall" -> "ההתקנה בשעון לא הצליחה. אפשר לנסות שוב"
        else -> "משהו לא עבד. אפשר לנסות שוב"
    }

    private fun explain(e: LinkException) = when (e.why) {
        "code" -> "הקוד לא התאים. בודקים את הספרות בשעון ומקלידים שוב"
        "unpaired" -> "השעון עוד לא מכיר את הטלפון. צריך להקליד קוד צימוד"
        "where" -> "הצימוד הצליח, אבל כתובת החיבור לא נמצאה. אפשר להקליד אותה ידנית"
        "notwatch" -> "המכשיר שנמצא ברשת הוא לא שעון"
        "old" -> "צריך בשעון Wear OS 6 ומעלה"
        "lost" -> "החיבור לשעון נקטע באמצע. מקרבים אותו לטלפון, משאירים את המסך דולק ומנסים שוב"
        "install" -> "השעון לא קיבל את ההתקנה. אפשר לנסות שוב"
        else -> "לא הצלחתי להגיע לשעון. הטלפון והשעון צריכים להיות באותה רשת Wi-Fi"
    }

    /** Files the page sends (pictures of a face or a widget) wait here until the call that uses them. */
    private fun inbox() = File(a.cacheDir, "inbox")

    private suspend fun run(op: String, q: JSONObject): JSONObject = when (op) {
        "init" -> {
            val i = withTimeoutOrNull(1200) { a.insets.await() }
            val d = a.resources.displayMetrics.density
            JSONObject().put("version", BuildConfig.VERSION_NAME).put("name", a.getString(R.string.app_name)).put("ukey", UpdateManager.key(a).isNotEmpty()).put("h24", DateFormat.is24HourFormat(a))
                .put("st", ((i?.top ?: 0) / d).toInt()).put("sb", ((i?.bottom ?: 0) / d).toInt())
        }
        "ready" -> { a.pageReady(); JSONObject() }
        "watch" -> WatchLink.state(a).let { (state, name) -> JSONObject().put("state", state).put("name", name ?: "") }
        "linkfind" -> { // looks for the watch on the Wi-Fi; the page hears about it in "link"
            finder?.stop()
            finder = WatchFinder(a, a.lifecycleScope) { tellPlaces() }.also { it.start() }
            JSONObject()
        }
        "linkstop" -> { finder?.stop(); finder = null; JSONObject() }
        "linkinstall" -> JSONObject().put("ready", linkInstall(q))
        "update" -> UpdateManager.latest(a).let { release = it; JSONObject().put("latest", UpdateManager.isNewer(it)).put("version", it.versionName) }
        "install" -> {
            if (!UpdateManager.canInstall(a)) {
                UpdateManager.requestInstallPermission(a)
                error("צריך לאשר התקנה מהאפליקציה הזו, ואז לחזור וללחוץ שוב")
            }
            val file = UpdateManager.download(a, release ?: UpdateManager.latest(a)) { event("dl", it / 100f) }
            withContext(Dispatchers.IO) { UpdateManager.install(a, file) }
            JSONObject()
        }
        "updkey" -> withContext(Dispatchers.IO) { UpdateManager.setKey(a, q.getString("key")); release = null; JSONObject() }
        "begin" -> withContext(Dispatchers.IO) { inbox().deleteRecursively(); inbox().mkdirs(); JSONObject() }
        "files" -> withContext(Dispatchers.IO) {
            val l: JSONArray = q.getJSONArray("l")
            for (i in 0 until l.length()) l.getJSONArray(i).let {
                val name = it.getString(0).also { n -> require(n.matches(Regex("[a-z0-9]+"))) }
                File(inbox(), name).writeBytes(Base64.decode(it.getString(1), Base64.NO_WRAP))
            }
            JSONObject()
        }
        "push" -> {
            if (WatchLink.state(a).first == "none") error("השעון לא מחובר לטלפון")
            val face = withContext(Dispatchers.Default) { FaceBuilder.build(a, q.getString("xml"), inbox()) }
            event("stage", .25)
            JSONObject().put("msg", WatchLink.push(a, face))
        }
        "build" -> { // lab only: everything "push" does except the trip to the watch
            check(BuildConfig.LAB)
            val face = withContext(Dispatchers.Default) { FaceBuilder.build(a, q.getString("xml"), inbox()) }
            java.io.File(a.cacheDir, "face.token").writeText(face.token)
            JSONObject().put("bytes", face.apk.length()).put("token", face.token.length)
        }
        "log" -> { Journal.add(a, q.optString("where"), q.optString("what")); JSONObject() } // faults of the page itself
        "copylog" -> {
            val text = withContext(Dispatchers.IO) { Journal.text(a) }
            a.getSystemService(ClipboardManager::class.java).setPrimaryClip(ClipData.newPlainText("Rega log", text))
            JSONObject().put("size", text.length)
        }
        "weather" -> JSONObject().put("ok", (Weather.locate(a) || a.request(Manifest.permission.ACCESS_COARSE_LOCATION) && Weather.locate(a)).also { if (it) Weather.refresh(a) })
        "calendar" -> JSONObject().put("ok", a.checkSelfPermission(Manifest.permission.READ_CALENDAR) == PackageManager.PERMISSION_GRANTED || a.request(Manifest.permission.READ_CALENDAR))
        "pin" -> {
            JSONObject().put("ok", withContext(Dispatchers.IO) {
                Widgets.save(a, q.getString("key"), q.getJSONObject("tree"), inbox())
                Widgets.pin(a, q.getString("key"), q.getString("shape"))
            })
        }
        "widget" -> { // an edited design that is already on the home screen
            withContext(Dispatchers.IO) { Widgets.save(a, q.getString("key"), q.getJSONObject("tree"), inbox()) }
            Widgets.updateAll(a); JSONObject()
        }
        "widgets" -> JSONObject().put("list", JSONArray(Widgets.placedKeys(a)))
        else -> error("unknown: $op")
    }
}
