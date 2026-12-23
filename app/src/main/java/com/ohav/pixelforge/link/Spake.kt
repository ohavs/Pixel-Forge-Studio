package com.ohav.pixelforge.link

import java.math.BigInteger
import java.security.MessageDigest
import java.security.SecureRandom

/**
 * SPAKE2 over edwards25519, byte for byte as the watch's adbd speaks it (BoringSSL, crypto/curve25519/spake25519).
 * Two sides that typed the same code end up with the same [key]; anyone else learns nothing about the code.
 */
internal class Spake(password: ByteArray, private val me: String, private val them: String, private val first: Boolean) {
    private val secret = le(random(64)).mod(Ed.L).shiftLeft(3) // a multiple of 8 clears small-order points of the other side
    private val hash = sha512(password)
    private val scalar = generateSequence(le(hash).mod(Ed.L)) { it + Ed.L }.first { it.toInt() and 7 == 0 }

    /** What to send to the other side. */
    val message: ByteArray = Ed.encode(Ed.add(Ed.mul(secret, Ed.B), Ed.mul(scalar, if (first) Ed.M else Ed.N)))

    fun key(theirs: ByteArray): ByteArray {
        val q = Ed.add(Ed.decode(theirs), Ed.neg(Ed.mul(scalar, if (first) Ed.N else Ed.M)))
        val shared = Ed.encode(Ed.mul(secret, q))
        val d = MessageDigest.getInstance("SHA-512")
        val names = listOf(me.toByteArray(), them.toByteArray())
        val messages = listOf(message, theirs)
        for (part in (if (first) names + messages else names.reversed() + messages.reversed()) + listOf(shared, hash)) {
            d.update(ByteArray(8) { (part.size.toLong() ushr (8 * it)).toByte() })
            d.update(part)
        }
        return d.digest()
    }

    private companion object {
        fun random(n: Int) = ByteArray(n).also { SecureRandom().nextBytes(it) }
        fun sha512(b: ByteArray): ByteArray = MessageDigest.getInstance("SHA-512").digest(b)
        fun le(b: ByteArray) = BigInteger(1, b.reversedArray())
    }
}

/** The curve, with plain big numbers: a pairing needs six multiplications, so speed does not matter. */
internal object Ed {
    private val P = BigInteger.ONE.shiftLeft(255) - BigInteger.valueOf(19)
    val L: BigInteger = BigInteger.ONE.shiftLeft(252) + BigInteger("27742317777372353535851937790883648493")
    private val D = (BigInteger.valueOf(-121665) * BigInteger.valueOf(121666).modInverse(P)).mod(P)
    private val ROOT = BigInteger.valueOf(2).modPow((P - BigInteger.ONE).shiftRight(2), P) // of -1

    class Point(val x: BigInteger, val y: BigInteger, val z: BigInteger, val t: BigInteger)

    private val ZERO = Point(BigInteger.ZERO, BigInteger.ONE, BigInteger.ONE, BigInteger.ZERO)
    val B = decode(hex("5866666666666666666666666666666666666666666666666666666666666666"))
    val M = decode(hex("5ada7e4bf6ddd9adb6626d32131c6b5c51a1e347a3478f53cfcf441b88eed12e"))
    val N = decode(hex("10e3df0ae37d8e7a99b5fe74b44672103dbddcbd06af680d71329a11693bc778"))

    fun add(p: Point, q: Point): Point {
        val a = ((p.y - p.x) * (q.y - q.x)).mod(P)
        val b = ((p.y + p.x) * (q.y + q.x)).mod(P)
        val c = (p.t * q.t).mod(P) * D.shiftLeft(1)
        val d = (p.z * q.z).shiftLeft(1)
        val e = b - a
        val f = (d - c).mod(P)
        val g = (d + c).mod(P)
        val h = b + a
        return Point((e * f).mod(P), (g * h).mod(P), (f * g).mod(P), (e * h).mod(P))
    }

    fun neg(p: Point) = Point((P - p.x).mod(P), p.y, p.z, (P - p.t).mod(P))

    fun mul(k: BigInteger, p: Point): Point {
        var r = ZERO
        for (i in k.bitLength() - 1 downTo 0) { r = add(r, r); if (k.testBit(i)) r = add(r, p) }
        return r
    }

    fun encode(p: Point): ByteArray {
        val i = p.z.modInverse(P)
        val y = (p.y * i).mod(P)
        val v = if ((p.x * i).mod(P).testBit(0)) y.setBit(255) else y
        return v.toByteArray().reversedArray().copyOf(33).copyOf(32)
    }

    fun decode(b: ByteArray): Point {
        require(b.size == 32)
        val v = BigInteger(1, b.reversedArray())
        val y = v.clearBit(255)
        val yy = (y * y).mod(P)
        val xx = ((yy - BigInteger.ONE) * (D * yy + BigInteger.ONE).modInverse(P)).mod(P)
        var x = xx.modPow((P + BigInteger.valueOf(3)).shiftRight(3), P)
        if ((x * x - xx).mod(P).signum() != 0) x = (x * ROOT).mod(P)
        require((x * x - xx).mod(P).signum() == 0) { "not a point" }
        if (x.testBit(0) != v.testBit(255)) x = (P - x).mod(P)
        return Point(x, y, BigInteger.ONE, (x * y).mod(P))
    }

    private fun hex(s: String) = s.chunked(2).map { it.toInt(16).toByte() }.toByteArray()
}
