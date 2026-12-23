// The graphic rules that stop the check (see .claude/skills/grafica/SKILL.md). They are here because
// a rule written only in a document is forgotten: whoever breaks one is told while writing.

// Names that are the same in every language: these may stay in a component.
const SAME_NAMES =
  '(?:Fioca|Bit|Ollama(?: Cloud)?|Python|JavaScript|Telegram|WhatsApp|LM Studio|Word|Excel|PowerPoint|Markdown|Coding|Enter|Esc|Tab|Shift|Ctrl)'
// One capital word, and maybe more after it.
const WORDS = '[A-ZÀ-Ú][a-zà-ú’]+(?: [\\wà-ú’]+)*[.…?!]?'

// Each rule reads one line at a time, comments excluded.
const LINE_RULES = [
  [
    // Variants (placeholder:, disabled:, hover:) are left alone: only the text as it is read counts.
    /(?<![\w:\]-])text-(?:white|cream)\/(?!70\b)\d+/,
    'testo sbiadito: chip, tasti, campi e righe usano text-white pieno, le spiegazioni text-white/70'
  ],
  [
    // `btn` alone has no colour: in the light theme it reads as plain text. A class name is `btn` between
    // quotes, backticks or spaces, so variables called `btn` are left alone.
    /^(?!.*\bbtn-(?:solid|outline|ghost|icon)\b)(?=.*(?:className|class)\b.*(?<=["'`\s{])btn(?=["'`\s}]))/,
    'un tasto btn senza colore: aggiungi btn-solid, btn-outline, btn-ghost o btn-icon'
  ],
  [
    // Words between tags, or a line that is a sentence.
    new RegExp(`>\\s*(?!${SAME_NAMES}\\s*<)${WORDS}\\s*</|^\\s+(?!${SAME_NAMES}$)${WORDS.replace(')*', ')+')}$`),
    'parole scritte nel componente: in inglese resterebbero in italiano, vanno in src/shared/lingue/'
  ],
  [/\baria-modal\b/, 'una finestra scritta a mano: usa common/Modal (fuoco, Esc e lettori di schermo)'],
  [
    /(?=.*\brounded-full\b)(?=.*(?<![\w:-])py-[\d.]+)(?=.*(?<![\w:-])text-(?:micro|xs|code)\b)/,
    'un chip o tasto di un’altra misura: tutti alti 36 px con text-sm (classe btn)'
  ]
]

// A button holding one icon and nothing else.
const ICON_BUTTON = /<button\b[^<]*>\s*<[A-Z]\w*\b[^<]*\/>\s*<\/button>/g

/**
 * How many icon-only buttons have no tooltip around them.
 *
 * @param {string} source Text of the file, better without comment lines.
 * @returns {number} Buttons outside any `<Hint>`.
 */
export function bareIconButtons(source) {
  let bare = 0
  for (const match of source.matchAll(ICON_BUTTON)) {
    const before = source.slice(0, match.index)
    if (before.lastIndexOf('<Hint ') <= before.lastIndexOf('</Hint>')) bare += 1
  }
  return bare
}

/**
 * What a file of the interface does against the graphic rules.
 *
 * @param {string} file Path from the root of the repository, with forward slashes.
 * @param {string[]} lines The lines of code of the file, comments excluded.
 * @returns {string[]} One sentence in Italian for each rule broken, with how many times.
 */
export function designBreaks(file, lines) {
  if (!file.startsWith('src/renderer/src/') || !/\.tsx?$/.test(file)) return []
  const broken = LINE_RULES.flatMap(([pattern, advice]) => {
    const found = lines.filter((line) => pattern.test(line)).length
    return found ? [`${file}: ${advice} (${found} righe)`] : []
  })
  const bare = bareIconButtons(lines.join('\n'))
  if (bare) broken.push(`${file}: un tasto con la sola icona senza tooltip: mettilo in <Hint> (${bare})`)
  return broken
}
