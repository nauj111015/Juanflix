package expo.modules.mpvplayer.nativeplayer

/**
 * Where the end credits begin, so the next-episode card can come up there the
 * way Netflix does, instead of only in the file's last few seconds.
 *
 * A Jellyfin Outro segment wins. Without one (no intro-skipper data, or the
 * user set credits to "none", which drops the segment before it gets here),
 * a chapter named like credits in the last quarter of the file stands in:
 * many releases carry one, and the bottom bar already shows its name.
 */
internal object CreditsStart {
    private val CREDIT_NAMES = Regex(
        "credit|créditos|creditos|ending|outro|end titles",
        RegexOption.IGNORE_CASE
    )
    private const val LATE_FRACTION = 0.75

    fun find(
        outroStarts: List<Double>,
        chapters: List<Pair<String?, Double>>,
        duration: Double,
    ): Double? {
        if (duration <= 0) return null
        outroStarts.filter { it > 0 && it < duration }.minOrNull()?.let { return it }
        return chapters
            .filter { (name, start) ->
                name != null && CREDIT_NAMES.containsMatchIn(name) &&
                    start >= duration * LATE_FRACTION && start < duration
            }
            .minOfOrNull { it.second }
    }
}
