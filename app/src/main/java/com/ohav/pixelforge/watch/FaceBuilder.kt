package com.ohav.pixelforge.watch

import android.content.Context
import android.security.keystore.KeyGenParameterSpec
import android.security.keystore.KeyProperties
import com.android.apksig.ApkSigner
import com.google.android.wearable.watchface.validator.client.DwfValidatorFactory
import java.io.File
import java.security.KeyPairGenerator
import java.security.KeyStore
import java.security.PrivateKey
import java.security.cert.X509Certificate
import java.util.zip.CRC32
import java.util.zip.ZipEntry
import java.util.zip.ZipFile
import java.util.zip.ZipOutputStream

/** A pushable watch face: APK on disk + its Watch Face Push validation token. */
class BuiltFace(val apk: File, val token: String)

/**
 * Builds watch faces on the phone: swaps the face XML inside the CI-built template APK,
 * signs it with a device key (Android Keystore) and validates it to get a push token.
 */
object FaceBuilder {
    private const val TEMPLATE = "custom_template"
    private const val KEY_ALIAS = "watchface_signing"

    /** Where the time of the last build went, for the journal. */
    @Volatile var laps = ""; private set

    /** The template exactly as CI built and validated it. */
    fun template(context: Context, name: String = TEMPLATE): BuiltFace {
        val apk = File(context.cacheDir, "$name.apk")
        context.assets.open("$TEMPLATE.apk").use { input -> apk.outputStream().use { input.copyTo(it) } }
        return BuiltFace(apk, context.assets.open("${TEMPLATE}_token.txt").bufferedReader().readText().trim())
    }

    private fun shelf(context: Context) = File(context.cacheDir, "faces").apply { mkdirs() }

    /** A face that was built before, by the name of its design. */
    fun kept(context: Context, key: String): BuiltFace? {
        val apk = File(shelf(context), "$key.apk"); val token = File(shelf(context), "$key.token")
        return if (key.matches(Regex("[a-z0-9]{6,40}")) && apk.exists() && token.exists()) { apk.setLastModified(System.currentTimeMillis()); BuiltFace(apk, token.readText()) } else null
    }

    fun keep(context: Context, key: String, face: BuiltFace): BuiltFace {
        val dir = shelf(context); val apk = File(dir, "$key.apk")
        face.apk.copyTo(apk, overwrite = true); File(dir, "$key.token").writeText(face.token)
        dir.listFiles { f -> f.name.endsWith(".apk") }?.sortedByDescending { it.lastModified() }?.drop(12)?.forEach { it.delete(); File(dir, it.name.removeSuffix(".apk") + ".token").delete() }
        return BuiltFace(apk, face.token)
    }

    /**
     * [files]: folder with the face's pictures by slot name (s000, s001, …) and "preview". The face is written beside them.
     * [dropped]: asked between the steps, true when nobody needs this face any more.
     */
    fun build(context: Context, faceXml: String, files: File, dropped: () -> Boolean = { false }): BuiltFace {
        fun go() { if (dropped()) throw InterruptedException("dropped") }
        val template = template(context, "$TEMPLATE-${files.name}").apk
        val unsigned = File(files, "face-unsigned.apk")
        val signed = File(files, "face.apk")
        val t = LongArray(4).also { it[0] = System.nanoTime() }; fun lap(i: Int) { t[i] = System.nanoTime() }
        fill(template, unsigned, faceXml.toByteArray(), files); template.delete(); lap(1); go()
        sign(unsigned, signed); unsigned.delete(); lap(2); go()
        val result = DwfValidatorFactory.create().validate(signed, context.packageName)
        lap(3); laps = "filled ${(t[1] - t[0]) / 1_000_000}, signed ${(t[2] - t[1]) / 1_000_000}, checked ${(t[3] - t[2]) / 1_000_000}"
        check(result.failures().isEmpty()) { result.failures().joinToString("\n") { it.failureMessage() } }
        return BuiltFace(signed, result.validationToken())
    }

