package com.ohav.pixelforge.widget

import android.animation.ValueAnimator
import android.content.Context
import android.content.Intent
import android.graphics.Canvas
import android.graphics.Paint
import android.text.Editable
import android.text.InputType
import android.text.TextWatcher
import android.view.Gravity
import android.view.HapticFeedbackConstants
import android.view.KeyEvent
import android.view.View
import android.view.ViewGroup.LayoutParams.MATCH_PARENT
import android.view.ViewGroup.LayoutParams.WRAP_CONTENT
import android.view.accessibility.AccessibilityNodeInfo
import android.view.inputmethod.EditorInfo
import android.view.inputmethod.InputMethodManager
import android.widget.EditText
import android.widget.ImageView
import android.widget.LinearLayout
import android.widget.ScrollView
import android.widget.TextView
import androidx.core.graphics.PathParser
import androidx.core.graphics.withSave
import org.json.JSONArray
import org.json.JSONObject
import java.io.File
import java.time.LocalDate

/** What was written into a widget, opened over the home screen: lines are added, changed and ticked, a day of a habit is filled in, a note is written. */
class PageActivity : CardActivity() {
    private lateinit var page: Page
    private lateinit var rows: LinearLayout
    private var fresh: EditText? = null
    private var days: View? = null
    private val dir get() = Widgets.home(this, key)
    /** Words that were typed and not kept yet, by the line they belong to. */
    private val typed = HashMap<String, String>()
    private val gone = HashSet<String>()
    private val habit get() = page.kind == "habit"
    private fun say(he: String, en: String) = if (page.rtl) he else en

    private fun read() = runCatching { Page(this, dir.name, JSONObject(File(dir, "tree.json").readText()).getJSONObject("page"), LocalDate.now()) }.getOrNull()

    override fun begin(intent: Intent) {
        page = read() ?: return finish()
        typed.clear(); gone.clear(); fresh = null; days = null
        clear()
        val col = column(page.ground, page.rtl)
        col.addView(head(page.name(), page.ink, say("עריכת הווידג׳ט", "Edit the widget")), LinearLayout.LayoutParams(MATCH_PARENT, 60.dp()))
        rows = LinearLayout(this).apply { orientation = LinearLayout.VERTICAL; setPadding(0, 0, 0, 14.dp()); isFocusableInTouchMode = true; descendantFocusability = LinearLayout.FOCUS_BEFORE_DESCENDANTS }
        if (page.kind == "note") rows.addView(note()) else {
            val (done, open) = page.shown.partition { it.done && !habit }
            open.forEach { rows.addView(row(it)) }
            rows.addView(plus())
            done.forEach { rows.addView(row(it)) }
        }
        if (habit) col.addView(week().also { days = it; it.visibility = if (page.lines.isEmpty()) View.GONE else View.VISIBLE })
        col.addView(ScrollView(this).apply { isVerticalScrollBarEnabled = false; overScrollMode = View.OVER_SCROLL_IF_CONTENT_SCROLLS; addView(rows) }, LinearLayout.LayoutParams(MATCH_PARENT, WRAP_CONTENT, 1f))
        // an empty page is opened to be written on
        val first = if (page.kind == "note") fresh.takeIf { page.note.isEmpty() } else fresh.takeIf { page.lines.isEmpty() }
        grow(col) { first?.let { it.requestFocus(); keys().showSoftInput(it, 0) } }
    }

    private fun keys() = getSystemService(InputMethodManager::class.java)

    private fun field(size: Float, hint: String, words: String, more: Int = 0) = EditText(this).apply {
        background = null
        inputType = InputType.TYPE_CLASS_TEXT or InputType.TYPE_TEXT_FLAG_CAP_SENTENCES or more
        setHorizontallyScrolling(false)
        maxLines = if (more == 0) 4 else Int.MAX_VALUE
        textSize = size; typeface = face("heebo5"); setTextColor(page.ink); setHintTextColor(soft(page.ink, 120)); this.hint = hint
        textAlignment = View.TEXT_ALIGNMENT_VIEW_START
        textDirection = if (page.rtl) View.TEXT_DIRECTION_FIRST_STRONG_RTL else View.TEXT_DIRECTION_FIRST_STRONG_LTR
        setPadding(4.dp(), 10.dp(), 4.dp(), 10.dp())
        setText(words)
        filters = arrayOf(android.text.InputFilter.LengthFilter(if (more == 0) 80 else 400))
    }

    private fun EditText.watch(f: (String) -> Unit) = addTextChangedListener(object : TextWatcher {
        override fun beforeTextChanged(s: CharSequence?, a: Int, b: Int, c: Int) = Unit
        override fun onTextChanged(s: CharSequence?, a: Int, b: Int, c: Int) = Unit
        override fun afterTextChanged(s: Editable) { f(s.toString()); post { fit() } }
    })

    private fun note() = field(20f, page.text("ph", page.rtl).orEmpty(), page.note, InputType.TYPE_TEXT_FLAG_MULTI_LINE).apply {
        fresh = this
        gravity = Gravity.TOP or Gravity.START
        minHeight = 190.dp()
        setPadding(14.dp(), 6.dp(), 14.dp(), 14.dp())
        setLineSpacing(0f, 1.18f)
        watch { typed[""] = it }
    }

