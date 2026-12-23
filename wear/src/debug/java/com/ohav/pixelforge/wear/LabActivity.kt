package com.ohav.pixelforge.wear

import android.app.Activity
import android.os.Bundle
import android.util.Log
import kotlinx.coroutines.runBlocking
import java.io.File
import kotlin.concurrent.thread

/** Debug builds only: installs files/face.apk with files/face.token as if the phone had sent it (tools/lab/pair.sh). */
class LabActivity : Activity() {
    override fun onCreate(savedInstanceState: Bundle?) {
        super.onCreate(savedInstanceState)
        thread {
            val said = runCatching { runBlocking { FacePusher.install(this@LabActivity, File(filesDir, "face.apk"), File(filesDir, "face.token").readText().trim()) } }
            Log.i("RegaLab", "push: ${said.getOrElse { "FAILED $it ${it.cause ?: ""}" }}")
            finish()
        }
    }
}
