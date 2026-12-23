package com.ohav.pixelforge.link

import org.junit.Assert.assertArrayEquals
import org.junit.Assert.assertEquals
import org.junit.Assert.assertFalse
import org.junit.Assume.assumeTrue
import org.junit.Test
import java.io.File
import java.nio.file.Files

class LinkTest {
    private val c = "adb pair client\u0000"
    private val s = "adb pair server\u0000"

    @Test
    fun sameCodeSameKey() {
        val a = Spake("123456".toByteArray(), c, s, true)
        val b = Spake("123456".toByteArray(), s, c, false)
        assertArrayEquals(a.key(b.message), b.key(a.message))
    }

    @Test
    fun otherCodeOtherKey() {
        val a = Spake("123456".toByteArray(), c, s, true)
        val b = Spake("123457".toByteArray(), s, c, false)
        assertFalse(a.key(b.message).contentEquals(b.key(a.message)))
    }

    @Test
    fun curve() { // RFC 8032, test 1: the public key of a known secret
        val h = java.security.MessageDigest.getInstance("SHA-512").digest(hex("9d61b19deffd5a60ba844af492ec2cc44449c5697b326919703bac031cae7f60")).copyOf(32)
        h[0] = (h[0].toInt() and 248).toByte(); h[31] = (h[31].toInt() and 63 or 64).toByte()
        assertEquals("d75a980182b10ab7d54bfed3c964073a0ee172f3daa62325af021a68f707511a", Ed.encode(Ed.mul(java.math.BigInteger(1, h.reversedArray()), Ed.B)).joinToString("") { "%02x".format(it) })
    }

    @Test
    fun keyIsKept() {
        val d = Files.createTempDirectory("link").toFile()
        val a = LinkKey.load(d).forAdb("x")
        assertArrayEquals(a, LinkKey.load(d).forAdb("x"))
        assertEquals(700 + 3, a.size) // 524 bytes in base64, a space, a name, a zero
    }

    /** Against a real watch system (tools/lab/link.sh): pairs with the code on its screen and installs the watch app. */
    @Test
    fun realWatch() {
        val at = System.getenv("LINK_PAIR").orEmpty().split(",")
        assumeTrue(at.size == 4)
        val (pair, port, code, apk) = at
        val key = LinkKey.load(Files.createTempDirectory("link").toFile())
        fun why(f: () -> Unit) = try { f(); "ok" } catch (e: LinkException) { println("LINK ${e.message} / ${e.cause}"); e.why }
        println("LINK unknown phone: " + why { Adb.connect("127.0.0.1", port.toInt(), key).close() })
        assertEquals("ok", why { Pairing.run("127.0.0.1", pair.toInt(), code, key, "rega@lab") })
        val since = System.currentTimeMillis()
        Adb.connectAfterPairing("127.0.0.1", port.toInt(), key).use { adb ->
            println("LINK let in after ${System.currentTimeMillis() - since} ms")
            println("LINK connected to " + adb.run("getprop ro.product.model"))
            var p = 0f
            val t = System.currentTimeMillis()
            WatchInstaller.install(adb, File(apk)) { p = it }
            println("LINK installed, $p of the file, ${System.currentTimeMillis() - t} ms")
            println("LINK " + adb.run("dumpsys package com.ohav.pixelforge | grep -E 'versionName|WATCH_FACE.*granted'").replace("\n", " | "))
        }
    }

    private fun hex(s: String) = s.chunked(2).map { it.toInt(16).toByte() }.toByteArray()
}
