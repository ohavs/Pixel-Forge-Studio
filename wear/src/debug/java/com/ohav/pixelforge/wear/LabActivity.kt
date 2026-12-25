package com.ohav.pixelforge.wear

import android.app.Activity
import android.os.Bundle
import android.util.Log
import kotlinx.coroutines.runBlocking
import java.io.File
import kotlin.concurrent.thread

/** Debug builds only: installs /data/local/tmp/face.apk with its face.token as if the phone had sent it (tools/lab/pair.sh). */
class LabActivity : Activity() {
    override fun onCreate(savedInstanceState: Bundle?) {
        super.onCreate(savedInstanceState)
        fun copy(x: String) = File("/data/local/tmp/face.$x").copyTo(File(filesDir, "face.$x"), overwrite = true)
        intent.getStringExtra("hello")?.let { h -> // the whole way in over Wi-Fi, against tools/lab/courier.py
            thread { Log.i("RegaLab", "trip: " + runCatching { Arrival.take(applicationContext, org.json.JSONObject(String(android.util.Base64.decode(h, 0))), bluetooth = null) })
                fun tell(trip: Long, key: String) = Arrival.tell(applicationContext, trip, key) // what a phone that missed the last word would hear
                Log.i("RegaLab", "tell: ${tell(1, "")} by name ${tell(98, File(filesDir, "now").run { if (exists()) readText().substringBefore(' ') else "" })} unknown ${tell(99, "")}"); finish() }
            return
        }
        thread {
            val said = runCatching { runBlocking { FacePusher.install(this@LabActivity, copy("apk"), copy("token").readText().trim()) } }
            Log.i("RegaLab", "push: ${said.getOrElse { "FAILED $it ${it.cause ?: ""}" }}")
            finish()
        }
    }
}
