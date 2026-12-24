package com.ohav.pixelforge.link

import org.conscrypt.Conscrypt
import java.io.ByteArrayOutputStream
import java.io.Closeable
import java.io.DataInputStream
import java.io.EOFException
import java.io.File
import java.io.IOException
import java.math.BigInteger
import java.net.InetSocketAddress
import java.net.Socket
import java.net.SocketTimeoutException
import java.nio.ByteBuffer
import java.nio.ByteOrder
import java.security.KeyFactory
import java.security.KeyPairGenerator
import java.security.Principal
import java.security.PrivateKey
import java.security.SecureRandom
import java.security.Signature
import java.security.cert.CertificateFactory
import java.security.cert.X509Certificate
import java.security.interfaces.RSAPublicKey
import java.security.spec.PKCS8EncodedKeySpec
import java.text.SimpleDateFormat
import java.util.Base64
import java.util.Date
import java.util.Locale
import java.util.TimeZone
import javax.crypto.Cipher
import javax.crypto.Mac
import javax.crypto.spec.GCMParameterSpec
import javax.crypto.spec.SecretKeySpec
import javax.net.ssl.SSLContext
import javax.net.ssl.SSLEngine
import javax.net.ssl.SSLSocket
import javax.net.ssl.X509ExtendedKeyManager
import javax.net.ssl.X509TrustManager

/** What went wrong, in one word the page turns into a sentence: code, reach, apart, unpaired, where, old, notwatch, install, lost. */
class LinkException(val why: String, detail: String = "", cause: Throwable? = null) : IOException("$why $detail".trim(), cause)

/** This phone's identity towards the watch: made once, kept in the app's private files. The watch remembers it after pairing. */
class LinkKey private constructor(private val key: PrivateKey, private val cert: X509Certificate) {
    /** The public key the way adb writes it, with a name shown in the watch's list of paired devices. */
    internal fun forAdb(name: String): ByteArray {
        val n = (cert.publicKey as RSAPublicKey).modulus
        val word = BigInteger.ONE.shiftLeft(32)
        val b = ByteBuffer.allocate(524).order(ByteOrder.LITTLE_ENDIAN)
        b.putInt(64).putInt((word - n.mod(word).modInverse(word)).toInt())
        for (v in listOf(n, BigInteger.ONE.shiftLeft(4096).mod(n))) b.put(v.toByteArray().reversedArray().copyOf(257).copyOf(256))
        b.putInt((cert.publicKey as RSAPublicKey).publicExponent.toInt())
        return (Base64.getEncoder().encodeToString(b.array()) + " " + name + "\u0000").toByteArray()
    }

    /** TLS 1.3 with our certificate. Both sides are known by key and pairing code, not by a certificate authority. */
    internal fun tls(): SSLContext = SSLContext.getInstance("TLSv1.3", Conscrypt.newProvider()).apply {
        init(arrayOf(object : X509ExtendedKeyManager() {
            override fun getClientAliases(t: String?, i: Array<out Principal>?) = arrayOf("rega")
            override fun chooseClientAlias(t: Array<out String>?, i: Array<out Principal>?, s: Socket?) = "rega"
            override fun chooseEngineClientAlias(t: Array<out String>?, i: Array<out Principal>?, e: SSLEngine?) = "rega"
            override fun getServerAliases(t: String?, i: Array<out Principal>?) = null
            override fun chooseServerAlias(t: String?, i: Array<out Principal>?, s: Socket?) = null
            override fun getCertificateChain(a: String?) = arrayOf(cert)
            override fun getPrivateKey(a: String?) = key
        }), arrayOf(object : X509TrustManager {
            override fun checkClientTrusted(c: Array<out X509Certificate>?, t: String?) = Unit
            override fun checkServerTrusted(c: Array<out X509Certificate>?, t: String?) = Unit
            override fun getAcceptedIssuers() = emptyArray<X509Certificate>()
        }), SecureRandom())
    }

