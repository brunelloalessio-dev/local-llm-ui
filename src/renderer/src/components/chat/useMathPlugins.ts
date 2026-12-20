import { useEffect, useState } from 'react'
import type { Options } from 'react-markdown'
import { hasMath, mathText } from '../../../../shared/mathText'
import { linkPageCitations } from '../../../../shared/pageCitations'

type PluggableList = NonNullable<Options['remarkPlugins']>

/** The two plugins that draw formulas, once loaded. */
type MathPlugins = { remark: PluggableList; rehype: PluggableList }

// Loaded once for the whole app: every answer with a formula shares them.
let loaded: MathPlugins | null = null
let loading: Promise<MathPlugins> | null = null

/**
 * Loads KaTeX and its Markdown plugins, with their styles, the first time an answer has a formula.
 *
 * @returns the plugins
 */
function loadMath(): Promise<MathPlugins> {
  loading ??= Promise.all([import('remark-math'), import('rehype-katex'), import('katex/dist/katex.min.css')]).then(
    ([remarkMath, rehypeKatex]) => {
      // ! A formula the model wrote wrong is shown in red as written, never thrown: the answer must still render.
      loaded = { remark: [remarkMath.default], rehype: [[rehypeKatex.default, { throwOnError: false, strict: false }]] }
      return loaded
    }
  )
  return loading
}

/**
 * The plugins that draw formulas, loaded only when an answer needs them so the app starts as fast as before.
 *
 * @param needed - whether the answer has a formula
 * @returns the plugins, or null while they load or when they are not needed
 */
export function useMathPlugins(needed: boolean): MathPlugins | null {
  const [plugins, setPlugins] = useState(loaded)
  useEffect(() => {
    if (needed && !plugins) void loadMath().then(setPlugins)
  }, [needed, plugins])
  return needed ? plugins : null
}

/**
 * The text and the plugins of an answer: page citations turned into links when they can open, and
 * formulas drawn once their plugins are loaded.
 *
 * @param text - the Markdown of the answer
 * @param cites - whether a page citation can be opened here
 * @returns the text to render and the plugins to add
 */
export function useMathText(text: string, cites: boolean) {
  const math = useMathPlugins(hasMath(text))
  const cited = cites ? linkPageCitations(text) : text
  return { text: math ? mathText(cited) : cited, remark: math?.remark ?? [], rehype: math?.rehype ?? [] }
}
