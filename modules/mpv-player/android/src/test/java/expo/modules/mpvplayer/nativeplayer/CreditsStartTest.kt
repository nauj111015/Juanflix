package expo.modules.mpvplayer.nativeplayer

import org.junit.Assert.assertEquals
import org.junit.Assert.assertNull
import org.junit.Test

class CreditsStartTest {
    @Test
    fun anOutroSegmentWins() {
        assertEquals(1300.0, CreditsStart.find(listOf(1300.0), listOf("Credits" to 1320.0), 1382.0)!!, 0.0)
    }

    @Test
    fun aLateCreditsChapterStandsInWithoutASegment() {
        assertEquals(1322.0, CreditsStart.find(emptyList(), listOf("Intro" to 0.0, "Credits" to 1322.0), 1382.0)!!, 0.0)
    }

    @Test
    fun anEarlyChapterNamedLikeCreditsIsIgnored() {
        assertNull(CreditsStart.find(emptyList(), listOf("Opening credits" to 30.0), 1382.0))
    }

    @Test
    fun noDurationNoCredits() {
        assertNull(CreditsStart.find(listOf(10.0), emptyList(), 0.0))
    }
}
