import { useEffect, useState } from 'react'
import { useLanguage } from '../../language'
import { useLightPage } from '../../lightPage'
import { CodeBlock } from './CodeBlock'

/** The library is heavy: it is loaded the first time an answer has a diagram, not at start. */
let loading: Promise<typeof import('mermaid').default> | null = null
let counter = 0

/**
 * Draws a diagram, loading Mermaid the first time.
 *
 * ! `securityLevel: 'strict'` makes Mermaid clean the drawing: the result goes into the page as HTML.
 *
 * @param code the Mermaid source
 * @param light the page is light: the dark colours would leave arrows nobody can see
 * @returns the drawing, or null when the source is not a diagram
 */
async function draw(code: string, light: boolean): Promise<string | null> {
  const mermaid = await (loading ??= import('mermaid').then((module) => module.default))
  mermaid.initialize({ startOnLoad: false, securityLevel: 'strict', theme: light ? 'neutral' : 'dark' })
  if (!(await mermaid.parse(code, { suppressErrors: true }))) return null
  counter += 1
  return (await mermaid.render(`diagram-${counter}`, code)).svg
}

/**
 * A diagram written in Mermaid, drawn as a picture. The source stays one tap away, and is shown
 * instead of the picture when it cannot be drawn. Nothing leaves the computer.
 *
 * @param props.code the Mermaid source
 * @returns the framed diagram, or the plain code block
 */
export function MermaidBlock({ code }: { code: string }) {
  const labels = useLanguage().testi.chat
  const light = useLightPage()
  const [drawing, setDrawing] = useState<{ source: string; svg: string | null } | null>(null)
  const [showSource, setShowSource] = useState(false)

  useEffect(() => {
    let current = true
    void draw(code, light)
      .catch(() => null)
      .then((svg) => {
        if (current) setDrawing({ source: code, svg })
      })
    return () => {
      current = false
    }
  }, [code, light])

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
