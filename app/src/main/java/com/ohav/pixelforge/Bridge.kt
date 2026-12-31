package com.ohav.pixelforge

import android.Manifest
import android.content.pm.PackageManager
import android.app.KeyguardManager
import android.content.ClipData
import android.content.Intent
import android.provider.Settings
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
import com.ohav.pixelforge.press.BakeRoom
import com.ohav.pixelforge.press.BakeService
import com.ohav.pixelforge.press.RoomGone
import com.ohav.pixelforge.update.Download
import com.ohav.pixelforge.update.KeyException
import com.ohav.pixelforge.update.Release
import com.ohav.pixelforge.update.UpdateManager
import com.ohav.pixelforge.update.UpdateNews
import com.ohav.pixelforge.watch.FaceBuilder
import com.ohav.pixelforge.watch.Trip
import com.ohav.pixelforge.watch.WatchLink
import com.ohav.pixelforge.wall.Own
import com.ohav.pixelforge.wall.Wall
import com.ohav.pixelforge.widget.Weather
import com.ohav.pixelforge.widget.Apps
import com.ohav.pixelforge.widget.Keys
import com.ohav.pixelforge.widget.Music
import com.ohav.pixelforge.widget.Photos
import com.ohav.pixelforge.widget.Widgets
import com.ohav.pixelforge.wire.RoadLost
import com.ohav.pixelforge.wire.Stopped
import com.ohav.pixelforge.wire.Unsaid
import kotlinx.coroutines.CancellationException
import kotlinx.coroutines.Dispatchers
import kotlinx.coroutines.TimeoutCancellationException
import kotlinx.coroutines.Job
import kotlinx.coroutines.async
import kotlinx.coroutines.cancelAndJoin
import kotlinx.coroutines.currentCoroutineContext
import kotlinx.coroutines.delay
import kotlinx.coroutines.isActive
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
    private val room = BakeRoom(a.applicationContext, a.lifecycleScope)
    /** How long the last face took to draw and build, when that was done in the room. */
    private var made = ""
    private var trip: Trip? = null
    private var sending: Job? = null
    private var renewing: Job? = null

    /** The watch app follows this one by itself, whenever no face is on its way. */
    private fun renew(wait: Long) { if (renewing?.isActive != true) renewing = a.lifecycleScope.launch { delay(wait); if (trip == null && sending?.isActive != true) WatchLink.renew(a) } }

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
            } catch (e: Stopped) {
                JSONObject().put("why", "stop").put("error", "השליחה נעצרה")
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

    /** The picture that is being looked at is not wanted any more. */
    @Volatile private var halt = false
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

    /** Builds the face, unless this very one was built before, and takes it to the watch. */
    private suspend fun send(q: JSONObject): String {
        val key = q.getString("key"); val t0 = System.nanoTime(); fun ms() = (System.nanoTime() - t0) / 1_000_000
        val face = withContext(Dispatchers.Default) { FaceBuilder.kept(a, key) ?: FaceBuilder.keep(a, key, FaceBuilder.build(a, q.getString("xml"), inbox())) }
        val built = ms(); event("stage", 1)
        val t = trip
        try {
            if (t != null) try {
                return withContext(Dispatchers.IO) { WatchLink.checked(t.courier.give(face.apk.readBytes(), face.token)) }
            } catch (e: RoadLost) { Journal.add(a, "trip", "no road, going the slow way") }
            if (WatchLink.state(a).first == "none") error("השעון לא מחובר לטלפון")
            return WatchLink.push(a, face)
        } finally {
            Journal.add(a, "trip", "${made.ifEmpty { "drawn in ${q.optInt("drawn")} ms, built in $built ms (${FaceBuilder.laps})" }}, ${face.apk.length() / 1024} KB, ${ms()} ms in all${t?.courier?.log ?: " | the slow way"}")
            made = ""; t?.end(); if (trip === t) trip = null
            renew(4000)
        }
    }

    private fun sorry(op: String) = when (op) {
        "push", "build", "begin", "files" -> "העיצוב לא הגיע לשעון. אפשר לנסות שוב"
        "pin", "widget", "widgets" -> "הווידג׳ט לא נוצר. אפשר לנסות שוב"
        "ownpick", "owncut", "ownfront" -> "התמונה לא נפתחה. אפשר לנסות תמונה אחרת"
        "wallhome", "walllock" -> "הרקע לא הוחלף. אפשר לנסות שוב"
        "update", "install" -> "העדכון לא הצליח. אפשר לנסות שוב"
        "linkfind", "linkinstall" -> "ההתקנה בשעון לא הצליחה. אפשר לנסות שוב"
        else -> "משהו לא עבד. אפשר לנסות שוב"
    }

    private fun explain(e: LinkException) = when (e.why) {
        "apart" -> "השעון נמצא, אבל הרשת הזו לא נותנת למכשירים לדבר ביניהם. ככה זה בהרבה רשתות של משרדים ואורחים"
        "code" -> "הקוד לא התאים. בודקים את הספרות בשעון ומקלידים שוב"
        "unpaired" -> "השעון עוד לא מכיר את הטלפון. צריך להקליד קוד צימוד"
        "where" -> "הצימוד הצליח, אבל כתובת החיבור לא נמצאה. אפשר להקליד אותה ידנית"
        "notwatch" -> "המכשיר שנמצא ברשת הוא לא שעון"
        "old" -> "צריך בשעון Wear OS 6 ומעלה"
        "lost" -> "החיבור לשעון נקטע באמצע. מקרבים אותו לטלפון, משאירים את המסך דולק ומנסים שוב"
        "install" -> "השעון לא קיבל את ההתקנה. אפשר לנסות שוב"
        else -> "לא הצלחתי להגיע לשעון. הטלפון והשעון צריכים להיות באותה רשת Wi-Fi"
    }

    /** Pictures of a face or a widget wait here until the call that uses them: what the page sends by itself, or what the room drew. */
    private fun inbox() = if (fromRoom) room.at else File(a.cacheDir, "inbox")
    private var fromRoom = false

    /** Draws a design away from the screen, and builds it when it has a "key". Without a room the page is told, and does it by itself. */
    private suspend fun bake(q: JSONObject): JSONObject = try {
        val log = room.run(q, q.optBoolean("gentle")) { event("bake", it) }
        fromRoom = true
        if (q.has("key")) { made = log; if (q.optBoolean("gentle")) Journal.add(a, "ahead", log); JSONObject() }
        else JSONObject().put("tree", withContext(Dispatchers.IO) { JSONObject(File(room.at, BakeService.TREE).readText()) })
    } catch (e: RoomGone) { Journal.add(a, "room", e.message ?: "gone"); JSONObject().put("gone", true) }

    fun close() = room.shut()

    private suspend fun run(op: String, q: JSONObject): JSONObject = when (op) {
        "init" -> {
            val i = withTimeoutOrNull(1200) { a.insets.await() }
            val d = a.resources.displayMetrics.density
            JSONObject().put("version", BuildConfig.VERSION_NAME).put("name", a.getString(R.string.app_name)).put("ukey", UpdateManager.key(a).isNotEmpty()).put("h24", DateFormat.is24HourFormat(a)).put("room", true).put("night", a.night()).put("sam", android.os.Build.MANUFACTURER.equals("samsung", true))
                .put("wall", com.ohav.pixelforge.widget.Glass.of(a).json()).put("st", ((i?.top ?: 0) / d).toInt()).put("sb", ((i?.bottom ?: 0) / d).toInt())
        }
        "look" -> { a.look(q.optBoolean("light")); JSONObject() }
        "ready" -> { a.pageReady(); renew(6000); a.lifecycleScope.launch(Dispatchers.Default) { delay(2500); runCatching { FaceBuilder.identity() } }
            UpdateNews.start(a); a.lifecycleScope.launch { delay(3500); if (UpdateNews.askNow(a)) a.request(Manifest.permission.POST_NOTIFICATIONS) }; JSONObject() }
        "watch" -> WatchLink.state(a).let { (state, name) -> JSONObject().put("state", state).put("name", name ?: "").apply { if (state == "ok") runCatching { WatchLink.renews(a) }.onSuccess { put("renews", it) } } }
        "linkfind" -> { // looks for the watch on the Wi-Fi; the page hears about it in "link"
            finder?.stop()
            finder = WatchFinder(a, a.lifecycleScope) { tellPlaces() }.also { it.start() }
            JSONObject()
        }
        "hotspot" -> { // the phone's own network has nothing between the phone and the watch
            val at = listOf(Intent().setClassName("com.android.settings", "com.android.settings.Settings\$TetherSettingsActivity"), Intent("android.settings.TETHER_SETTINGS"), Intent(Settings.ACTION_WIRELESS_SETTINGS))
            JSONObject().put("open", at.any { runCatching { a.startActivity(it) }.isSuccess })
        }
        "linkstop" -> { finder?.stop(); finder = null; JSONObject() }
        "linkinstall" -> JSONObject().put("ready", linkInstall(q))
        "update" -> UpdateManager.latest(a).let { release = it; JSONObject().put("latest", UpdateManager.isNewer(it)).put("version", it.versionName) }
        "news" -> // the page asks by itself, to show a new version over whatever stands there. The labs always run an older one, and only look when they ask to
            if (BuildConfig.LAB && !q.optBoolean("asked")) JSONObject().put("latest", false)
            else UpdateManager.latest(a).let { release = it; JSONObject().put("latest", UpdateManager.isNewer(it)).put("version", it.versionName) }
        "newsseen" -> { release?.let { UpdateNews.seen(a, it) }; JSONObject() }
        "install" -> {
            if (!UpdateManager.canInstall(a)) {
                UpdateManager.requestInstallPermission(a)
                error("צריך לאשר התקנה מהאפליקציה הזו, ואז לחזור וללחוץ שוב")
            }
            val own = File(a.filesDir, "lab.apk") // the labs are signed with another key than the releases, so they bring a version of their own
            val file = if (BuildConfig.LAB && own.exists()) Download(own, null) else UpdateManager.download(a, release ?: UpdateManager.latest(a)) { event("dl", it / 100f) }
            withContext(Dispatchers.IO) { UpdateManager.install(a, file) }
            JSONObject()
        }
        "updkey" -> withContext(Dispatchers.IO) { UpdateManager.setKey(a, q.getString("key")); release = null; JSONObject() }
        "bake" -> bake(q)
        "haste" -> { room.haste(); JSONObject() }
        "bakestop" -> { room.stop(); JSONObject() }
        "begin" -> withContext(Dispatchers.IO) { fromRoom = false; inbox().deleteRecursively(); inbox().mkdirs(); JSONObject() }
        "files" -> withContext(Dispatchers.IO) {
            val l: JSONArray = q.getJSONArray("l")
            for (i in 0 until l.length()) l.getJSONArray(i).let {
                val name = it.getString(0).also { n -> require(n.matches(Regex("[a-z0-9]+"))) }
                File(inbox(), name).writeBytes(Base64.decode(it.getString(1), Base64.NO_WRAP))
            }
            JSONObject()
        }
        "push" -> {
            val job = a.lifecycleScope.async { send(q) }.also { sending = it }
            try { JSONObject().put("msg", job.await()) } catch (e: Unsaid) { JSONObject().put("unsaid", true) } catch (e: CancellationException) { if (job.isCancelled && currentCoroutineContext().isActive) throw Stopped() else throw e }
        }
        "hello" -> { room.haste(); renewing?.cancelAndJoin(); trip?.end(); trip = null; trip = WatchLink.hello(a) { p, on -> event("trip", "[$p,$on]") }; JSONObject() }
        "known" -> JSONObject().put("known", withContext(Dispatchers.IO) { FaceBuilder.kept(a, q.getString("key")) } != null)
        "stop" -> { trip?.run { courier.stop(); end() }; trip = null; sending?.cancel(); room.stop(); JSONObject() }
        "ahead" -> { // the design on the screen, built before anyone asked for it
            val t0 = System.nanoTime(); val key = q.getString("key")
            val face = withContext(Dispatchers.Default) { FaceBuilder.kept(a, key) ?: FaceBuilder.keep(a, key, FaceBuilder.build(a, q.getString("xml"), inbox())) }
            Journal.add(a, "ahead", "drawn in ${q.optInt("drawn")} ms, built in ${(System.nanoTime() - t0) / 1_000_000} ms (${FaceBuilder.laps}), ${face.apk.length() / 1024} KB"); JSONObject()
        }
        "build" -> { // lab only: everything "push" does except the trip to the watch
            check(BuildConfig.LAB)
            val face = withContext(Dispatchers.Default) { q.optString("key").takeIf { it.isNotEmpty() }?.let { FaceBuilder.kept(a, it) } ?: FaceBuilder.build(a, q.getString("xml"), inbox()) }
            face.apk.copyTo(File(a.cacheDir, "face.apk"), overwrite = true); File(a.cacheDir, "face.token").writeText(face.token)
            JSONObject().put("bytes", face.apk.length()).put("token", face.token.length)
        }
        "log" -> { Journal.add(a, q.optString("where"), q.optString("what")); JSONObject() } // faults of the page itself
        "copylog" -> {
            val text = withContext(Dispatchers.IO) { Journal.text(a, WatchLink.marks(a)) }
            a.getSystemService(ClipboardManager::class.java).setPrimaryClip(ClipData.newPlainText("Rega log", text))
            JSONObject().put("text", text).put("size", text.length)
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
        "widgets" -> withContext(Dispatchers.IO) { JSONObject().put("list", Widgets.placed(a)) }
        "apps" -> withContext(Dispatchers.IO) { JSONObject().put("list", Apps.list(a)) }
        "icons" -> withContext(Dispatchers.IO) { JSONObject().put("l", Apps.icons(a, q.getJSONArray("l"))) }
        "contact" -> a.pickContact() ?: JSONObject() // the person picks one; the app never sees the others
        "photos" -> {
            val l = a.pickPhotos(q.optInt("max", 1))
            val taken = withContext(Dispatchers.IO) { l.mapNotNull { Photos.take(a, it) } }
            JSONObject().put("l", JSONArray(taken)).put("lost", l.size - taken.size)
        }
        "song" -> JSONObject().put("ok", Music.allowed(a)) // may Rega see the player
        "songask" -> { Music.ask(a); JSONObject() }
        "wall" -> withContext(Dispatchers.IO) { JSONObject().put("on", Wall.on(a)).put("lock", Wall.locked(a)).put("both", Wall.both(a)).put("met", com.ohav.pixelforge.wall.Paper.met(a)) } // whose wallpaper is on the home screen, and which picture is on the lock screen
        "wallhome" -> { val was = withContext(Dispatchers.IO) { Wall.on(a) }; val ok = Wall.home(a, q.getJSONObject("spec")); JSONObject().put("on", was).put("asked", !was && ok) }
        // how: live, with its clock, if the phone agrees without asking; ask, through the screen of the phone; pic, a picture under the clock of the phone
        "walllock" -> { val s = q.getJSONObject("spec"); when (q.optString("how")) { "live" -> JSONObject().put("live", withContext(Dispatchers.IO) { Wall.gate(a, s) }); "ask" -> JSONObject().put("asked", Wall.ask(a, s)); else -> withContext(Dispatchers.Default) { JSONObject().put("id", Wall.lock(a, s)) } } }
        // what the pieces of the lock screen tell now, and how a touch on the microphone will work on this phone
        "bits" -> withContext(Dispatchers.IO) { val t = a.getSystemService(android.app.AlarmManager::class.java).nextAlarmClock?.triggerTime; val watch = if (q.optBoolean("ask")) com.ohav.pixelforge.wall.Wrist.now(a) else null
            JSONObject().put("torch", com.ohav.pixelforge.widget.Keys.lamp(a) != null).put("sky", Weather.saved(a)?.let { s -> s.temp?.let { JSONObject().put("s", s.state).put("t", it).put("hi", s.high).put("lo", s.low) } } ?: JSONObject.NULL).put("alarm", t ?: 0).put("watch", watch ?: com.ohav.pixelforge.wall.Wrist.kept(a) ?: -1).put("ears", (if (q.optBoolean("ears")) com.ohav.pixelforge.wall.Ears.once(a) else null) ?: -1).put("near", com.ohav.pixelforge.wall.Ears.may(a)).put("mic", com.ohav.pixelforge.wall.Recorder.way(a)).put("touch", com.ohav.pixelforge.wall.Finger.on(a)).put("rec", com.ohav.pixelforge.wall.Tape.may(a)).put("tapes", runCatching { com.ohav.pixelforge.wall.Tape.list(a) }.getOrDefault(JSONArray())) }
        // our own recorder: may it hear, and what it recorded
        "tape" -> JSONObject().put("rec", com.ohav.pixelforge.wall.Tape.may(a) || a.request(Manifest.permission.RECORD_AUDIO))
        // the phone is asked once whether Rega may know which earphones are connected
        "ears" -> JSONObject().put("near", com.ohav.pixelforge.wall.Ears.may(a) || a.request(Manifest.permission.BLUETOOTH_CONNECT))
        "tapego" -> { val t = com.ohav.pixelforge.wall.Tape; val u = t.of(q.getLong("id")); when (q.optString("how")) { "drop" -> withContext(Dispatchers.IO) { a.contentResolver.delete(u, null, null) }; "share" -> a.startActivity(t.share(u)); else -> a.startActivity(t.play(u)) }; JSONObject() }
        // the phone is asked once whether Rega may hold the widget of the recorder, whose button records
        "finger" -> JSONObject().put("ok", com.ohav.pixelforge.wall.Finger.ask(a))
        "mic" -> { val r = com.ohav.pixelforge.wall.Recorder; r.question(a)?.let { a.question(it) }; JSONObject().put("mic", r.way(a)) }
        // a wallpaper out of a picture of the person's own: chosen, looked at, cut
        "ownpick" -> { val l = a.pickPhotos(1); if (l.isEmpty()) JSONObject().put("none", true) else withContext(Dispatchers.IO) { Own.take(a, l[0]) } }
        "owncut" -> withContext(Dispatchers.Default) { halt = false; var said = 0f
            Own.cut(a, q.getDouble("x"), q.getDouble("y"), q.getDouble("w"), q.getDouble("h")) { p -> if (p - said > .015f) { said = p; event("own", (p * 100).toInt()) }; !halt } ?: JSONObject().put("stopped", true) }
        "ownstop" -> { halt = true; JSONObject() }
        "ownfront" -> withContext(Dispatchers.Default) { Own.front(a, q.getString("id"), q.getInt("c"), q.optDouble("up", 0.0).toFloat()) }
        "ownkeep" -> { withContext(Dispatchers.IO) { Own.keep(a, q.getJSONArray("l").let { l -> List(l.length()) { l.getString(it) } }) }; JSONObject() }
        // ClockFace of Samsung, where an empty clock is made for the lock screen, or its page in the store. The sign that looks like nothing waits to be pasted
        "noclock" -> { a.getSystemService(android.content.ClipboardManager::class.java).setPrimaryClip(android.content.ClipData.newPlainText("", "\u3164")); val face = "com.samsung.android.app.clockface"
            val ways = listOf(a.packageManager.getLaunchIntentForPackage(face)) + listOf("samsungapps://ProductDetail/$face", "https://galaxystore.samsung.com/detail/$face").map { android.content.Intent(android.content.Intent.ACTION_VIEW, android.net.Uri.parse(it)) }
            JSONObject().put("ok", ways.filterNotNull().any { runCatching { a.startActivity(it) }.isSuccess }) }
        "about" -> { Music.about(a); JSONObject() } // Rega in the settings of the phone
        "photokeep" -> { withContext(Dispatchers.IO) { Photos.keep(a, Photos.list(q.getJSONArray("l"))) }; JSONObject() }
        "keys" -> withContext(Dispatchers.IO) { JSONObject().put("gone", JSONArray(Keys.ALL.filter { !Keys.there(a, it) })) } // the quick actions this phone has no answer to
        "canlock" -> JSONObject().put("ok", a.getSystemService(KeyguardManager::class.java).isDeviceSecure)
        else -> error("unknown: $op")
    }
}
