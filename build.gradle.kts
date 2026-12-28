import java.net.URLClassLoader

plugins {
    id("com.android.application") version "8.13.2" apply false
    id("org.jetbrains.kotlin.android") version "2.2.21" apply false
    id("org.jetbrains.kotlin.plugin.compose") version "2.2.21" apply false
}

// The validator runs in its own classloader: its protobuf/tink versions clash with AGP's.
val validatorClasspath = configurations.detachedConfiguration(
    dependencies.create("com.google.android.wearable.watchface.validator:validator-push:1.0.0-alpha09"),
).apply {
    attributes {
        attribute(Usage.USAGE_ATTRIBUTE, objects.named(Usage.JAVA_RUNTIME))
        attribute(Category.CATEGORY_ATTRIBUTE, objects.named(Category.LIBRARY))
        attribute(TargetJvmEnvironment.TARGET_JVM_ENVIRONMENT_ATTRIBUTE, objects.named(TargetJvmEnvironment.STANDARD_JVM))
    }
}
/** Validates a WFF APK for Watch Face Push and returns its token (shared by :app and :wear). */
extra["wfToken"] = fun(apk: File, marketplacePackage: String): String {
    val loader = URLClassLoader(validatorClasspath.files.map { it.toURI().toURL() }.toTypedArray(), ClassLoader.getPlatformClassLoader())
    fun Any.call(name: String, vararg args: Any): Any? =
        javaClass.methods.first { it.name == name && it.parameterCount == args.size }.apply { isAccessible = true }.invoke(this, *args)
    val validator = loader.loadClass("com.google.android.wearable.watchface.validator.client.DwfValidatorFactory").getMethod("create").invoke(null)!!
    // ImageIO finds its WebP reader through the thread's class loader.
    val thread = Thread.currentThread()
    val before = thread.contextClassLoader
    thread.contextClassLoader = loader
    val result = try {
        loader.loadClass("javax.imageio.ImageIO").getMethod("scanForPlugins").invoke(null)
        validator.call("validate", apk, marketplacePackage)!!
    } finally {
        thread.contextClassLoader = before
    }
    val failures = result.call("failures") as Collection<*>
    if (failures.isNotEmpty())
        throw GradleException("Watch face ${apk.name} invalid:\n" + failures.joinToString("\n"))
    return result.call("validationToken") as String
}

// ./gradlew validateFaces -Pfaces=<folder of APKs>: what Watch Face Push says about each of them
tasks.register("validateFaces") {
    doLast {
        @Suppress("UNCHECKED_CAST")
        val check = rootProject.extra["wfToken"] as (File, String) -> String
        val bad = file(project.property("faces")!!).listFiles()!!.filter { it.extension == "apk" }.sorted().count { apk ->
            runCatching { check(apk, "com.ohav.pixelforge") }.onSuccess { println("VALID ${apk.name}") }.onFailure { println("INVALID ${apk.name} ${(it.cause ?: it).message}") }.isFailure
        }
        if (bad > 0) throw GradleException("$bad faces are not valid")
    }
}

/** Builds a :watchface flavor, validates it and drops APK + token into [outDir] as `<name>.apk` / `<name>_token.txt`. */
extra["watchFaceAssetTask"] = fun(project: Project, flavor: String, name: String, outDir: File): TaskProvider<Task> =
    project.tasks.register("prepare${name.replaceFirstChar(Char::titlecase)}") {
        val apk = rootProject.file("watchface/build/outputs/apk/$flavor/release/watchface-$flavor-release.apk")
        dependsOn(":watchface:assemble${flavor.replaceFirstChar(Char::titlecase)}Release")
        inputs.file(apk)
        outputs.dir(outDir)
        doLast {
            @Suppress("UNCHECKED_CAST")
            val token = (rootProject.extra["wfToken"] as (File, String) -> String)(apk, "com.ohav.pixelforge")
            outDir.mkdirs()
            apk.copyTo(File(outDir, "$name.apk"), overwrite = true)
            File(outDir, "${name}_token.txt").writeText(token)
        }
    }
