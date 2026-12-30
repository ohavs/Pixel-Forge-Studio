package com.sec.android.app.voicenote;
import android.app.Activity; import android.os.Bundle; import android.util.Log; import android.widget.TextView;
public class Main extends Activity { protected void onCreate(Bundle b) { super.onCreate(b); TextView t = new TextView(this); t.setText("Voice Recorder"); setContentView(t); Log.i("Voice", "opened"); } }