    /** The letters of the last seven days, over the places where they are ticked. */
    private fun week() = LinearLayout(this).apply {
        importantForAccessibility = View.IMPORTANT_FOR_ACCESSIBILITY_NO_HIDE_DESCENDANTS
        setPadding(6.dp(), 0, 6.dp(), 0)
        for (b in 6 downTo 0) addView(TextView(context).apply {
            text = letter(page.today - b); gravity = Gravity.CENTER; textSize = 13f; typeface = face(if (b == 0) "heebo7" else "heebo5"); setTextColor(page.ink); alpha = if (b == 0) 1f else .6f
        }, LinearLayout.LayoutParams(0, 22.dp(), 1f))
    }
    private fun letter(day: Int) = LocalDate.ofEpochDay(day.toLong()).dayOfWeek.value.let { if (page.rtl) "בגדהושא"[it - 1] else "MTWTFSS"[it - 1] }.toString()

    private fun row(x: Page.Line): View {
        val words = field(17f, "", x.text)
        val away = ImageView(this).apply {
            setImageBitmap(sign("M7 7l10 10M17 7L7 17", page.ink)); scaleType = ImageView.ScaleType.CENTER; alpha = .7f; background = ripple(page.ink, 22f); visibility = View.GONE; contentDescription = say("מחיקה", "Delete") + ", " + x.text
        }
        val line = LinearLayout(this).apply { gravity = Gravity.CENTER_VERTICAL; minimumHeight = 48.dp() }
        val run = if (habit) TextView(this).apply { textSize = 14f; typeface = face("heebo5"); setTextColor(page.ink); alpha = .62f; setPadding(8.dp(), 0, 10.dp(), 0) } else null
        fun streak() { run?.text = page.lines.indexOfFirst { it.id == x.id }.takeIf { it >= 0 }?.let { page.run(it) }.let { n -> if (n == null || n < 2) "" else say("$n ימים ברצף", "$n days in a row") } }
        val box = if (habit) LinearLayout(this).apply { orientation = LinearLayout.VERTICAL } else line
        if (!habit) {
            fun look(done: Boolean) { words.alpha = if (done) .5f else 1f }
            line.addView(Tick(this, 25f).apply { set(x.done); contentDescription = x.text; setOnClickListener { set(!on, true); look(on); tick(x.id) } }, LinearLayout.LayoutParams(50.dp(), 48.dp()))
            look(x.done)
        } else line.setPaddingRelative(10.dp(), 0, 0, 0)
        line.addView(words, LinearLayout.LayoutParams(0, WRAP_CONTENT, 1f))
        run?.let { line.addView(it); streak() }
        line.addView(away, LinearLayout.LayoutParams(44.dp(), 44.dp()))
        if (habit) {
            box.addView(line)
            box.addView(LinearLayout(this).apply {
                setPadding(6.dp(), 0, 6.dp(), 8.dp())
                for (b in 6 downTo 0) addView(Tick(context, 30f).apply {
                    val day = page.today - b
                    set(day in x.days); contentDescription = x.text + ", " + if (b == 0) say("היום", "today") else LocalDate.ofEpochDay(day.toLong()).dayOfWeek.getDisplayName(java.time.format.TextStyle.FULL, java.util.Locale(if (page.rtl) "he" else "en"))
                    setOnClickListener { set(!on, true); tick(x.id, day); streak() }
                }, LinearLayout.LayoutParams(0, 44.dp(), 1f))
            })
        }
        words.imeOptions = EditorInfo.IME_ACTION_NEXT
        words.setOnEditorActionListener { _, _, e -> if (e?.action != KeyEvent.ACTION_UP) fresh?.requestFocus(); true }
        words.watch { typed[x.id] = it }
        words.setOnFocusChangeListener { _, on -> away.visibility = if (on) View.VISIBLE else View.GONE; if (!on && words.text.isBlank()) drop(x.id, box) else if (!on) keep() }
        away.setOnClickListener { it.performHapticFeedback(HapticFeedbackConstants.VIRTUAL_KEY); drop(x.id, box) }
        return box
    }

    private fun drop(id: String, row: View) {
        if (!gone.add(id)) return
        typed.remove(id)
        Page.edit(this, dir) { j -> j.optJSONArray("l")?.let { l -> j.put("l", JSONArray().apply { for (i in 0 until l.length()) if (l.getJSONObject(i).getString("i") != id) put(l.getJSONObject(i)) }) } }
        redraw()
        rows.post { rows.requestFocus(); rows.removeView(row); fit() }
    }

