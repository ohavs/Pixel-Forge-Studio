package com.ohav.pixelforge

import android.annotation.SuppressLint
import android.graphics.Color
import android.content.Intent
import android.content.res.Configuration
import android.net.Uri
import android.os.Build
import android.os.Bundle
import android.provider.ContactsContract.CommonDataKinds.Phone
import android.telephony.PhoneNumberUtils
import android.telephony.TelephonyManager
import android.view.ViewTreeObserver
import android.webkit.WebResourceRequest
import android.webkit.WebResourceResponse
import android.webkit.WebView
import android.webkit.WebViewClient
import androidx.activity.ComponentActivity
import androidx.activity.OnBackPressedCallback
import androidx.activity.SystemBarStyle
import androidx.activity.enableEdgeToEdge
import androidx.activity.result.PickVisualMediaRequest
import androidx.activity.result.contract.ActivityResultContracts
import androidx.core.graphics.Insets
import androidx.core.graphics.drawable.toDrawable
import androidx.core.view.ViewCompat
import androidx.core.view.WindowInsetsCompat
import androidx.webkit.WebViewAssetLoader
import com.ohav.pixelforge.wall.Own
import com.ohav.pixelforge.widget.Photos
import kotlinx.coroutines.CompletableDeferred
import org.json.JSONObject

/** One full-screen page: the studio in assets/studio. Everything the page cannot do itself goes through [Bridge]. */
class MainActivity : ComponentActivity() {
    lateinit var web: WebView
        private set
    private lateinit var bridge: Bridge
    val insets = CompletableDeferred<Insets>()
    private var ready = false
    private var keyboard = 0
    /** What a touch outside the app asked to open before the page was there to hear it. */
    private var asked: String? = null
    private var permission: CompletableDeferred<Boolean>? = null
    private val askPermission = registerForActivityResult(ActivityResultContracts.RequestPermission()) { permission?.complete(it) }

    suspend fun request(name: String): Boolean = CompletableDeferred<Boolean>().also { permission = it; askPermission.launch(name) }.await()

    private var answer: CompletableDeferred<Boolean>? = null
    private val askSystem = registerForActivityResult(ActivityResultContracts.StartActivityForResult()) { answer?.complete(it.resultCode == RESULT_OK) }
    /** Opens a question of the phone, and waits for a yes or a no. */
    suspend fun question(i: Intent): Boolean = CompletableDeferred<Boolean>().also { answer?.complete(false); answer = it; askSystem.launch(i) }.await()

    private var contact: CompletableDeferred<JSONObject?>? = null
    private val askContact = registerForActivityResult(ActivityResultContracts.StartActivityForResult()) { r ->
        // whoever was picked may be read through this one address, without a permission for the whole book
        contact?.complete(r.data?.data?.let { u ->
            runCatching {
                contentResolver.query(u, arrayOf(Phone.DISPLAY_NAME, Phone.NORMALIZED_NUMBER, Phone.NUMBER), null, null, null)?.use { q ->
                    if (q.moveToFirst()) JSONObject().put("n", q.getString(0).orEmpty()).put("v", q.getString(1) ?: abroad(q.getString(2).orEmpty())) else null
                }
            }.getOrNull()
        })
    }

    /** A number as it is dialled at home, written as WhatsApp needs it: with the country of this phone. */
    private fun abroad(n: String): String {
        val t = getSystemService(TelephonyManager::class.java)
        val here = listOf(t?.networkCountryIso, t?.simCountryIso, resources.configuration.locales[0].country).firstOrNull { !it.isNullOrEmpty() } ?: return n
        return PhoneNumberUtils.formatNumberToE164(n, here.uppercase()) ?: n
    }

    suspend fun pickContact(): JSONObject? = CompletableDeferred<JSONObject?>().also { contact?.complete(null); contact = it; askContact.launch(Intent(Intent.ACTION_PICK, Phone.CONTENT_URI)) }.await()

    private var gallery: CompletableDeferred<List<Uri>>? = null
    private var most = 1
    private val askPhotos = registerForActivityResult(ActivityResultContracts.StartActivityForResult()) { r ->
        val l = if (most == 1) listOfNotNull(ActivityResultContracts.PickVisualMedia().parseResult(r.resultCode, r.data)) else ActivityResultContracts.PickMultipleVisualMedia(most).parseResult(r.resultCode, r.data)
        gallery?.complete(l.take(most))
    }

    /** The phone's own gallery, up to [max] pictures: the app gets those and never sees the others, so there is no permission to ask for. */
    suspend fun pickPhotos(max: Int): List<Uri> = CompletableDeferred<List<Uri>>().also {
        gallery?.complete(emptyList()); gallery = it; most = max.coerceIn(1, 20)
        val what = PickVisualMediaRequest(ActivityResultContracts.PickVisualMedia.ImageOnly)
        askPhotos.launch(if (most == 1) ActivityResultContracts.PickVisualMedia().createIntent(this, what) else ActivityResultContracts.PickMultipleVisualMedia(most).createIntent(this, what))
    }.await()

    /** The page has drawn its first watch: let the splash screen go. */
    fun pageReady() = runOnUiThread { ready = true; web.invalidate(); asked?.let { open(it) }; asked = null }

    private fun open(what: String) = web.evaluateJavascript("window.goOpen&&goOpen('$what')", null)

