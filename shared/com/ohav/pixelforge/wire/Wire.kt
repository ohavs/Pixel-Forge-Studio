package com.ohav.pixelforge.wire

import java.io.ByteArrayOutputStream
import java.io.Closeable
import java.io.DataInputStream
import java.io.DataOutputStream
import java.io.File
import java.io.InputStream
import java.io.OutputStream
import java.nio.ByteBuffer
import java.nio.ByteOrder
import java.security.MessageDigest
import java.util.BitSet
import java.util.concurrent.Executors
import java.util.zip.Deflater
import java.util.zip.Inflater
import kotlin.concurrent.thread

// How a watch face travels. The phone cuts the file into pieces and names each one by its content; the watch keeps the
// pieces of earlier faces and asks only for the ones it has never seen. Pieces come over every road that is open at the
// moment, Bluetooth and Wi-Fi together, and either road can finish alone.

/** What is said on the road. */
object Say {
    const val HELLO = 1; const val PLAN = 2; const val MISSING = 3; const val PIECE = 4; const val HAVE = 5; const val PUTTING = 6; const val DONE = 7; const val STOP = 8
}

/** One two-way road between the phone and the watch. */
class Road(val name: String, input: InputStream, output: OutputStream, private val shut: () -> Unit) : Closeable {
    private val from = DataInputStream(input.buffered(1 shl 16))
    private val to = DataOutputStream(output.buffered(1 shl 15))
    private val later = Executors.newSingleThreadExecutor { Thread(it, "road-$name").apply { isDaemon = true } }
    @Volatile var open = true; private set
    @Volatile var bytes = 0L; private set

    fun send(kind: Int, body: ByteArray = ByteArray(0)) = synchronized(to) {
        to.writeByte(kind); to.writeInt(body.size); to.write(body); to.flush(); bytes += body.size + 5L
    }

    /** Never makes the caller wait for a slow road. */
    fun post(kind: Int, body: ByteArray = ByteArray(0)) {
        if (open) runCatching { later.execute { runCatching { send(kind, body) } } }
    }

    fun read(): Pair<Int, ByteArray> {
        val kind = from.readByte().toInt(); val size = from.readInt()
        check(size in 0..MOST) { "a frame of $size" }
        return kind to ByteArray(size).also(from::readFully)
    }

    override fun close() { open = false; later.shutdown(); runCatching(shut) }

    /** Lets what was posted leave, then closes. With [linger] the other side gets that long to hear it and close first: closing a Bluetooth channel throws away what is still inside. */
    fun finish(linger: Long = 0) {
        later.shutdown(); runCatching { later.awaitTermination(3, java.util.concurrent.TimeUnit.SECONDS) }
        val t = System.nanoTime(); while (open && (System.nanoTime() - t) / 1_000_000 < linger) Thread.sleep(40)
        close()
    }

    private companion object { const val MOST = 4 shl 20 }
}

fun nameOf(b: ByteArray, at: Int = 0, size: Int = b.size): Long =
    ByteBuffer.wrap(MessageDigest.getInstance("SHA-256").apply { update(b, at, size) }.digest()).long

class Piece(val name: Long, val size: Int)

/** Everything needed to put the file together again: its own name, the push token and the pieces in order. */
class Plan(val sha: ByteArray, val token: String, val pieces: List<Piece>) {
    val key get() = sha.joinToString("") { "%02x".format(it) }
    fun bytes(): ByteArray = ByteArrayOutputStream().also { b ->
        DataOutputStream(b).run { write(sha); writeUTF(token); writeInt(pieces.size); pieces.forEach { writeLong(it.name); writeShort(it.size) } }
    }.toByteArray()