    /** The place of the next line. It stays open after each of them: whoever writes a list writes all of it. */
    private fun plus() = LinearLayout(this).apply {
        gravity = Gravity.CENTER_VERTICAL; minimumHeight = 52.dp()
        val hint = if (habit) say("הרגל חדש", "New habit") else say("שורה חדשה", "New line")
        val f = field(17f, hint, "")
        addView(ImageView(context).apply { setImageBitmap(sign("M12 5v14M5 12h14", page.ink)); scaleType = ImageView.ScaleType.CENTER; background = ripple(page.ink, 24f); contentDescription = hint; setOnClickListener { if (f.text.isBlank()) { f.requestFocus(); keys().showSoftInput(f, 0) } else write() } }, LinearLayout.LayoutParams(50.dp(), 48.dp()))
        addView(f, LinearLayout.LayoutParams(0, WRAP_CONTENT, 1f))
        f.imeOptions = EditorInfo.IME_ACTION_NEXT or EditorInfo.IME_FLAG_NO_EXTRACT_UI
        // a real keyboard tells of its Enter twice, when it goes down and when it comes up
        f.setOnEditorActionListener { _, _, e -> if (e?.action == KeyEvent.ACTION_UP) Unit else if (f.text.isBlank()) keys().hideSoftInputFromWindow(f.windowToken, 0) else write(); true }
        f.watch { }
        fresh = f
    }

    private fun write() {
        val f = fresh ?: return
        val t = f.text.toString().trim().ifEmpty { return }
        val id = System.currentTimeMillis().toString(36) + (100..999).random()
        Page.edit(this, dir) { j -> j.put("l", (j.optJSONArray("l") ?: JSONArray()).put(JSONObject().put("i", id).put("t", t))) }
        page = read() ?: return
        days?.visibility = View.VISIBLE
        val row = row(Page.Line(id, t, false))
        rows.addView(row, rows.indexOfChild(f.parent as View))
        row.alpha = 0f; row.animate().alpha(1f).setDuration(220).start()
        f.setText("")
        redraw()
        f.post { fit(); f.post { f.requestRectangleOnScreen(android.graphics.Rect(0, 0, f.width, f.height + 10.dp())) } }
    }

    private fun tick(id: String, day: Int = page.today) { Page.tick(this, dir, id, page.today, day); page = read() ?: page; redraw() }

    /** Keeps what was typed. */
    private fun keep() {
        if (typed.isEmpty()) return
        val all = HashMap(typed); typed.clear()
        Page.edit(this, dir) { j -> for ((id, t) in all) if (id.isEmpty()) j.put("t", t.trim()) else if (t.isNotBlank()) Page.line(j, id)?.put("t", t.trim().replace('\n', ' ')) }
        redraw()
    }

    private fun redraw() = sendBroadcast(Intent(this, WidgetTick::class.java).putExtra("key", key).putExtra("page", true))

    override fun leave() { if (card != null) { done(); currentFocus?.let { keys().hideSoftInputFromWindow(it.windowToken, 0) } }; super.leave() }
    override fun onPause() { super.onPause(); if (card != null) done() }
    private fun done() { if (page.kind != "note") write(); keep() }

    /** A ring that waits, or a full one with a tick, [size] wide. */
    private inner class Tick(c: Context, size: Float) : View(c) {
        var on = false; private set
        private var t = 0f
        private val r = size * dp / 2
        private val pen = Paint(Paint.ANTI_ALIAS_FLAG)
        init { background = ripple(page.ink, 22f) }
        fun set(v: Boolean, move: Boolean = false) {
            on = v
            stateDescription = if (v) say("בוצע", "Done") else say("לא בוצע", "Not done")
            if (move) performHapticFeedback(HapticFeedbackConstants.VIRTUAL_KEY)
            if (!move || !ValueAnimator.areAnimatorsEnabled()) { t = if (v) 1f else 0f; invalidate(); return }
            ValueAnimator.ofFloat(t, if (v) 1f else 0f).apply { duration = 200; addUpdateListener { t = it.animatedValue as Float; invalidate() }; start() }
        }
        override fun onDraw(c: Canvas) = c.withSave {
            translate(this@Tick.width / 2f, this@Tick.height / 2f)
            pen.style = Paint.Style.STROKE; pen.strokeWidth = 2 * dp; pen.color = soft(page.ink, 96)
            drawCircle(0f, 0f, r - dp, pen)
            if (t <= 0) return@withSave
            pen.style = Paint.Style.FILL; pen.color = page.accent
            drawCircle(0f, 0f, r * (.4f + .6f * t), pen.apply { alpha = (255 * t).toInt() })
            val k = r / 14 * t
            scale(k, k)
            pen.style = Paint.Style.STROKE; pen.strokeWidth = 2.6f; pen.strokeCap = Paint.Cap.ROUND; pen.strokeJoin = Paint.Join.ROUND; pen.color = page.onAccent
            drawPath(PathParser.createPathFromPathData("M-6 .4L-1.9 4.5L6 -4.5"), pen)
        }
        override fun getAccessibilityClassName(): CharSequence = "android.widget.CheckBox"
        override fun onInitializeAccessibilityNodeInfo(i: AccessibilityNodeInfo) { super.onInitializeAccessibilityNodeInfo(i); i.isCheckable = true; @Suppress("DEPRECATION") i.isChecked = on }
    }
}