    /**
     * Copies the template, dropping old signatures and replacing the raw resource that holds the face XML
     * and the picture slots. Both are found by content, because the build shortens resource paths.
     * What is the same in every face comes first and in one order, so the watch already has that part of the file.
     */
    private fun fill(template: File, out: File, xml: ByteArray, files: File) {
        ZipFile(template).use { zip ->
            ZipOutputStream(out.outputStream().buffered(1 shl 16)).use { zos ->
                var replaced = false
                class Item(val entry: ZipEntry, val bytes: ByteArray, val place: Int, val slot: String)
                val items = zip.entries().asSequence().filter { !it.name.startsWith("META-INF/") }.map { entry ->
                    val bytes = zip.getInputStream(entry).use { it.readBytes() }
                    val slot = if (entry.name.startsWith("res/")) slotOf(bytes) else null
                    val mine = slot?.let { File(files, it) }?.takeIf { it.exists() }
                    when {
                        entry.name.startsWith("res/") && String(bytes, 0, minOf(bytes.size, 300)).contains("<WatchFace ") -> { replaced = true; Item(entry, xml, 3, "") }
                        mine != null -> Item(entry, mine.readBytes(), 2, slot)
                        slot != null -> Item(entry, bytes, 1, slot) // left empty: the last ones first, because faces fill them from the start
                        else -> Item(entry, bytes, 0, "")
                    }
                }.toList()
                for (item in items.sortedWith(compareBy<Item> { it.place }.thenComparator { x, y -> if (x.place == 1) y.slot.compareTo(x.slot) else x.slot.compareTo(y.slot) })) {
                    val entry = item.entry; val bytes = item.bytes
                    val e = ZipEntry(entry.name).apply { method = entry.method }
                    if (entry.method == ZipEntry.STORED) {
                        e.size = bytes.size.toLong(); e.compressedSize = e.size
                        e.crc = CRC32().apply { update(bytes) }.value
                    }
                    zos.putNextEntry(e); zos.write(bytes); zos.closeEntry()
                }
                check(replaced) { "watchface.xml not found in template" }
            }
        }
    }

    /** Name of the slot an empty template picture stands for: it is written after its "pfsl" mark. */
    private fun slotOf(bytes: ByteArray): String? {
        if (bytes.size > 400) return null
        val s = String(bytes, Charsets.ISO_8859_1)
        val i = s.indexOf("pfsl:").takeIf { it >= 0 } ?: return null
        return s.substring(i + 5).takeWhile { it.isLetterOrDigit() }
    }

    /** Signs (v2) with a stable per-device key, so later builds can update the same slot. */
    private fun sign(input: File, output: File) {
        val (key, cert) = identity()
        ApkSigner.Builder(listOf(ApkSigner.SignerConfig.Builder("pixelforge", key, listOf(cert)).build()))
            .setInputApk(input)
            .setOutputApk(output)
            .setMinSdkVersion(33)
            .setV1SigningEnabled(false)
            .setV2SigningEnabled(true)
            .setV3SigningEnabled(false)
            .build()
            .sign()
    }

    /** Makes the key the first time, which takes some phones many seconds: asked for early, so that no design waits for it. */
    @Synchronized
    fun identity(): Pair<PrivateKey, X509Certificate> {
        val ks = KeyStore.getInstance("AndroidKeyStore").apply { load(null) }
        if (!ks.containsAlias(KEY_ALIAS)) {
            KeyPairGenerator.getInstance(KeyProperties.KEY_ALGORITHM_RSA, "AndroidKeyStore").apply {
                initialize(
                    KeyGenParameterSpec.Builder(KEY_ALIAS, KeyProperties.PURPOSE_SIGN)
                        .setKeySize(2048)
                        .setDigests(KeyProperties.DIGEST_SHA256, KeyProperties.DIGEST_SHA512)
                        .setSignaturePaddings(KeyProperties.SIGNATURE_PADDING_RSA_PKCS1)
                        .build(),
                )
            }.generateKeyPair()
        }
        return ks.getKey(KEY_ALIAS, null) as PrivateKey to ks.getCertificate(KEY_ALIAS) as X509Certificate
    }
}
