package com.ohav.pixelforge

import android.app.Application
import android.content.Intent
import android.os.Bundle
import android.view.View
import android.view.ViewGroup
import android.webkit.WebView
import org.junit.Assert.assertEquals
import org.junit.Assert.assertFalse
import org.junit.Assert.assertTrue
import org.junit.Test
import org.junit.runner.RunWith
import org.robolectric.Robolectric
import org.robolectric.RobolectricTestRunner
import org.robolectric.Shadows.shadowOf
import org.robolectric.annotation.Config

/** A touch on a notification or a widget opens what it says: a fresh app, an open one, and one the phone had closed behind the user's back. */
@RunWith(RobolectricTestRunner::class)
@Config(sdk = [34], application = Application::class)
class OpenFromOutsideTest {
    private fun ask(what: String) = Intent().putExtra("open", what)
    private fun page(a: MainActivity): WebView = a.findViewById<ViewGroup>(android.R.id.content).let { v -> (0 until v.childCount).map<Int, View>(v::getChildAt).filterIsInstance<WebView>().single() }
    private fun said(a: MainActivity) = shadowOf(page(a)).lastEvaluatedJavascript.orEmpty()

    @Test fun fresh() {
        val a = Robolectric.buildActivity(MainActivity::class.java, ask("update")).create().get()
        assertTrue(shadowOf(page(a)).lastLoadedUrl.endsWith("index.html#update"))
    }

    @Test fun open() {
        val c = Robolectric.buildActivity(MainActivity::class.java, Intent()).create(); c.get().pageReady()
        c.newIntent(ask("update")); assertTrue(said(c.get()).contains("goOpen('update')"))
    }

    @Test fun closedByThePhone() {
        val c = Robolectric.buildActivity(MainActivity::class.java, ask("widget:old")).create(Bundle()); val a = c.get()
        assertTrue("the old request is not repeated", shadowOf(page(a)).lastLoadedUrl.endsWith("index.html"))
        c.newIntent(ask("widget:m-1")); assertFalse("nobody is there to hear it yet", said(a).contains("goOpen"))
        a.pageReady(); assertTrue(said(a).contains("goOpen('widget:m-1')"))
        page(a).evaluateJavascript("1", null); a.pageReady(); assertEquals("once", "1", said(a))
    }
}
