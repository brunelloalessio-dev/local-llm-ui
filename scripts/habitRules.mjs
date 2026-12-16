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
  },
  {
    id: 'limit',
    where: (file) => file.startsWith('src/') && /\.tsx?$/.test(file) && file !== 'src/shared/limits.ts',
    // `const X_MAX = 8`, `export const NAME_MIN_AGE = 5 * 60`: a name with MAX, MIN or LIMIT as a whole word.
    line: /^\s*(?:export\s+)?const\s+[A-Z][A-Z0-9_]*_(?:MAX|MIN|LIMIT)(?![A-Z])[A-Z0-9_]*\s*(?::[^=]+)?=\s*[\d(]/,
    advice:
      'un limite numerico scritto nel file: i limiti stanno in src/shared/limits.ts (restano qui solo le soglie di un formato)'
  },
  {
    id: 'typeof',
    where: (file) => /^src\/(?:main|shared)\//.test(file) && /\.tsx?$/.test(file) && file !== 'src/shared/validate.ts',
    line: /\btypeof\s+[^=!]+?\s*[!=]==\s*'string'/,
    advice:
      "typeof x === 'string' scritto a mano: usa boundedText, trimmedText, oneLine o isObject di shared/validate.ts"
  },
  {
    id: 'italian',
    where: (file) => file.startsWith('src/renderer/') && file.endsWith('.tsx'),
    // Text between `>` and `<` on one line with a common Italian word or an accent: `>Salva<`, `>Non ci sono chat<`.
    line: /<[^<>]*>[^<>{}]*(?:\b(?:il|lo|la|le|gli|della|dei|non|che|per|una|con|sono|di|da|nel|sul)\b|[àèéìòù])[^<>{}]*</i,
    advice:
      'testo italiano scritto in un componente: i testi dell’interfaccia stanno in src/shared/lingue/ (italiano e inglese) e si prendono con useLanguage()'
  }
]

