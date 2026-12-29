package com.ohav.pixelforge.wall

import android.graphics.Bitmap
import java.nio.ByteBuffer

/** The sums that find out what is near in a picture, and cut it there (src/main/cpp). A picture is held under a number until it is closed. */
object Cut {
    /** Hears how far it is, 0 to 1, and says whether to go on. */
    fun interface Told { fun at(part: Float): Boolean }

    init { System.loadLibrary("cut") }

    external fun open(pic: Bitmap): Long
    external fun close(h: Long)
    external fun look(h: Long, numbers: ByteBuffer, told: Told): Boolean
    external fun wide(h: Long): Int
    external fun high(h: Long): Int
    external fun map(h: Long, w: Int, high: Int): ByteArray
    external fun again(h: Long, map: ByteArray): Boolean
    external fun raise(h: Long, up: Float, from: Float, pic: Bitmap)
    external fun front(h: Long, from: Float, front: Bitmap, back: Bitmap): IntArray?
}
