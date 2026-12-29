import java.util.Properties

plugins {
    id("com.android.application")
    id("org.jetbrains.kotlin.android")
}

// Signing: CI passes env vars; local builds read keystore.properties (gitignored).
val localSigning = Properties().apply {
    val f = rootProject.file("keystore.properties")
    if (f.exists()) f.inputStream().use { load(it) }
}
fun signingValue(env: String, key: String): String? = System.getenv(env) ?: localSigning.getProperty(key)

// versionCode = CI run number (local builds default to 1).
val buildNumber = (System.getenv("BUILD_NUMBER") ?: localSigning.getProperty("buildNumber") ?: "1").toInt()

// Template watch face (+ CI token) the phone customizes and pushes to the watch.
val wfAssets = layout.buildDirectory.dir("wf/assets").get().asFile
@Suppress("UNCHECKED_CAST")
val prepareTemplate = (rootProject.extra["watchFaceAssetTask"] as (Project, String, String, File) -> TaskProvider<Task>)(project, "custom", "custom_template", wfAssets)

android {
    namespace = "com.ohav.pixelforge"
    compileSdk = 36

    defaultConfig {
        applicationId = "com.ohav.pixelforge"
        minSdk = 30
        targetSdk = 35
        versionCode = buildNumber
        versionName = "1.0.$buildNumber"
        buildConfigField("String", "GITHUB_REPO", "\"${System.getenv("GITHUB_REPOSITORY") ?: localSigning.getProperty("githubRepo") ?: "ohavs/Pixel-Forge-Studio"}\"")
    }

    sourceSets["main"].assets.srcDir(wfAssets)
    sourceSets["main"].java.srcDir("../shared") // what both ends of the road must agree on

    signingConfigs {
        create("release") {
            val ks = signingValue("KEYSTORE_FILE", "storeFile")
            if (ks != null) {
                storeFile = rootProject.file(ks)
                storePassword = signingValue("KEYSTORE_PASSWORD", "storePassword")
                keyAlias = signingValue("KEY_ALIAS", "keyAlias")
                keyPassword = signingValue("KEY_PASSWORD", "keyPassword")
            }
        }
    }

    buildTypes {
        release {
            isMinifyEnabled = true
            isShrinkResources = true
            proguardFiles(getDefaultProguardFile("proguard-android-optimize.txt"), "proguard-rules.pro")
            signingConfig = signingConfigs.getByName("release")
            ndk { abiFilters += "arm64-v8a" } // phones; the emulators of the lab run the debug build
            buildConfigField("boolean", "LAB", "false")
        }
        debug {
            signingConfig = signingConfigs.getByName("release")
            buildConfigField("boolean", "LAB", "true")
            ndk { abiFilters += listOf("arm64-v8a", "x86_64") }
            if (project.hasProperty("shrunk")) { // the labs: exactly what R8 makes of the release, with a page they can still drive
                isDebuggable = false
                isMinifyEnabled = true
                isShrinkResources = true
                proguardFiles(getDefaultProguardFile("proguard-android-optimize.txt"), "proguard-rules.pro")
            }
        }
    }

    // Pages and fonts of the studio are read straight from the package; dev pages stay out of it.
    androidResources { noCompress += listOf("ttf", "woff2", "bin"); ignoreAssetsPatterns += listOf("dev.html") }

    // the sums that cut a person's own pictures (wall/Cut.kt)
    ndkVersion = "27.2.12479018"
    externalNativeBuild { cmake { path = file("src/main/cpp/CMakeLists.txt"); version = "3.22.1" } }

    testOptions.unitTests.isIncludeAndroidResources = true
    testOptions.unitTests.all {
        it.systemProperty("robolectric.graphicsMode", "NATIVE")
        listOf("widgetIn", "widgetOut", "widgetAt").forEach { k -> it.systemProperty(k, System.getenv(k) ?: "") }
    }

    lint {
        checkReleaseBuilds = false
        abortOnError = false
    }

    buildFeatures {
        buildConfig = true
    }
    compileOptions {
        sourceCompatibility = JavaVersion.VERSION_17
        targetCompatibility = JavaVersion.VERSION_17
    }
}

kotlin {
    compilerOptions { jvmTarget = org.jetbrains.kotlin.gradle.dsl.JvmTarget.JVM_17 }
}

tasks.named("preBuild") { dependsOn(prepareTemplate) }

// The watch app travels inside this one, so the phone can put it on the watch by itself (link/Adb.kt).
abstract class PackWear : DefaultTask() {
    @get:InputFile abstract val apk: RegularFileProperty
    @get:OutputDirectory abstract val out: DirectoryProperty
    @TaskAction fun pack() { apk.get().asFile.copyTo(out.get().file("wear.apk").asFile, overwrite = true) }
}
androidComponents.onVariants { v ->
    val pack = tasks.register<PackWear>("packWear${v.name.replaceFirstChar(Char::titlecase)}") {
        dependsOn(":wear:assemble${v.name.replaceFirstChar(Char::titlecase)}")
        apk = rootProject.layout.projectDirectory.file("wear/build/outputs/apk/${v.name}/wear-${v.name}.apk")
    }
    v.sources.assets?.addGeneratedSourceDirectory(pack, PackWear::out)
}

// Tests run on a computer: they take the computer's build of the same library (it comes with Robolectric).
configurations.matching { it.name.endsWith("UnitTestRuntimeClasspath") }.configureEach { exclude(group = "org.conscrypt", module = "conscrypt-android") }

dependencies {
    testImplementation("junit:junit:4.13.2")
    testImplementation("org.robolectric:robolectric:4.14.1")
    implementation("androidx.activity:activity-ktx:1.11.0")
    implementation("androidx.core:core-ktx:1.17.0")
    implementation("androidx.lifecycle:lifecycle-runtime-ktx:2.9.4")
    implementation("androidx.webkit:webkit:1.14.0")
    implementation("com.google.android.gms:play-services-wearable:19.0.0")
    implementation("org.jetbrains.kotlinx:kotlinx-coroutines-play-services:1.10.2")
    implementation("com.android.tools.build:apksig:8.13.2")
    implementation("org.conscrypt:conscrypt-android:2.5.3")
    implementation("com.google.android.wearable.watchface.validator:validator-push-android:1.0.0-alpha09")
}
