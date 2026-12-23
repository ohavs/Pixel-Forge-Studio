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
        }
        debug {
            isDebuggable = true
            signingConfig = signingConfigs.getByName("release")
        }
    }

    // Pages and fonts of the studio are read straight from the package; dev pages stay out of it.
    androidResources { noCompress += listOf("ttf", "woff2"); ignoreAssetsPatterns += listOf("dev.html") }

    testOptions.unitTests.isIncludeAndroidResources = true
    testOptions.unitTests.all {
        it.systemProperty("robolectric.graphicsMode", "NATIVE")
        listOf("widgetIn", "widgetOut").forEach { k -> it.systemProperty(k, System.getenv(k) ?: "") }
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