    companion object {
        @Synchronized
        fun load(dir: File): LinkKey {
            val k = File(dir, "key")
            val c = File(dir, "cert")
            if (!k.exists() || !c.exists()) {
                dir.mkdirs()
                val pair = KeyPairGenerator.getInstance("RSA").apply { initialize(2048) }.generateKeyPair()
                c.writeBytes(selfSigned(pair.public.encoded, pair.private))
                k.writeBytes(pair.private.encoded)
            }
            return LinkKey(
                KeyFactory.getInstance("RSA").generatePrivate(PKCS8EncodedKeySpec(k.readBytes())),
                c.inputStream().use { CertificateFactory.getInstance("X.509").generateCertificate(it) as X509Certificate },
            )
        }

        private fun selfSigned(publicKey: ByteArray, key: PrivateKey): ByteArray {
            fun der(tag: Int, vararg parts: ByteArray): ByteArray {
                val body = parts.fold(ByteArray(0)) { a, b -> a + b }
                val n = body.size
                val size = when { n < 128 -> byteArrayOf(n.toByte()); n < 256 -> byteArrayOf(0x81.toByte(), n.toByte()); else -> byteArrayOf(0x82.toByte(), (n shr 8).toByte(), n.toByte()) }
                return byteArrayOf(tag.toByte()) + size + body
            }
            fun bytes(vararg v: Int) = ByteArray(v.size) { v[it].toByte() }
            val algorithm = der(0x30, der(0x06, bytes(0x2a, 0x86, 0x48, 0x86, 0xf7, 0x0d, 0x01, 0x01, 0x0b)), der(0x05)) // SHA256withRSA
            val name = der(0x30, der(0x31, der(0x30, der(0x06, bytes(0x55, 4, 3)), der(0x0c, "Rega".toByteArray()))))
            val time = SimpleDateFormat("yyyyMMddHHmmss'Z'", Locale.US).apply { timeZone = TimeZone.getTimeZone("UTC") }
            val day = 86_400_000L
            val now = System.currentTimeMillis()
            val valid = der(0x30, *listOf(now - 2 * day, now + 10_000 * day).map { der(0x18, time.format(Date(it)).toByteArray()) }.toTypedArray())
            val body = der(0x30, der(0xa0, der(0x02, bytes(2))), der(0x02, BigInteger(63, SecureRandom()).setBit(0).toByteArray()), algorithm, name, valid, name, publicKey)
            val sign = Signature.getInstance("SHA256withRSA").apply { initSign(key); update(body) }.sign()
            return der(0x30, body, algorithm, der(0x03, bytes(0), sign))
        }
    }
}

/** "No route" to an address of our own network: the network itself keeps its devices from talking to each other, as offices and guest networks do. */
private fun apart(e: Throwable): Boolean = generateSequence(e) { it.cause }.any { "EHOSTUNREACH" in it.message.orEmpty() || it is java.net.NoRouteToHostException }

private fun dial(host: String, port: Int): Socket = Socket().apply {
    try {
        tcpNoDelay = true
        connect(InetSocketAddress(host, port), 6000)
        soTimeout = 15_000
    } catch (e: IOException) { close(); throw LinkException(if (apart(e)) "apart" else "reach", "$host:$port", e) }
}

private fun LinkKey.secure(plain: Socket, host: String, port: Int): SSLSocket =
    (tls().socketFactory.createSocket(plain, host, port, true) as SSLSocket).apply { useClientMode = true; startHandshake() }

/** Pairing with the six digits the watch shows. After it the watch knows this phone's key for good. */
object Pairing {
    private const val PEER = 8192

