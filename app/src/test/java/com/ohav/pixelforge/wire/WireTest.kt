package com.ohav.pixelforge.wire

import org.junit.Assert.*
import org.junit.Test
import java.io.ByteArrayOutputStream
import java.io.File
import java.io.InputStream
import java.io.OutputStream
import java.net.ServerSocket
import java.net.Socket
import java.util.Random
import java.util.zip.CRC32
import java.util.zip.ZipEntry
import java.util.zip.ZipOutputStream
import kotlin.concurrent.thread

/** A phone and a watch joined by roads of different speeds. */
class WireTest {
    private val rnd = Random(7)
    private val dir = File(System.getProperty("java.io.tmpdir"), "wire${System.nanoTime()}").apply { mkdirs() }
    private fun noise(n: Int) = ByteArray(n).also(rnd::nextBytes)

    private fun apk(files: Map<String, ByteArray>) = ByteArrayOutputStream().also { o ->
        ZipOutputStream(o).use { z -> files.forEach { (n, b) -> z.putNextEntry(ZipEntry(n).apply { method = ZipEntry.STORED; size = b.size.toLong(); crc = CRC32().apply { update(b) }.value }); z.write(b); z.closeEntry() } }
    }.toByteArray()

    /** [rate] in bytes per second towards the watch, [dies] after so many bytes. */
    private class Slow(private val o: OutputStream, private val rate: Int, private val dies: Int, private val end: () -> Unit) : OutputStream() {
        private var n = 0
        override fun write(b: Int) = write(byteArrayOf(b.toByte()), 0, 1)
        override fun write(b: ByteArray, off: Int, len: Int) { if (n + len > dies) { end(); error("the road broke") }; n += len; o.write(b, off, len); if (rate > 0) Thread.sleep(len * 1000L / rate) }
        override fun flush() = o.flush()
    }

    private fun road(name: String, c: Courier, r: Receiver, rate: Int = 0, dies: Int = Int.MAX_VALUE, after: Long = 0) = thread(isDaemon = true) {
        Thread.sleep(after); val s = ServerSocket(0); val a = Socket("127.0.0.1", s.localPort); val b = s.accept()
        c.add(Road(name, a.getInputStream(), Slow(a.getOutputStream(), rate, dies) { a.close() }) { a.close() })
        r.add(Road(name, b.getInputStream(), b.getOutputStream()) { b.close() })
    }

    private var got: ByteArray? = null; private var on: String? = null
    private fun receiver(shelf: Shelf) = Receiver(shelf, File(dir, "got.apk"), { if (it.key == on) "same" else null }, { p, f -> got = f.readBytes(); on = p.key; "ok ${p.token}" })
    private fun trip(shelf: Shelf, apk: ByteArray, roads: (Courier, Receiver) -> Unit): Pair<String, String> {
        val seen = ArrayList<Float>(); val c = Courier { p, _ -> synchronized(seen) { seen += p } }; val r = receiver(shelf); val t = thread { r.run(3000) }; roads(c, r)
        val t0 = System.nanoTime(); val a = c.give(apk, "tok", 3000); c.close(); t.join(8000)
        println("WIRE ${(System.nanoTime() - t0) / 1_000_000} ms: $a${c.log}"); assertFalse(t.isAlive)
        synchronized(seen) { assertEquals(seen.sorted(), seen) }
        return a to c.log
    }

    @Test fun travels() {
        val pics = (0 until 60).associate { "res/p$it.webp" to noise(4000 + it * 900) } + (0 until 300).associate { "res/s$it" to noise(70) } + ("res/x.xml" to ByteArray(90000) { (it % 23).toByte() })
        val a = apk(pics); val shelf = Shelf(File(dir, "shelf"))
        assertEquals("ok tok", trip(shelf, a) { c, r -> road("bt", c, r, 120_000); road("wifi", c, r, 8_000_000, after = 900) }.first); assertArrayEquals(a, got)
        // the very same face: nothing to carry, nothing to install
        got = null; val again = trip(shelf, a) { c, r -> road("bt", c, r, 15_000) }; assertEquals("same", again.first); assertNull(got)
        // one picture changed: only it and what lists it
        val b = apk(pics + ("res/p7.webp" to noise(5200))); val few = trip(shelf, b) { c, r -> road("bt", c, r, 60_000) }; assertArrayEquals(b, got)
        val kb = Regex("asks for (\\d+) KB").find(few.second)!!.groupValues[1].toInt(); assertTrue("$kb KB", kb < 60)
    }

    @Test fun survivesBrokenRoads() {
        val a = apk((0 until 40).associate { "res/p$it.webp" to noise(20000) }); val shelf = Shelf(File(dir, "shelf2"))
        assertEquals("ok tok", trip(shelf, a) { c, r -> road("wifi", c, r, 2_000_000, dies = 200_000); road("bt", c, r, 1_500_000) }.first); assertArrayEquals(a, got)
        // all roads fall: the phone says so, and what arrived is kept for the next time
        val b = apk((0 until 40).associate { "res/q$it.webp" to noise(20000) }); val c = Courier(); val r = receiver(shelf); val t = thread { r.run(1000) }; road("bt", c, r, 0, dies = 500_000)
        try { c.give(b, "tok", 1500); fail() } catch (e: RoadLost) { println("WIRE lost:${c.log}") }; t.join(6000); assertFalse(t.isAlive)
        val rest = trip(shelf, b) { c2, r2 -> road("bt", c2, r2) }; val kb = Regex("asks for (\\d+) KB").find(rest.second)!!.groupValues[1].toInt(); assertTrue("$kb KB", kb < 420); assertArrayEquals(b, got)
    }