// What the code already did when each rule arrived: file, then habit, then how many lines.
export const BASELINE = {
  'src/main/audioText.ts': { typeof: 4 },
  'src/main/bot/telegram.ts': { typeof: 2 },
  'src/main/codeDecision.ts': { typeof: 2 },
  'src/main/codeRunner.ts': { limit: 1 },
  'src/main/coding/confine.ts': { typeof: 1 },
  'src/main/coding/diagnostics.ts': { typeof: 1 },
  'src/main/coding/git.ts': { limit: 1 },
  'src/main/coding/repos.ts': { typeof: 1 },
  'src/main/coding/steps.ts': { typeof: 1 },
  'src/main/coding/window.ts': { typeof: 1 },
  'src/main/encryption.ts': { typeof: 1 },
  'src/main/fileChange.ts': { typeof: 2 },
  'src/main/index.ts': { typeof: 1 },
  'src/main/iphoneScan.ts': { limit: 1, typeof: 1 },
  'src/main/javascriptRun.ts': { limit: 1 },
  'src/main/mcp/client.ts': { limit: 2, typeof: 1 },
  'src/main/notebookFiles.ts': { typeof: 1 },
  'src/main/oldOffice.ts': { typeof: 2 },
  'src/main/oldOfficeWorker.ts': { limit: 1 },
  'src/main/ollamaStatus.ts': { typeof: 1 },
  'src/main/ollamaStream.ts': { typeof: 1 },
  'src/main/openaiCompat.ts': { typeof: 3 },
  'src/main/patchDecision.ts': { typeof: 2 },
  'src/main/reply/mcpCall.ts': { typeof: 1 },
  'src/main/reply/onlineCall.ts': { typeof: 1 },
  'src/main/reply/request.ts': { typeof: 3 },
  'src/main/reply/revisionCall.ts': { limit: 1 },
  'src/main/reply/unfinished.ts': { typeof: 1 },
  'src/main/service/automationOps.ts': { typeof: 1 },
  'src/main/service/chatOps.ts': { typeof: 1 },
  'src/main/storage/dataKey.ts': { typeof: 2 },
  'src/main/storage/disk.ts': { typeof: 2 },
  'src/main/storage/preferences.ts': { typeof: 1 },
  'src/main/storage/recordings.ts': { typeof: 1 },
  'src/main/storage/settings.ts': { typeof: 1 },
  'src/main/studyDecision.ts': { typeof: 1 },
  'src/main/voice.ts': { typeof: 2 },
  'src/renderer/src/components/automations/AutomationActions.tsx': { pill: 1 },
  'src/renderer/src/components/chat/AutomationCard.tsx': { pill: 1 },
  'src/renderer/src/components/chat/ChatNotices.tsx': { pill: 1 },
  'src/renderer/src/components/chat/QuoteBar.tsx': { pill: 1 },
  'src/renderer/src/components/chat/WorkLog.tsx': { pill: 1 },
  'src/renderer/src/components/chat/moreItems.ts': { limit: 1 },
  'src/renderer/src/components/coding/BranchMenu.tsx': { pill: 1 },
  'src/renderer/src/components/coding/CommitToggle.tsx': { pill: 1 },
  'src/renderer/src/components/coding/LevelSwitch.tsx': { pill: 1 },
  'src/renderer/src/components/onboarding/Connect.tsx': { pill: 1 },
  'src/renderer/src/components/onboarding/setupRows.tsx': { pill: 1 },
  'src/renderer/src/components/prompts/ImportProcedure.tsx': { pill: 1 },
  'src/renderer/src/components/prompts/PromptRow.tsx': { pill: 2 },
  'src/renderer/src/components/prompts/PromptsSheet.tsx': { pill: 2 },
  'src/renderer/src/components/sidebar/DeletedChatBar.tsx': { pill: 1 },
  'src/shared/attachments.ts': { typeof: 1 },
  'src/shared/automationLog.ts': { limit: 1 },
  'src/shared/automationProposal.ts': { typeof: 4 },
  'src/shared/automations.ts': { typeof: 1 },
  'src/shared/backup.ts': { typeof: 15 },
  'src/shared/calculator.ts': { limit: 2, typeof: 2 },
  'src/shared/calendarChoice.ts': { typeof: 2 },
  'src/shared/chatProcedure.ts': { limit: 1 },
  'src/shared/codeRun.ts': { typeof: 1 },
  'src/shared/deepSearch.ts': { limit: 3 },
  'src/shared/documentParts.ts': { limit: 2 },
  'src/shared/errorLog.ts': { typeof: 2 },
  'src/shared/eventList.ts': { typeof: 1 },
  'src/shared/exact/dates.ts': { typeof: 2 },
  'src/shared/exact/formats.ts': { typeof: 1 },
  'src/shared/exact/units.ts': { typeof: 3 },
  'src/shared/lingue/index.ts': { typeof: 1 },
  'src/shared/localServers.ts': { typeof: 1 },
  'src/shared/noteCleanup.ts': { limit: 2, typeof: 1 },
  'src/shared/notebooks.ts': { typeof: 1 },
  'src/shared/office/chart.ts': { limit: 2 },
  'src/shared/office/docxParts.ts': { limit: 3 },
  'src/shared/office/xlsx.ts': { limit: 6 },
  'src/shared/office/zip.ts': { limit: 1 },
  'src/shared/online/wikipedia.ts': { typeof: 1 },
  'src/shared/patch.ts': { typeof: 3 },
  'src/shared/procedureFile.ts': { typeof: 1 },
  'src/shared/prompts.ts': { typeof: 2 },
  'src/shared/quickShortcut.ts': { typeof: 1 },
  'src/shared/replyTail.ts': { typeof: 1 },
  'src/shared/repoMap.ts': { limit: 3 },
  'src/shared/requests.ts': { typeof: 7 },
  'src/shared/retention.ts': { limit: 1, typeof: 4 },
  'src/shared/revision.ts': { typeof: 1 },
  'src/shared/searxng.ts': { typeof: 1 },
  'src/shared/studyCards.ts': { limit: 1, typeof: 2 },
  'src/shared/tempCleanup.ts': { limit: 1 },
  'src/shared/typedPaths.ts': { limit: 1 },
  'src/shared/usageStats.ts': { typeof: 1 },
  'src/shared/visionText.ts': { limit: 1 },
  'src/shared/whatsNew.ts': { limit: 1 },
  'src/shared/zoom.ts': { limit: 1 }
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
