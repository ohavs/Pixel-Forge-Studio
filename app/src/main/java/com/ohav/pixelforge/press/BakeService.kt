package com.ohav.pixelforge.press

import android.annotation.SuppressLint
import android.app.Service
import android.content.Intent
import android.os.Bundle
import android.os.Handler
import android.os.Looper
import android.os.Message
import android.os.Messenger
import android.util.Base64
import android.webkit.JavascriptInterface
import android.webkit.RenderProcessGoneDetail
import android.webkit.WebResourceRequest
import android.webkit.WebResourceResponse
import android.webkit.WebView
import android.webkit.WebViewClient
import androidx.webkit.WebViewAssetLoader
import com.ohav.pixelforge.Journal
import com.ohav.pixelforge.wall.Own
import com.ohav.pixelforge.watch.FaceBuilder
import org.json.JSONObject
import java.io.File
import kotlin.concurrent.thread

/**
 * The room where designs are drawn and built. It is a process of its own (":bake"), with a page of its own (bake.html), so the heavy work
 * never shares a thread with what the person sees. One job at a time: a new one, or [STOP], puts the last one away.
 */
class BakeService : Service() {
    private class Job(val id: String, val to: Messenger, val q: JSONObject, val at: File) { val t0 = System.nanoTime(); var drawn = 0L }

    private val main = Handler(Looper.getMainLooper())
    private var web: WebView? = null
    private var ready = false
    private var turn = 0 // which loading of the page is the one that counts
    @Volatile private var job: Job? = null

    private val ear = Messenger(object : Handler(Looper.getMainLooper()) {
        override fun handleMessage(m: Message) {
            when (m.what) {
                RUN -> take(Job(m.data.getString("id")!!, m.replyTo, JSONObject(m.data.getString("q")!!), File(m.data.getString("at")!!)))
                STOP -> if (job?.id == m.data.getString("id")) clear()
            }
        }
    })

    override fun onCreate() {
        super.onCreate()
        Journal.watch(applicationContext)
        runCatching { WebView.setDataDirectorySuffix("bake") } // two processes may not share one folder of the browser
        open()
    }

    override fun onBind(intent: Intent) = ear.binder

    override fun onDestroy() { job = null; web?.destroy(); web = null; super.onDestroy() }

    @SuppressLint("SetJavaScriptEnabled")
    private fun open() {
        ready = false
        val files = WebViewAssetLoader.Builder().addPathHandler("/assets/", WebViewAssetLoader.AssetsPathHandler(this))
            // a face made of the person's own picture
            .addPathHandler("/own/") { name -> Own.open(this, name)?.let { (kind, s) -> WebResourceResponse(kind, null, s) } }.build()
        web = WebView(this).apply {
            settings.javaScriptEnabled = true
            settings.allowFileAccess = false
            webViewClient = object : WebViewClient() {
                override fun shouldInterceptRequest(view: WebView, request: WebResourceRequest): WebResourceResponse? = files.shouldInterceptRequest(request.url)
                override fun shouldOverrideUrlLoading(view: WebView, request: WebResourceRequest) = true
                override fun onRenderProcessGone(view: WebView, detail: RenderProcessGoneDetail): Boolean {
                    job?.let { say(it, FAIL) { putString("what", "the page of the room is gone, crash ${detail.didCrash()}") } }
                    job = null; view.destroy(); open()
                    return true
                }
            }
            addJavascriptInterface(Press(), "Press")
            layout(0, 0, 450, 450)
            loadUrl(page())
        }
    }

    private fun page() = "$PAGE?${++turn}"

    private fun take(j: Job) {
        if (job != null) clear()
        job = j
        j.at.parentFile?.listFiles()?.filter { it != j.at }?.forEach { it.deleteRecursively() }
        j.at.mkdirs()
        if (ready) draw(j)
    }

    /** Whatever the page is in the middle of is dropped by loading it again. A build that already runs ends by itself, and nobody hears of it. */
    private fun clear() { job = null; ready = false; web?.loadUrl(page()) }

    private fun draw(j: Job) = web?.evaluateJavascript("window.PRESS&&PRESS(${JSONObject.quote(j.id)},${JSONObject.quote(j.q.getString("face"))},${j.q.getJSONObject("o")})", null)

    private fun say(j: Job, what: Int, fill: Bundle.() -> Unit) = runCatching {
        j.to.send(Message.obtain(null, what).apply { data = Bundle().apply { putString("id", j.id); fill() } })
    }

    private fun build(j: Job, xml: String) = thread(name = "build") {
        val key = j.q.getString("key")
        val r = runCatching { FaceBuilder.kept(this, key) ?: FaceBuilder.keep(this, key, FaceBuilder.build(this, xml, j.at) { job !== j }) }
        main.post {
            if (job !== j) return@post
            job = null
            r.onSuccess { f -> say(j, DONE) { putString("log", "drawn in ${j.drawn} ms, built in ${(System.nanoTime() - j.t0) / 1_000_000 - j.drawn} ms (${FaceBuilder.laps}), ${f.apk.length() / 1024} KB") } }
                .onFailure { e -> say(j, FAIL) { putString("what", e.stackTraceToString().take(5000)) } }
        }
    }

    /** What the page says. It speaks on a thread of its own. */
    private inner class Press {
        private fun on(id: String) = job?.takeIf { it.id == id }

        @JavascriptInterface fun ready(n: String) { main.post { if (n == "?$turn") { ready = true; job?.let(::draw) } } }

        @JavascriptInterface fun step(id: String, p: Double) { on(id)?.let { say(it, STEP) { putFloat("p", p.toFloat()) } } }

        @JavascriptInterface fun file(id: String, name: String, b64: String) {
            require(name.matches(Regex("[a-z0-9]+")))
            on(id)?.let { File(it.at, name).writeBytes(Base64.decode(b64, Base64.NO_WRAP)) }
        }

        @JavascriptInterface fun done(id: String, out: String) {
            val j = on(id) ?: return
            j.drawn = (System.nanoTime() - j.t0) / 1_000_000
            if (j.q.has("key")) { say(j, STEP) { putFloat("p", 1f) }; build(j, out); return }
            File(j.at, TREE).writeText(out) // too long to be said
            main.post { if (job === j) { job = null; say(j, DONE) { putString("log", "drawn in ${j.drawn} ms") } } }
        }

        @JavascriptInterface fun fail(id: String, what: String) { main.post { on(id)?.let { j -> job = null; say(j, FAIL) { putString("what", what.take(5000)) } } } }
    }

    companion object {
        const val RUN = 1
        const val STOP = 2
        const val STEP = 3
        const val DONE = 4
        const val FAIL = 5
        const val TREE = "tree.json"
        private const val PAGE = "https://${WebViewAssetLoader.DEFAULT_DOMAIN}/assets/studio/bake.html"
    }
}
