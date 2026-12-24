package com.ohav.pixelforge.wear

import android.content.pm.PackageManager
import android.os.Bundle
import androidx.activity.ComponentActivity
import androidx.activity.compose.rememberLauncherForActivityResult
import androidx.activity.compose.setContent
import androidx.activity.result.contract.ActivityResultContracts
import androidx.compose.animation.core.Animatable
import androidx.compose.animation.core.FastOutSlowInEasing
import androidx.compose.animation.core.tween
import androidx.compose.foundation.Canvas
import androidx.compose.foundation.background
import androidx.compose.foundation.layout.*
import androidx.compose.runtime.*
import androidx.compose.ui.Alignment
import androidx.compose.ui.Modifier
import androidx.compose.ui.geometry.Offset
import androidx.compose.ui.graphics.Color
import androidx.compose.ui.graphics.StrokeCap
import androidx.compose.ui.graphics.drawscope.rotate
import androidx.compose.ui.platform.LocalContext
import androidx.compose.ui.text.font.FontWeight
import androidx.compose.ui.text.style.TextAlign
import androidx.compose.ui.text.style.TextDirection
import androidx.compose.ui.unit.dp
import androidx.compose.ui.unit.sp
import androidx.wear.compose.material3.Button
import androidx.wear.compose.material3.ButtonDefaults
import androidx.wear.compose.material3.MaterialTheme
import androidx.wear.compose.material3.LocalTextStyle
import androidx.wear.compose.material3.Text

private const val ACTIVE = "com.google.wear.permission.SET_PUSHED_WATCH_FACE_AS_ACTIVE"
private val Orange = Color(0xFFFF5A2A)

class MainActivity : ComponentActivity() {
    override fun onCreate(savedInstanceState: Bundle?) {
        super.onCreate(savedInstanceState)
        if (intent.hasExtra("engine")) { // the installer's question, see NativeFace
            packageManager.setComponentEnabledSetting(android.content.ComponentName(this, NativeFace::class.java), if (intent.getBooleanExtra("engine", false)) PackageManager.COMPONENT_ENABLED_STATE_ENABLED else PackageManager.COMPONENT_ENABLED_STATE_DISABLED, PackageManager.DONT_KILL_APP)
            finish(); return
        }
        setContent { MaterialTheme { WatchHome() } }
    }
}

/** The dial of the logo around one line of state: allow switching faces once, then everything happens from the phone. */
@Composable
private fun WatchHome() {
    val ctx = LocalContext.current
    var allowed by remember { mutableStateOf(ctx.checkSelfPermission(ACTIVE) == PackageManager.PERMISSION_GRANTED) }
    val ask = rememberLauncherForActivityResult(ActivityResultContracts.RequestPermission()) { allowed = it }
    val hand = remember { Animatable(-318f) }
    LaunchedEffect(Unit) { hand.animateTo(42f, tween(1100, easing = FastOutSlowInEasing)) }
    Box(Modifier.fillMaxSize().background(Color.Black), contentAlignment = Alignment.Center) {
        Canvas(Modifier.fillMaxSize()) {
            val r = size.minDimension / 2
            for (i in 0 until 60) rotate(i * 6f) {
                val big = i % 5 == 0
                drawLine(Color.White.copy(alpha = if (big) 1f else .4f), Offset(center.x, center.y - r + 5.dp.toPx()), Offset(center.x, center.y - r + (if (big) 15 else 11).dp.toPx()), (if (big) 2.4f else 1.3f).dp.toPx(), StrokeCap.Round)
            }
            rotate(hand.value) { drawLine(Orange, Offset(center.x, center.y - r + 9.dp.toPx()), Offset(center.x, center.y - r + 27.dp.toPx()), 6.dp.toPx(), StrokeCap.Round) }
        }
        Column(Modifier.padding(horizontal = 34.dp), horizontalAlignment = Alignment.CenterHorizontally, verticalArrangement = Arrangement.spacedBy(6.dp)) {
            Text("rega", fontSize = 34.sp, fontWeight = FontWeight.SemiBold, letterSpacing = (-1).sp)
            Text(if (allowed) "הכול מוכן.\nבוחרים עיצוב בטלפון והוא מופיע כאן." else "כדי שעיצוב חדש יופיע לבד,\nצריך אישור אחד.", style = LocalTextStyle.current.copy(textDirection = TextDirection.Rtl), textAlign = TextAlign.Center, fontSize = 14.sp, color = Color(0xFFB9BBC4))
            if (!allowed) Button(onClick = { ask.launch(ACTIVE) }, colors = ButtonDefaults.buttonColors(containerColor = Orange, contentColor = Color.White)) { Text("אישור", fontSize = 16.sp) }
        }
    }
}