    @SuppressLint("SetJavaScriptEnabled")
    override fun onCreate(savedInstanceState: Bundle?) {
        super.onCreate(savedInstanceState)
        Journal.watch(applicationContext)
        enableEdgeToEdge(SystemBarStyle.dark(Color.TRANSPARENT), SystemBarStyle.dark(Color.TRANSPARENT))
        WebView.setWebContentsDebuggingEnabled(BuildConfig.LAB)
        val files = WebViewAssetLoader.Builder().addPathHandler("/assets/", WebViewAssetLoader.AssetsPathHandler(this))
            .addPathHandler("/photo/") { name -> Photos.open(this, name)?.let { WebResourceResponse("image/jpeg", null, 200, "OK", mapOf("Cache-Control" to "max-age=31536000, immutable"), it) } }
            .addPathHandler("/own/") { name -> Own.open(this, name)?.let { (kind, s) -> WebResourceResponse(kind, null, 200, "OK", mapOf("Cache-Control" to "no-store"), s) } }.build()
        // A finger that rests belongs to the page, which lifts what is under it. The WebView would take the touch away for itself after half a second, to drag the picture
        // out or to open a menu; only a field that is written in keeps its long press, for pasting.
        web = object : WebView(this) {
            override fun performLongClick() = hitTestResult.type != HitTestResult.EDIT_TEXT_TYPE || super.performLongClick()
        }.apply {
            setBackgroundColor(Color.BLACK)
            isVerticalScrollBarEnabled = false
            overScrollMode = WebView.OVER_SCROLL_NEVER
            settings.javaScriptEnabled = true
            settings.domStorageEnabled = true
            settings.textZoom = 100
            settings.allowFileAccess = false
            webViewClient = object : WebViewClient() {
                override fun shouldInterceptRequest(view: WebView, request: WebResourceRequest): WebResourceResponse? =
                    files.shouldInterceptRequest(request.url)

                // The page never leaves the app's own files.
                override fun shouldOverrideUrlLoading(view: WebView, request: WebResourceRequest) = true
            }
        }
        bridge = Bridge(this); web.addJavascriptInterface(bridge, "Phone")
        ViewCompat.setOnApplyWindowInsetsListener(web) { _, i ->
            insets.complete(i.getInsets(WindowInsetsCompat.Type.systemBars() or WindowInsetsCompat.Type.displayCutout()))
            // Edge to edge, nothing makes room for the keyboard by itself: the page is told how much of its bottom is covered.
            val covered = i.getInsets(WindowInsetsCompat.Type.ime()).bottom
            if (covered != keyboard) {
                keyboard = covered
                web.evaluateJavascript("window.__native&&__native('kb',${covered / resources.displayMetrics.density})", null)
            }
            i
        }
        setContentView(web)
        web.viewTreeObserver.addOnPreDrawListener(object : ViewTreeObserver.OnPreDrawListener {
            val start = System.currentTimeMillis()
            override fun onPreDraw(): Boolean {
                if (!ready && System.currentTimeMillis() - start < 6000) { web.postInvalidateDelayed(32); return false }
                web.viewTreeObserver.removeOnPreDrawListener(this)
                return true
            }
        })
        web.loadUrl("https://${WebViewAssetLoader.DEFAULT_DOMAIN}/assets/studio/index.html" + (intent.getStringExtra("open")?.takeIf { savedInstanceState == null }?.let { "#$it" } ?: "")) // what is brought back has opened it already
        onBackPressedDispatcher.addCallback(this, object : OnBackPressedCallback(true) {
            override fun handleOnBackPressed() {
                web.evaluateJavascript("window.goBack?goBack():false") { if (it != "true") moveTaskToBack(true) }
            }
        })
    }

    /** A widget or a notification was touched while the app was in the list of open apps. The phone may have closed it meanwhile: then the page is only now loading. */
    override fun onNewIntent(intent: Intent) {
        super.onNewIntent(intent)
        val key = intent.getStringExtra("open")?.filter { it.isLetterOrDigit() || it == ':' || it == '-' } ?: return
        if (ready) open(key) else asked = key
    }

    /** Whether the phone itself is in its dark look now. */
    fun night() = resources.configuration.uiMode and Configuration.UI_MODE_NIGHT_MASK == Configuration.UI_MODE_NIGHT_YES

    /** The look the studio is in: the clock and the battery on top are written in the other colour, and the next opening begins in it. */
    fun look(light: Boolean) = runOnUiThread {
        val paper = getColor(if (light) R.color.paper else android.R.color.black)
        enableEdgeToEdge(SystemBarStyle.auto(Color.TRANSPARENT, Color.TRANSPARENT) { !light }, SystemBarStyle.auto(Color.TRANSPARENT, Color.TRANSPARENT) { !light })
        window.setBackgroundDrawable(paper.toDrawable())
        web.setBackgroundColor(paper)
        if (Build.VERSION.SDK_INT >= 31) splashScreen.setSplashScreenTheme(if (light) R.style.App_Light else R.style.App)
    }

    override fun onConfigurationChanged(newConfig: Configuration) {
        super.onConfigurationChanged(newConfig)
        web.evaluateJavascript("window.__native&&__native('night',${night()})", null)
    }

    override fun onResume() { super.onResume(); web.onResume() }
    override fun onPause() { web.onPause(); super.onPause() }
    override fun onDestroy() { bridge.close(); web.destroy(); super.onDestroy() }
}