    companion object {
        const val STEP = 24 * 1024 // a quarter of a second on slow Bluetooth
        fun read(b: ByteArray) = DataInputStream(b.inputStream()).run {
            val sha = ByteArray(32).also(::readFully); val token = readUTF()
            Plan(sha, token, List(readInt()) { Piece(readLong(), readUnsignedShort()) })
        }

        /** Cuts at the borders of the files inside the package, so a picture that did not change keeps its name wherever it moved to. */
        fun cut(apk: ByteArray, token: String): Plan {
            val cuts = sortedSetOf(0, apk.size); var last = 0
            fun fill(a: Int, b: Int) { var p = a; while (p < b) { cuts += p; p += STEP }; cuts += b }
            for ((a, b) in files(apk)) if (b - a >= 1500 && a >= last) { fill(last, a); fill(a, b); last = b }
            fill(last, apk.size)
            val at = cuts.toIntArray()
            return Plan(MessageDigest.getInstance("SHA-256").digest(apk), token, (0 until at.size - 1).map { Piece(nameOf(apk, at[it], at[it + 1] - at[it]), at[it + 1] - at[it]) })
        }

        private fun files(zip: ByteArray): List<Pair<Int, Int>> = runCatching {
            val b = ByteBuffer.wrap(zip).order(ByteOrder.LITTLE_ENDIAN)
            var end = zip.size - 22; while (end >= 0 && b.getInt(end) != 0x06054b50) end--
            var p = b.getInt(end + 16)
            List(b.getShort(end + 10).toInt() and 0xffff) {
                check(b.getInt(p) == 0x02014b50); fun u(at: Int) = b.getShort(at).toInt() and 0xffff
                val size = b.getInt(p + 20); val head = b.getInt(p + 42); val from = head + 30 + u(head + 26) + u(head + 28)
                p += 46 + u(p + 28) + u(p + 30) + u(p + 32); from to from + size
            }.sortedBy { it.first }
        }.getOrDefault(emptyList())
    }
}

/** A piece on the road: its number, then the bytes, squeezed when that helps. */
private fun pack(i: Int, b: ByteArray, at: Int, size: Int): ByteArray {
    val z = ByteArray(size); val d = Deflater(6, true); d.setInput(b, at, size); d.finish()
    val n = d.deflate(z); val small = d.finished() && n < size * 9 / 10; d.end()
    return ByteBuffer.allocate(5 + if (small) n else size).putInt(i).put(if (small) 1 else 0).put(if (small) z else b, if (small) 0 else at, if (small) n else size).array()
}

private fun unpack(b: ByteArray, size: Int): ByteArray =
    if (b[4].toInt() == 0) b.copyOfRange(5, b.size) else ByteArray(size).also { o -> Inflater(true).run { setInput(b, 5, b.size - 5); inflate(o); end() } }

class Stopped : Exception("stopped")
class RoadLost : Exception("no road to the watch")
/** The whole face reached the watch, and how it went from there nobody heard. */
class Unsaid : Exception("the watch has the face and does not say how it went")

/** The phone's side. Roads may open before the file is ready, and join or fall at any time. */
class Courier(private val progress: (Float, Boolean) -> Unit = { _, _ -> }) : Closeable {
    private val lock = Object()
    private val roads = ArrayList<Road>()
    private val sent = HashMap<Road, BitSet>()
    private var file: ByteArray? = null
    private var plan: Plan? = null
    private lateinit var starts: IntArray
    private var missing: BitSet? = null
    private val have = BitSet()
    private var answer: String? = null
    private var stopped = false
    private val told = Object()
    private var best = 0f
    private var putting = false
    private var heard = System.nanoTime() // when the watch last said anything
    private var gone = false
    private var asked = 0L
    /** Asks the watch how it went, not over the roads: the last word may be lost with them. The answer comes to [hear] or [lost]. */
    @Volatile var ask: (() -> Unit)? = null
    /** How long the watch may stay silent once it has everything, in ms. */
    @Volatile var unsaid = 45_000L
    private val born = System.nanoTime()
    private val story = StringBuilder()
    private fun note(s: String) { synchronized(story) { story.append(" | ").append((System.nanoTime() - born) / 1_000_000).append(' ').append(s) } }

    /** What happened on the way, for the journal. */
    val log get() = synchronized(story) { story.toString() }

    /** The name of the file on its way, empty before there is one. */
    val key get() = synchronized(lock) { plan?.key ?: "" }

    fun add(road: Road) {
        synchronized(lock) { if (stopped || answer != null) { road.close(); return }; roads += road; sent[road] = BitSet(); heard = System.nanoTime(); lock.notifyAll() }
        note("${road.name} open")
        thread(name = "courier-in-${road.name}", isDaemon = true) { listen(road) }
        thread(name = "courier-out-${road.name}", isDaemon = true) { carry(road) }
    }

    /** Hands over the file and waits for the watch's answer. */
    fun give(apk: ByteArray, token: String, patience: Long = 20_000): String {
        val p = Plan.cut(apk, token)
        note("plan ${apk.size / 1024} KB in ${p.pieces.size}")
        synchronized(lock) {
            file = apk; starts = IntArray(p.pieces.size).also { s -> var a = 0; p.pieces.forEachIndexed { i, x -> s[i] = a; a += x.size } }; plan = p; lock.notifyAll()
            var quiet = System.nanoTime(); var all = 0L; heard = quiet; fun since(t: Long) = (System.nanoTime() - t) / 1_000_000
            while (true) {
                answer?.let { return it }
                if (stopped) throw Stopped()
                if (missing?.let { m -> (m.clone() as BitSet).apply { andNot(have) }.isEmpty } == true) { // only its word is missing now, and that needs no road
                    if (all == 0L) all = System.nanoTime()
                    if (gone) throw RoadLost()
                    if (since(heard) > unsaid || since(all) > MOST) throw Unsaid()
                    if (since(heard) > 2500) inquire()
                } else {
                    if (roads.isNotEmpty()) quiet = System.nanoTime() else if (missing != null && since(quiet) > 2500) inquire()
                    // a Wi-Fi that was switched off at the other end looks open for ever
                    if (since(quiet) > patience || since(heard) > patience + 5000) throw RoadLost()
                }
                lock.wait(500)
            }
        }
    }

