package com.ohav.pixelforge.wear

import android.content.Context
import android.os.BatteryManager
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
        Arrival.take(applicationContext, q, said = { trip -> AnswerService.send(applicationContext, event.sourceNodeId, trip, "") }) {
            val ch = Tasks.await(c.openChannel(event.sourceNodeId, "/wf2/${q.getLong("trip")}"))
            Road("bt", Tasks.await(c.getInputStream(ch)), Tasks.await(c.getOutputStream(ch))) { c.close(ch) }
        }
    }
}

/**
 * The phone asks how a face got on, because the word about it was lost with the road. A service of its own:
 * the one above hears nothing more until its face is on. The question also wakes this app when the system had put it to sleep.
 */
class AnswerService : WearableListenerService() {
    override fun onMessageReceived(event: MessageEvent) {
        if (event.path != "/wf2/ask") return
        val q = JSONObject(String(event.data)); send(applicationContext, event.sourceNodeId, q.getLong("trip"), q.optString("key"))
    }

    companion object {
        fun send(context: Context, node: String, trip: Long, key: String) { Wearable.getMessageClient(context).sendMessage(node, "/wf2/said", Arrival.tell(context, trip, key).toString().toByteArray()) }
    }
}

/** The phone asks how full the watch is, when somebody looks at its lock screen. Nothing runs here between two questions. */
class LevelService : WearableListenerService() {
    override fun onMessageReceived(event: MessageEvent) {
        if (event.path != "/wf2/battery") return
        val b = getSystemService(BatteryManager::class.java)
        Wearable.getMessageClient(applicationContext).sendMessage(event.sourceNodeId, "/wf2/level", JSONObject().put("b", b.getIntProperty(BatteryManager.BATTERY_PROPERTY_CAPACITY)).put("c", b.isCharging).toString().toByteArray())
    }
}
