package com.ohav.pixelforge.wall

import org.junit.Assert.assertEquals
import org.junit.Assert.assertFalse
import org.junit.Assert.assertNull
import org.junit.Assert.assertTrue
import org.junit.Test

class WornTest {
    private val w = Worn()
    @Test fun aPairComesAndGoes() {
        assertNull(w.now); w.way("a", 1, true); assertTrue(w.any); assertNull(w.now); w.level("a", 80); assertEquals(80, w.now); w.way("a", 2, true)
        w.way("a", 2, false); assertEquals(80, w.now); w.way("a", 1, false); assertNull(w.now); assertFalse(w.any)
        // the number of last time is not told of a pair that has just come back
        w.way("a", 1, true); assertNull(w.now)
    }
    @Test fun goneAtOnceWhateverTheWays() { w.way("a", 1, true); w.way("a", 2, true); w.level("a", 50); w.gone("a"); assertNull(w.now); w.way("a", 2, false); assertNull(w.now) }
    @Test fun theEmptierSideIsTold() { w.way("l", 22, true); w.way("r", 22, true); w.level("l", 70); w.level("r", 40); assertEquals(40, w.now); w.gone("r"); assertEquals(70, w.now) }
    @Test fun aLevelOfSomebodyWhoIsNotWorn() { w.level("mouse", 12); assertNull(w.now) }
    @Test fun aLevelThatIsNotKnown() { w.way("a", 1, true); w.level("a", -1); assertNull(w.now); w.level("a", 0); assertEquals(0, w.now) }
    @Test fun lookedAtAgain() { w.way("a", 1, true); w.way("a", 2, true); w.way("b", 2, true); w.level("a", 60); w.level("b", 20); w.all(2, listOf("a")); assertEquals(60, w.now); w.all(2, emptyList()); assertEquals(60, w.now); w.all(1, emptyList()); assertNull(w.now) }
    @Test fun aCarASpeakerAndAWatchAreNotEars() { assertTrue(Worn.ears(0x404, false)); assertTrue(Worn.ears(0x418, false)); assertTrue(Worn.ears(null, true)); for (k in listOf(0x420, 0x414, 0x41c, 0x408, 0x704, null)) assertFalse("$k", Worn.ears(k, false)) }
}
