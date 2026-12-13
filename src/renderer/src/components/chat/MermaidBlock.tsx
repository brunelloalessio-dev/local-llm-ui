import { useEffect, useState } from 'react'
import { useLanguage } from '../../language'
import { CodeBlock } from './CodeBlock'

/** The library is heavy: it is loaded the first time an answer has a diagram, not at start. */
let loading: Promise<typeof import('mermaid').default> | null = null

/**
 * Loads Mermaid once and sets it up.
 *
 * ! `securityLevel: 'strict'` makes Mermaid clean the drawing: the result goes into the page as HTML.
 *
 * @returns the library, ready to draw
 */
function loadMermaid(): Promise<typeof import('mermaid').default> {
  loading ??= import('mermaid').then((module) => {
    module.default.initialize({ startOnLoad: false, securityLevel: 'strict', theme: 'dark' })
    return module.default
  })
  return loading
}

let counter = 0

/**
 * A diagram written in Mermaid, drawn as a picture. The source stays one tap away, and is shown
 * instead of the picture when it cannot be drawn. Nothing leaves the computer.
 *
 * @param props.code the Mermaid source
 * @returns the framed diagram, or the plain code block
 */
export function MermaidBlock({ code }: { code: string }) {
  const labels = useLanguage().testi.chat
  const [drawing, setDrawing] = useState<{ source: string; svg: string | null } | null>(null)
  const [showSource, setShowSource] = useState(false)

  useEffect(() => {
    let current = true
    void loadMermaid()
      .then(async (mermaid) => {
        const valid = await mermaid.parse(code, { suppressErrors: true })
        if (!valid) return null
        counter += 1
        return (await mermaid.render(`diagram-${counter}`, code)).svg
      })
      .catch(() => null)
      .then((svg) => {
        if (current) setDrawing({ source: code, svg })
      })
    return () => {
      current = false
    }
  }, [code])

  const ready = drawing?.source === code ? drawing : null
  if (ready && !ready.svg) return <CodeBlock code={code} lang="mermaid" />
  if (showSource || !ready) return <CodeBlock code={code} lang="mermaid" />
  return (
    <div className="my-3 overflow-hidden rounded-xl border border-white/10 bg-raised">
      <div className="flex items-center justify-between px-3 py-1.5 text-xs text-white/70">
        <span>{labels.diagram}</span>
        <button
          type="button"
          onClick={() => setShowSource(true)}
          className="text-white min-h-9 py-1 text-sm rounded-md px-2 hover:bg-white/10 hover:text-white"
        >
          {labels.code}
        </button>
      </div>
      <div className="overflow-x-auto px-3 pb-3" dangerouslySetInnerHTML={{ __html: ready.svg ?? '' }} />
    </div>
  )
}
