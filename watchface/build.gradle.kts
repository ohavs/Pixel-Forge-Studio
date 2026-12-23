import java.util.Base64

// Watch Face Format packages (resources only) installed through Watch Face Push.
// Package names must be "<marketplace app id>.watchfacepush.<name>" and signed with a key
// other than the app's, so they use the CI debug key.
plugins {
    id("com.android.application")
}

val buildNumber = (System.getenv("BUILD_NUMBER") ?: "1").toInt()

// The template the phone fills: numbered picture slots, a preview and all watch fonts. The phone finds a
// slot by the "pfsl:<name>" mark after its (transparent, one pixel) picture, since the build renames files.
val slotRes = layout.buildDirectory.dir("slots/res").get().asFile
val studioFonts = rootProject.file("app/src/main/assets/studio/ttf")
val slots = tasks.register("templateSlots") {
    inputs.dir(studioFonts)
    outputs.dir(slotRes)
    doLast {
        slotRes.deleteRecursively()
        val pictures = File(slotRes, "drawable-nodpi").apply { mkdirs() }
        val pixel = Base64.getDecoder().decode("UklGRhoAAABXRUJQVlA4TA0AAAAvAAAAEAcQERGIiP4HAA==")
        for (n in (0 until 640).map { "s%03d".format(it) } + "preview") File(pictures, "$n.webp").writeBytes(pixel + "pfsl:$n;".toByteArray())
        val fonts = File(slotRes, "font").apply { mkdirs() }
        studioFonts.listFiles()!!.filter { it.extension == "ttf" }.forEach { it.copyTo(File(fonts, it.name)) }
    }
}
tasks.named("preBuild") { dependsOn(slots) }

android {
    namespace = "com.ohav.pixelforge.watchfacepush"
    compileSdk = 36

    defaultConfig {
        minSdk = 36
        targetSdk = 36
        versionCode = buildNumber
        versionName = "1.0.$buildNumber"
        resValue("string", "app_name", "Rega")
        // Names of the places a face keeps for other apps, as the watch's own editor lists them.
        for (i in 1..8) resValue("string", "slot$i", "חלק $i")
    }

    flavorDimensions += "face"
    productFlavors {
        // Default face the watch installs together with the watch app. Written by tools/studio/export.cjs.
        create("home") {
            dimension = "face"
            applicationId = "com.ohav.pixelforge.watchfacepush.home"
        }
        // Template the phone fills (raw/watchface.xml, pictures) and re-signs on device.
        create("custom") {
            dimension = "face"
            applicationId = "com.ohav.pixelforge.watchfacepush.custom1"
        }
    }
    sourceSets["custom"].res.srcDir(slotRes)

    buildTypes {
        release {
            signingConfig = signingConfigs.getByName("debug")
            // No code at all: minify strips the dex, which Watch Face Push requires.
            isMinifyEnabled = true
            isShrinkResources = false
            isCrunchPngs = false
        }
    }
}
