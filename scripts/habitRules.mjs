// Habits worth a warning, not a stop: things that were done by hand when a shared piece exists.
// A warning is not raised for what the code already did when the rule arrived (BASELINE, which can
// only shrink: test/habitRules.test.mjs refuses a number higher or lower than the real one), so
// that it speaks only about new code.

/**
 * Each habit: its id, where it applies, what it looks for on one line, and what to do instead.
 * `where` gets the path from the root of the repository, with forward slashes.
 */
const HABITS = [
  {
    id: 'pill',
    where: (file) => file.startsWith('src/renderer/src/components/') && file.endsWith('.tsx'),
    // A round marker (size-) or a span is not a button.
    line: /^(?!.*(?:\bsize-\d|<span\b))(?=.*\brounded-full\b)(?=.*\bborder-white\/20\b)/,
    advice: 'un tasto a pillola scritto a mano: usa `btn btn-outline` (classi di styles/components.css)'
  }
]

// What the code already did when each rule arrived: file, then habit, then how many lines.
export const BASELINE = {
  'src/renderer/src/components/automations/AutomationActions.tsx': { pill: 1 },
  'src/renderer/src/components/chat/AutomationCard.tsx': { pill: 1 },
  'src/renderer/src/components/chat/ChatNotices.tsx': { pill: 1 },
  'src/renderer/src/components/chat/QuoteBar.tsx': { pill: 1 },
  'src/renderer/src/components/chat/WorkLog.tsx': { pill: 1 },
  'src/renderer/src/components/coding/BranchMenu.tsx': { pill: 1 },
  'src/renderer/src/components/coding/CommitToggle.tsx': { pill: 1 },
  'src/renderer/src/components/coding/LevelSwitch.tsx': { pill: 1 },
  'src/renderer/src/components/onboarding/Connect.tsx': { pill: 1 },
  'src/renderer/src/components/onboarding/setupRows.tsx': { pill: 1 },
  'src/renderer/src/components/prompts/ImportProcedure.tsx': { pill: 1 },
  'src/renderer/src/components/prompts/PromptRow.tsx': { pill: 2 },
  'src/renderer/src/components/prompts/PromptsSheet.tsx': { pill: 2 },
  'src/renderer/src/components/sidebar/DeletedChatBar.tsx': { pill: 1 }
}

/**
 * How many lines of a file show each habit.
 *
 * @param {string} file Path from the root of the repository, with forward slashes.
 * @param {string[]} lines The lines of code of the file, comments excluded.
 * @returns {Record<string, number>} Count by habit id; only the habits found.
 * @example habitCounts('src/a.ts', ['const A_MAX = 3']) // {}
 */
export function habitCounts(file, lines) {
  const counts = {}
  for (const habit of HABITS) {
    if (!habit.where(file)) continue
    const found = lines.filter((line) => habit.line.test(line)).length
    if (found) counts[habit.id] = found
  }
  return counts
}

/**
 * The habits of a file that are new: more lines than the baseline allows.
 *
 * @param {string} file Path from the root of the repository, with forward slashes.
 * @param {string[]} lines The lines of code of the file, comments excluded.
 * @param {Record<string, Record<string, number>>} [baseline] What was already there.
 * @returns {string[]} One sentence in Italian for each habit that grew.
 */
export function habitWarnings(file, lines, baseline = BASELINE) {
  const counts = habitCounts(file, lines)
  return HABITS.flatMap((habit) => {
    const found = counts[habit.id] ?? 0
    const old = baseline[file]?.[habit.id] ?? 0
    return found > old ? [`${file}: ${habit.advice} (${found - old} righe nuove)`] : []
  })
}
