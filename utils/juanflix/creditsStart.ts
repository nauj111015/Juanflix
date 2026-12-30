/**
 * Where the end credits begin, in ms, so the next-episode card comes up
 * there the way Netflix does, not only in the file's last seconds.
 *
 * An Outro segment wins. Without one, a chapter named like credits in the
 * last quarter of the file stands in: many releases carry one. Twin of the
 * native chrome's CreditsStart.kt.
 */
const CREDIT_NAMES = /credit|créditos|creditos|ending|outro|end titles/i;
const LATE_FRACTION = 0.75;
const TICKS_PER_MS = 10_000;

export const creditsStartMs = (
  outroStartsMs: number[],
  chapters: { Name?: string | null; StartPositionTicks?: number | null }[],
  durationMs: number,
): number | undefined => {
  if (!(durationMs > 0)) return undefined;
  const outro = outroStartsMs.filter((s) => s > 0 && s < durationMs);
  if (outro.length > 0) return Math.min(...outro);
  const starts = chapters
    .filter((c) => c.Name && CREDIT_NAMES.test(c.Name))
    .map((c) => (c.StartPositionTicks ?? 0) / TICKS_PER_MS)
    .filter((s) => s >= durationMs * LATE_FRACTION && s < durationMs);
  return starts.length > 0 ? Math.min(...starts) : undefined;
};