    /** A watch that puts the face on, while its last word never leaves it and one road only looks open. */
    private fun mute(shelf: Shelf, apk: ByteArray, more: (Courier) -> Unit): Pair<String?, Long> {
        val c = Courier(); more(c); val r = receiver(shelf); val t = thread { r.run(3000) }; val s = ServerSocket(0); val a = Socket("127.0.0.1", s.localPort); val b = s.accept()
        c.add(Road("wifi", a.getInputStream(), a.getOutputStream()) { a.close() })
        // what the watch says is dropped from the moment everything is there, and the phone never hears that the road is gone
        val deaf = object : OutputStream() {
            override fun write(x: Int) = write(byteArrayOf(x.toByte()), 0, 1)
            override fun write(x: ByteArray, off: Int, len: Int) { if (len > 0 && (x[off].toInt() == Say.DONE || x[off].toInt() == Say.PUTTING)) return; b.getOutputStream().write(x, off, len) }
        }
        r.add(Road("wifi", b.getInputStream(), deaf) { }); val t0 = System.nanoTime()
        val said = try { c.give(apk, "tok", 1500) } catch (e: Unsaid) { null }; c.close(); t.join(9000); assertFalse(t.isAlive)
        println("WIRE mute $said${c.log}"); return said to (System.nanoTime() - t0) / 1_000_000
    }

    @Test(timeout = 60_000) fun hearsOfAFaceWhoseLastWordWasLost() {
        val a = apk((0 until 10).associate { "res/p$it.webp" to noise(20000) }); val shelf = Shelf(File(dir, "shelf4"))
        // asked again by another way, the watch tells
        val (said, ms) = mute(shelf, a) { c -> c.unsaid = 9000; c.ask = { c.hear("ok later") } }; assertEquals("ok later", said); assertTrue("$ms", ms < 8000); assertArrayEquals(a, got)
        // nobody answers at all: the phone stops waiting by itself
        on = null; val (none, late) = mute(shelf, a) { c -> c.unsaid = 4000 }; assertNull(none); assertTrue("$late", late in 3000..9000)
        // a watch that is still busy is given time, one that knows nothing of the face gets it another way
        on = null; var n = 0; val (then, _) = mute(shelf, a) { c -> c.unsaid = 4000; c.ask = { if (++n < 3) c.hear(null) else c.hear("ok at last") } }; assertEquals("ok at last", then); assertEquals(3, n)
        on = null; try { mute(shelf, a) { c -> c.ask = { c.lost() } }; fail() } catch (e: RoadLost) { }
    }

    @Test(timeout = 30_000) fun leavesARoadThatOnlyLooksOpen() {
        val s = ServerSocket(0); val a = Socket("127.0.0.1", s.localPort); s.accept(); val c = Courier(); c.add(Road("wifi", a.getInputStream(), a.getOutputStream()) { a.close() }); val t0 = System.nanoTime()
        try { c.give(apk(mapOf("res/a" to noise(90000))), "tok", 1500); fail() } catch (e: RoadLost) { }; assertTrue((System.nanoTime() - t0) / 1_000_000 < 9000) // before, this one waited for ever
    }

    /** The last piece is confirmed on the slow road after the fast one already said that the face is being put on. */
    @Test(timeout = 30_000) fun beingPutOnIsNotTakenBack() {
        val a = apk((0 until 30).associate { "res/p$it.webp" to noise(9000) }); val seen = ArrayList<Pair<Float, Boolean>>(); val c = Courier { p, on -> synchronized(seen) { seen += p to on } }; val r = receiver(Shelf(File(dir, "shelf5"))); val t = thread { r.run(3000) }
        road("wifi", c, r, 3_000_000); road("bt", c, r, 300_000); c.give(a, "tok"); c.close(); t.join(8000)
        synchronized(seen) { val i = seen.indexOfFirst { it.second }; assertTrue(i >= 0); assertTrue("$seen", seen.drop(i).all { it.second }) }
    }

    @Test fun stops() {
        val a = apk((0 until 40).associate { "res/p$it.webp" to noise(20000) }); val c = Courier(); val r = receiver(Shelf(File(dir, "shelf3"))); var done: Boolean? = null; val t = thread { done = r.run() }
        road("bt", c, r, 50_000); thread { Thread.sleep(900); c.stop() }; val t0 = System.nanoTime()
        try { c.give(a, "tok"); fail() } catch (e: Stopped) { }; assertTrue((System.nanoTime() - t0) / 1_000_000 < 1500); t.join(5000); assertFalse(t.isAlive); assertEquals(false, done); assertNull(got)
    }
}