    /** The watch's word by another way: how it went, or null while it is still putting the face on. */
    fun hear(text: String?) { synchronized(lock) { heard = System.nanoTime(); if (text != null && answer == null) { answer = text; note("told") }; lock.notifyAll() } }
    /** The watch knows nothing of this face: it has to be sent again. */
    fun lost() = synchronized(lock) { gone = true; note("not known there"); lock.notifyAll() }

    private fun inquire() {
        val a = ask ?: return; if ((System.nanoTime() - asked) / 1_000_000 < 2500) return
        asked = System.nanoTime(); note("asks how it went"); thread(isDaemon = true) { runCatching(a) }
    }

    private fun carry(road: Road) { try {
        val p = synchronized(lock) { while (plan == null && road.open) lock.wait(1000); plan }
        if (p != null && road.open) {
            road.send(Say.PLAN, p.bytes())
            while (road.open) {
                val i = synchronized(lock) { var n = next(road); while (n == -1 && road.open && answer == null) { lock.wait(1000); n = next(road) }; if (answer != null) -2 else n }
                if (i < 0) break
                road.send(Say.PIECE, pack(i, file!!, starts[i], p.pieces[i].size))
            }
        }
    } catch (e: Exception) { fall(road, e) } }

    /** Something nobody has carried yet; when all is on its way, whatever has not been confirmed. */
    private fun next(road: Road): Int {
        val m = missing ?: return -1; var again = -1
        var i = m.nextSetBit(0)
        while (i >= 0) {
            if (!have[i] && !sent.getValue(road)[i]) { if (sent.values.none { it[i] }) { sent.getValue(road).set(i); return i }; if (again < 0) again = i }
            i = m.nextSetBit(i + 1)
        }
        if (again >= 0) sent.getValue(road).set(again)
        return again
    }

    private fun listen(road: Road) {
        try {
            while (true) {
                val (kind, b) = road.read()
                synchronized(lock) {
                    heard = System.nanoTime()
                    when (kind) {
                        Say.MISSING -> BitSet.valueOf(b).let { m ->
                            missing?.let { have.or((it.clone() as BitSet).apply { andNot(m) }) } ?: run { missing = m; note("${road.name} asks for ${part(m)} KB") }
                        }
                        Say.HAVE -> ByteBuffer.wrap(b).let { while (it.hasRemaining()) have.set(it.int) }
                        Say.PUTTING -> note("putting on")
                        Say.DONE -> { answer = String(b); note("done") }
                    }
                    lock.notifyAll()
                }
                if (kind == Say.HAVE || kind == Say.PUTTING) synchronized(told) { if (kind == Say.PUTTING) putting = true; val now = if (putting) 1f else share(); if (now >= best) { best = now; progress(now, putting) } } // two roads may tell it out of order
            }
        } catch (e: Exception) { fall(road, e) }
    }

    private fun part(s: BitSet): Int { var n = 0L; plan?.pieces?.forEachIndexed { i, x -> if (s[i]) n += x.size }; return (n / 1024).toInt() }
    private fun share(): Float = synchronized(lock) { val m = missing ?: return 0f; var all = 1L; var got = 1L; plan?.pieces?.forEachIndexed { i, x -> if (m[i]) { all += x.size; if (have[i]) got += x.size } }; got.toFloat() / all }

    private fun fall(road: Road, e: Exception) {
        synchronized(lock) { if (!roads.remove(road)) return; sent.remove(road); lock.notifyAll() }
        note("${road.name} closed after ${road.bytes / 1024} KB" + if (answer == null && !stopped) " (${e.javaClass.simpleName})" else "")
        road.close()
    }

    fun stop() { val l = synchronized(lock) { stopped = true; lock.notifyAll(); roads.toList() }; l.forEach { it.post(Say.STOP); thread(isDaemon = true) { it.finish() } } }
    override fun close() { val l = synchronized(lock) { if (answer == null) stopped = true; lock.notifyAll(); roads.toList() }; l.forEach { thread(isDaemon = true) { it.finish() } } }