    fun run(host: String, port: Int, code: String, key: LinkKey, name: String) {
        val socket = dial(host, port)
        socket.use {
            val s = try { key.secure(socket, host, port) } catch (e: IOException) { throw LinkException("reach", "pairing", e) }
            try {
                // The code is mixed with this connection's own secret, so nobody can sit in the middle.
                val password = code.toByteArray() + Conscrypt.exportKeyingMaterial(s, "adb-label\u0000", null, 64)
                val spake = Spake(password, "adb pair client\u0000", "adb pair server\u0000", first = true)
                val input = DataInputStream(s.inputStream)
                fun send(type: Int, b: ByteArray) = s.outputStream.run { write(ByteBuffer.allocate(6 + b.size).put(1).put(type.toByte()).putInt(b.size).put(b).array()); flush() }
                fun read(type: Int): ByteArray {
                    val head = ByteArray(6).also(input::readFully)
                    val n = ByteBuffer.wrap(head, 2, 4).int
                    if (head[0].toInt() != 1 || head[1].toInt() != type || n !in 1..2 * PEER) throw LinkException("reach", "pairing answer")
                    return ByteArray(n).also(input::readFully)
                }
                send(0, spake.message)
                val aes = SecretKeySpec(hkdf(spake.key(read(0)), "adb pairing_auth aes-128-gcm key".toByteArray(), 16), "AES")
                fun gcm(mode: Int, b: ByteArray) = Cipher.getInstance("AES/GCM/NoPadding").run { init(mode, aes, GCMParameterSpec(128, ByteArray(12))); doFinal(b) }
                send(1, gcm(Cipher.ENCRYPT_MODE, (byteArrayOf(0) + key.forAdb(name)).copyOf(PEER)))
                gcm(Cipher.DECRYPT_MODE, read(1)) // proves the watch used the same code
            } catch (e: LinkException) {
                throw e
            } catch (e: SocketTimeoutException) {
                throw LinkException("reach", "pairing", e)
            } catch (e: Exception) { // a wrong code: the watch hangs up, or its answer does not open
                throw LinkException("code", "", e)
            }
        }
    }

    internal fun hkdf(secret: ByteArray, info: ByteArray, size: Int): ByteArray {
        fun mac(k: ByteArray, b: ByteArray) = Mac.getInstance("HmacSHA256").run { init(SecretKeySpec(k, "HmacSHA256")); doFinal(b) }
        return mac(mac(ByteArray(32), secret), info + 1).copyOf(size)
    }
}

/** One connection to a paired watch: run a command, stream a file into it. */
class Adb private constructor(private val socket: Socket, private val max: Int) : Closeable {
    private class Message(val command: Int, val a: Int, val b: Int, val data: ByteArray)
    private var id = 0

    /** Runs a command on the watch, feeding it [size] bytes from [feed]; returns what it printed. */
    fun run(command: String, feed: File? = null, progress: (Float) -> Unit = {}): String {
        val mine = ++id
        val out = ByteArrayOutputStream()
        write(socket, OPEN, mine, 0, "exec:$command\u0000".toByteArray())
        var theirs = 0
        var closed = false
        fun step(): Int { // handles one message of this stream and says which it was
            val m = read(socket)
            if (m.b != mine) return 0
            when (m.command) {
                OKAY -> theirs = m.a
                WRTE -> { out.write(m.data); write(socket, OKAY, mine, m.a) }
                CLSE -> { if (theirs != 0) write(socket, CLSE, mine, m.a); closed = true }
            }
            return m.command
        }
        while (theirs == 0 && !closed) step()
        feed?.inputStream()?.use { file ->
            val total = feed.length().toFloat()
            var sent = 0L
            val part = ByteArray(minOf(max, 65536))
            while (!closed) {
                val n = file.read(part)
                if (n < 0) break
                write(socket, WRTE, mine, theirs, part.copyOf(n))
                while (!closed && step() != OKAY) Unit
                sent += n
                progress(sent / total)
            }
        }
        while (!closed) step()
        return out.toString("UTF-8").trim()
    }

    override fun close() = runCatching { socket.close() }.let { }

