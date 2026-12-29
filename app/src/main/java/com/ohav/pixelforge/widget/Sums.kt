package com.ohav.pixelforge.widget

import java.util.concurrent.ConcurrentHashMap
import kotlin.math.PI
import kotlin.math.abs
import kotlin.math.ceil
import kotlin.math.cos
import kotlin.math.floor
import kotlin.math.max
import kotlin.math.min
import kotlin.math.sin
import kotlin.math.sqrt

/** What a sum may ask for: the values of the moment, and the steps of the loops it stands in. */
interface Values {
    fun of(name: String): Double
    fun of(list: String, at: Int): Double
}

/** The sums inside the nodes of a widget, such as "W-40" or "300*bat/100". studio/vec.js reads the same language. */
object Sums {
    private fun interface Sum { fun at(v: Values): Double }

    private val known = ConcurrentHashMap<String, Sum>()

    fun of(s: String, v: Values): Double = known.getOrPut(s) { Reader(s).all() }.at(v)

    private class Reader(private val s: String) {
        private var i = 0

        fun all(): Sum = compare().also { space(); require(i == s.length) { "sum: $s" } }

        private fun space() { while (i < s.length && s[i] == ' ') i++ }
        private fun take(t: String): Boolean { space(); return s.startsWith(t, i).also { if (it) i += t.length } }

        private fun compare(): Sum {
            val a = plus()
            for (op in listOf("<=", ">=", "==", "!=", "<", ">")) if (take(op)) {
                val b = plus()
                return Sum { v ->
                    val x = a.at(v); val y = b.at(v)
                    if (when (op) { "<=" -> x <= y; ">=" -> x >= y; "==" -> x == y; "!=" -> x != y; "<" -> x < y; else -> x > y }) 1.0 else 0.0
                }
            }
            return a
        }

        private fun plus(): Sum {
            var a = times()
            while (true) a = if (take("+")) { val l = a; val r = times(); Sum { l.at(it) + r.at(it) } } else if (take("-")) { val l = a; val r = times(); Sum { l.at(it) - r.at(it) } } else return a
        }

        private fun times(): Sum {
            var a = one()
            while (true) {
                val l = a
                a = if (take("*")) one().let { r -> Sum { l.at(it) * r.at(it) } } else if (take("/")) one().let { r -> Sum { l.at(it) / r.at(it) } } else if (take("%")) one().let { r -> Sum { l.at(it) % r.at(it) } } else return a
            }
        }

        private fun one(): Sum {
            if (take("-")) return one().let { a -> Sum { -a.at(it) } }
            if (take("+")) return one()
            if (take("(")) return compare().also { require(take(")")) { "sum: $s" } }
            val from = i
            if (i < s.length && (s[i].isDigit() || s[i] == '.')) {
                while (i < s.length && (s[i].isDigit() || s[i] == '.')) i++
                val n = s.substring(from, i).toDouble()
                return Sum { n }
            }
            while (i < s.length && s[i].isLetterOrDigit()) i++
            val name = s.substring(from, i)
            require(name.isNotEmpty()) { "sum: $s" }
            if (!take("(")) return Sum { it.of(name) }
            val a = mutableListOf(compare())
            while (take(",")) a += compare()
            require(take(")")) { "sum: $s" }
            return call(name, a)
        }

        private fun call(name: String, a: List<Sum>): Sum {
            fun one(f: (Double) -> Double) = Sum { f(a[0].at(it)) }
            return when (name) {
                "pick" -> Sum { if (a[0].at(it) != 0.0) a[1].at(it) else a[2].at(it) }
                "min" -> Sum { v -> a.fold(Double.MAX_VALUE) { m, x -> min(m, x.at(v)) } }
                "max" -> Sum { v -> a.fold(-Double.MAX_VALUE) { m, x -> max(m, x.at(v)) } }
                "clamp" -> Sum { min(a[2].at(it), max(a[1].at(it), a[0].at(it))) }
                "mix" -> Sum { v -> a[0].at(v).let { x -> x + (a[1].at(v) - x) * a[2].at(v) } }
                "mod" -> Sum { v -> a[1].at(v).let { b -> (a[0].at(v) % b + b) % b } }
                "abs" -> one(::abs)
                "floor" -> one(::floor)
                "ceil" -> one(::ceil)
                "round" -> one { floor(it + .5) } // as a page rounds
                "sqrt" -> one(::sqrt)
                "sin" -> one { sin(it * PI / 180) }
                "cos" -> one { cos(it * PI / 180) }
                else -> { require(a.size == 1) { "sum: $s" }; Sum { it.of(name, a[0].at(it).toInt()) } }
            }
        }
    }
}
