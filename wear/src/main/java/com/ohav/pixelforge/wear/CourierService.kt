package com.ohav.pixelforge.wear

import com.google.android.gms.tasks.Tasks
import com.google.android.gms.wearable.MessageEvent
import com.google.android.gms.wearable.Wearable
import com.google.android.gms.wearable.WearableListenerService
import com.ohav.pixelforge.wire.Road
import org.json.JSONObject

/** The phone says hello the moment a design is chosen, long before the face is ready. */
class CourierService : WearableListenerService() {
    override fun onMessageReceived(event: MessageEvent) {
        if (event.path != "/wf2/hello") return
        val q = JSONObject(String(event.data)); val c = Wearable.getChannelClient(applicationContext)
        Arrival.take(applicationContext, q) {
            val ch = Tasks.await(c.openChannel(event.sourceNodeId, "/wf2/${q.getLong("trip")}"))
            Road("bt", Tasks.await(c.getInputStream(ch)), Tasks.await(c.getOutputStream(ch))) { c.close(ch) }
        }
    }
}
