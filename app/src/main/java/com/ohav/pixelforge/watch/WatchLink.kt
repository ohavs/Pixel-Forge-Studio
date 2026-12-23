package com.ohav.pixelforge.watch

import android.content.Context
import com.google.android.gms.wearable.Asset
import com.google.android.gms.wearable.CapabilityClient
import com.google.android.gms.wearable.MessageClient
import com.google.android.gms.wearable.PutDataMapRequest
import com.google.android.gms.wearable.Wearable
import kotlinx.coroutines.suspendCancellableCoroutine
import kotlinx.coroutines.tasks.await
import kotlinx.coroutines.withTimeout
import kotlin.coroutines.resume

/** Phone ↔ watch over the Wear Data Layer. The watch app answers "/wf/push" with a "/wf/result" message. */
object WatchLink {
    /** "ok" (watch with our app), "old" (with the app from before Rega), "noapp" (a watch without it) or "none", with the watch's name. */
    suspend fun state(context: Context): Pair<String, String?> = try {
        suspend fun with(name: String) = Wearable.getCapabilityClient(context).getCapability(name, CapabilityClient.FILTER_REACHABLE).await().nodes.firstOrNull()
        with("rega_watch")?.let { "ok" to it.displayName } ?: with("pixelforge_watch")?.let { "old" to it.displayName }
            ?: Wearable.getNodeClient(context).connectedNodes.await().firstOrNull()?.let { "noapp" to it.displayName } ?: ("none" to null)
    } catch (e: com.google.android.gms.common.api.ApiException) {
        "none" to null // no Wear OS services on this phone
    }

    /** Sends the face and waits for the watch's install result. Throws when the watch could not install it. */
    suspend fun push(context: Context, face: BuiltFace): String {
        val messages = Wearable.getMessageClient(context)
        var listener: MessageClient.OnMessageReceivedListener? = null
        val answer = try {
            withTimeout(240_000) {
                suspendCancellableCoroutine { cont ->
                    listener = MessageClient.OnMessageReceivedListener { event ->
                        if (event.path == "/wf/result" && cont.isActive) cont.resume(String(event.data))
                    }.also { messages.addListener(it) }
                    val request = PutDataMapRequest.create("/wf/push").apply {
                        dataMap.putAsset("apk", Asset.createFromBytes(face.apk.readBytes()))
                        dataMap.putString("token", face.token)
                        dataMap.putLong("time", System.currentTimeMillis())
                    }.asPutDataRequest().setUrgent()
                    Wearable.getDataClient(context).putDataItem(request).addOnFailureListener { if (cont.isActive) cont.resume("שגיאה: ${it.message}") }
                }
            }
        } finally { listener?.let { messages.removeListener(it) } }
        if (!answer.startsWith("הותקן")) throw IllegalStateException(answer.removePrefix("שגיאה: "))
        return answer
    }
}