    companion object {
        private const val CNXN = 0x4e584e43
        private const val STLS = 0x534c5453
        private const val OPEN = 0x4e45504f
        private const val OKAY = 0x59414b4f
        private const val WRTE = 0x45545257
        private const val CLSE = 0x45534c43
        private const val VERSION = 0x01000001

        /** Right after pairing the watch is still writing our key down, and turns us away for a moment as if we never met. */
        fun connectAfterPairing(host: String, port: Int, key: LinkKey): Adb {
            repeat(12) {
                try { return connect(host, port, key) } catch (e: LinkException) { if (e.why != "unpaired") throw e }
                Thread.sleep(700)
            }
            return connect(host, port, key)
        }

        fun connect(host: String, port: Int, key: LinkKey): Adb {
            val plain = dial(host, port)
            try {
                write(plain, CNXN, VERSION, 1 shl 20, "host::features=shell_v2,cmd".toByteArray())
                if (read(plain).command != STLS) throw LinkException("reach", "not a wireless debugging port")
                write(plain, STLS, 0x01000000, 0)
                val hello = try {
                    val s = key.secure(plain, host, port)
                    s to read(s)
                } catch (e: SocketTimeoutException) {
                    throw LinkException("reach", "connect", e)
                } catch (e: IOException) { throw LinkException("unpaired", "", e) } // the watch hangs up on a key it does not know
                if (hello.second.command != CNXN) throw LinkException("unpaired")
                hello.first.soTimeout = 150_000 // installing compiles the app on the watch
                return Adb(hello.first, hello.second.b)
            } catch (e: LinkException) {
                plain.close(); throw e
            } catch (e: IOException) { plain.close(); throw LinkException("reach", "", e) }
        }

        private fun write(s: Socket, command: Int, a: Int, b: Int, data: ByteArray = ByteArray(0)) {
            val m = ByteBuffer.allocate(24 + data.size).order(ByteOrder.LITTLE_ENDIAN)
            m.putInt(command).putInt(a).putInt(b).putInt(data.size).putInt(data.sumOf { it.toInt() and 255 }).putInt(command.inv()).put(data)
            s.getOutputStream().run { write(m.array()); flush() }
        }

        private fun read(s: Socket): Message {
            fun take(n: Int) = ByteArray(n).also { b ->
                var at = 0
                while (at < n) { val r = s.getInputStream().read(b, at, n - at); if (r < 0) throw EOFException(); at += r }
            }
            val h = ByteBuffer.wrap(take(24)).order(ByteOrder.LITTLE_ENDIAN)
            val (command, a, b, n) = List(4) { h.int }
            h.int
            if (h.int != command.inv() || n !in 0..(1 shl 21)) throw IOException("not adb")
            return Message(command, a, b, take(n))
        }
    }
}

/** Puts the watch app on the watch and gives it the two permissions it needs, so nothing is left to do there. */
object WatchInstaller {
    private const val APP = "com.ohav.pixelforge"

    fun install(adb: Adb, apk: File, progress: (Float) -> Unit) = try {
        steps(adb, apk, progress)
    } catch (e: LinkException) {
        throw e
    } catch (e: IOException) { throw LinkException("lost", "", e) }

    private fun steps(adb: Adb, apk: File, progress: (Float) -> Unit) {
        if ("watch" !in adb.run("getprop ro.build.characteristics")) throw LinkException("notwatch")
        val sdk = adb.run("getprop ro.build.version.sdk").toIntOrNull() ?: 0
        if (sdk < 36) throw LinkException("old", "$sdk")
        fun put() = adb.run("cmd package install -r -S ${apk.length()}", apk, progress)
        var said = put()
        if ("UPDATE_INCOMPATIBLE" in said) { // a copy signed with another key: only a fresh install can replace it
            adb.run("cmd package uninstall $APP")
            said = put()
        }
        if (!said.startsWith("Success") && "VERSION_DOWNGRADE" !in said) throw LinkException("install", said.take(200))
        for (p in listOf("PUSH_WATCH_FACES", "SET_PUSHED_WATCH_FACE_AS_ACTIVE")) adb.run("pm grant $APP com.google.wear.permission.$p")
        adb.run("appops set $APP REQUEST_INSTALL_PACKAGES allow") // from now on it brings itself up to date, see Renewal
        adb.run("am start -n $APP/.wear.MainActivity") // a first run, so the phone can reach it from now on
    }
}
