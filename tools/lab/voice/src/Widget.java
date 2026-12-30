package com.sec.android.app.voicenote;
import android.app.PendingIntent; import android.appwidget.*; import android.content.*; import android.util.Log; import android.widget.RemoteViews;
public class Widget extends AppWidgetProvider {
    private static PendingIntent go(Context c, String a) { return PendingIntent.getBroadcast(c, 0, new Intent(a).setClass(c, Widget.class), PendingIntent.FLAG_IMMUTABLE | PendingIntent.FLAG_UPDATE_CURRENT); }
    @Override public void onReceive(Context c, Intent i) { String a = String.valueOf(i.getAction()); if (a.startsWith("voice.")) Log.i("Voice", a.equals("voice.RECORD") ? "recording" : "the list"); else super.onReceive(c, i); }
    @Override public void onUpdate(Context c, AppWidgetManager m, int[] ids) { for (int id : ids) { RemoteViews v = new RemoteViews(c.getPackageName(), R.layout.widget); v.setOnClickPendingIntent(R.id.widget_record_button, go(c, "voice.RECORD")); v.setOnClickPendingIntent(R.id.widget_list, go(c, "voice.LIST")); m.updateAppWidget(id, v); } }
}