    private companion object { const val MOST = 75_000L } // for putting the face on, even when the watch says it is still busy
}

/** The pieces the watch has seen, oldest thrown away first. */
class Shelf(private val dir: File, private val most: Long = 48L shl 20) {
    init { dir.mkdirs() }
    private fun at(n: Long) = File(dir, "%016x".format(n))
    fun has(p: Piece) = at(p.name).length() == p.size.toLong()
    fun get(p: Piece): ByteArray = at(p.name).run { setLastModified(System.currentTimeMillis()); readBytes() }
    fun put(p: Piece, b: ByteArray): Boolean {
        if (b.size != p.size || nameOf(b) != p.name) return false
        val t = File(dir, "%016x.%d".format(p.name, Thread.currentThread().id)); t.writeBytes(b); return t.renameTo(at(p.name))
    }
    fun tidy() { var sum = 0L; dir.listFiles()?.sortedByDescending { it.lastModified() }?.forEach { sum += it.length(); if (sum > most) it.delete() } }
}

/** The watch's side. [same] answers for a face that is already on the watch, [install] puts a new one on. */
class Receiver(private val shelf: Shelf, private val out: File, private val same: (Plan) -> String?, private val install: (Plan, File) -> String, private val said: (String) -> Unit = {}) {
    private val lock = Object()
    private val roads = ArrayList<Road>()
    private var plan: Plan? = null
    private val wants = HashMap<Long, MutableList<Int>>()
    private var stopped = false

    fun add(road: Road) {
        synchronized(lock) { if (stopped) { road.close(); return }; roads += road; lock.notifyAll() }
        thread(name = "receiver-${road.name}", isDaemon = true) { listen(road) }
    }

    private fun missing(): ByteArray = synchronized(lock) { BitSet().also { b -> wants.values.forEach { l -> b.set(l[0]) } }.toByteArray() }

    private fun listen(road: Road) {
        try {
            road.send(Say.HELLO)
            while (true) {
                val (kind, b) = road.read()
                when (kind) {
                    Say.PLAN -> {
                        synchronized(lock) {
                            if (plan == null) { val p = Plan.read(b); p.pieces.forEachIndexed { i, x -> if (x.name in wants || !shelf.has(x)) wants.getOrPut(x.name) { ArrayList() } += i }; plan = p; lock.notifyAll() }
                        }
                        road.send(Say.MISSING, missing())
                    }
                    Say.PIECE -> {
                        val i = ByteBuffer.wrap(b).int; val p = plan!!.pieces[i]
                        if (synchronized(lock) { p.name in wants } && shelf.put(p, unpack(b, p.size))) synchronized(lock) { wants.remove(p.name); lock.notifyAll() }
                        tell(Say.HAVE, ByteBuffer.allocate(4).putInt(i).array())
                    }
                    Say.STOP -> synchronized(lock) { stopped = true; lock.notifyAll() }
                }
            }
        } catch (e: Exception) { synchronized(lock) { roads.remove(road); lock.notifyAll() }; road.close() }
    }

    private fun tell(kind: Int, b: ByteArray = ByteArray(0)) = synchronized(lock) { roads.toList() }.forEach { it.post(kind, b) }

    /** Waits for a whole face and puts it on. False when it was called off or no road stayed open for [patience]. */
    fun run(patience: Long = 15_000, most: Long = 240_000): Boolean {
        val born = System.nanoTime(); var quiet = born; fun since(t: Long) = (System.nanoTime() - t) / 1_000_000
        val p = synchronized(lock) {
            while (!stopped && (plan == null || wants.isNotEmpty())) {
                if (roads.isNotEmpty()) quiet = System.nanoTime()
                if (since(quiet) > patience || since(born) > most) stopped = true else lock.wait(500)
            }
            if (stopped) null else plan
        }
        try {
            if (p == null) return false
            val text = same(p) ?: run {
                tell(Say.PUTTING); val sum = MessageDigest.getInstance("SHA-256")
                out.outputStream().buffered().use { o -> p.pieces.forEach { x -> shelf.get(x).let { sum.update(it); o.write(it) } } }
                if (sum.digest().contentEquals(p.sha)) install(p, out) else "שגיאה: pieces do not add up"
            }
            tell(Say.DONE, text.toByteArray()); runCatching { said(text) }; return true
        } finally {
            val left = synchronized(lock) { stopped = true; roads.toList() }; left.map { r -> thread(isDaemon = true) { r.finish(if (p == null) 0 else 2000) } }.forEach { it.join(6000) }
            shelf.tidy()
        }
    }
}
