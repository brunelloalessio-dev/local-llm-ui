import { useMemo, useState } from 'react'
import hljs from 'highlight.js/lib/core'
import bash from 'highlight.js/lib/languages/bash'
import css from 'highlight.js/lib/languages/css'
import json from 'highlight.js/lib/languages/json'
import markdown from 'highlight.js/lib/languages/markdown'
import python from 'highlight.js/lib/languages/python'
import sql from 'highlight.js/lib/languages/sql'
import typescript from 'highlight.js/lib/languages/typescript'
import xml from 'highlight.js/lib/languages/xml'
import 'highlight.js/styles/github-dark.css'
import { useLanguage } from '../../language'
import { copyText } from './share'

// Only the languages likely to show up are registered, to keep the bundle small.
hljs.registerLanguage('bash', bash)
hljs.registerLanguage('sh', bash)
hljs.registerLanguage('css', css)
hljs.registerLanguage('json', json)
hljs.registerLanguage('markdown', markdown)
hljs.registerLanguage('md', markdown)
hljs.registerLanguage('python', python)
hljs.registerLanguage('py', python)
hljs.registerLanguage('sql', sql)
hljs.registerLanguage('typescript', typescript)
hljs.registerLanguage('ts', typescript)
hljs.registerLanguage('javascript', typescript)
hljs.registerLanguage('js', typescript)
hljs.registerLanguage('tsx', typescript)
hljs.registerLanguage('jsx', typescript)
hljs.registerLanguage('html', xml)
hljs.registerLanguage('xml', xml)

/**
 * Makes plain text safe to be inserted as HTML.
 *
 * @param value the raw text
 * @returns the text with &, < and > turned into entities
 */
function escapeHtml(value: string): string {
  return value.replace(/&/g, '&amp;').replace(/</g, '&lt;').replace(/>/g, '&gt;')
}

/**
 * Colours a piece of code.
 *
 * ! The result goes into dangerouslySetInnerHTML: every path must return escaped HTML.
 *
 * @param code the source to colour
 * @param lang language written after the opening fence, if any
 * @returns HTML; for an unknown language, the escaped code without colours
 */
function highlight(code: string, lang?: string): string {
  if (lang && hljs.getLanguage(lang)) return hljs.highlight(code, { language: lang }).value
  return escapeHtml(code)
}

/**
 * A block of code with its language and a button to copy it.
 *
 * @param props.code the source to show
 * @param props.lang its language, if known
 * @returns the framed block
 */
export function CodeBlock({ code, lang }: { code: string; lang?: string }) {
  const [copied, setCopied] = useState(false)
  const labels = useLanguage().testi.chat
  const html = useMemo(() => highlight(code, lang), [code, lang])

  /** Copies the code and shows the confirmation on the button for a moment. */
  function copy() {
    if (!copyText(code)) return
    setCopied(true)
    window.setTimeout(() => setCopied(false), 1400)
  }

  return (
    <div className="my-3 overflow-hidden rounded-xl border border-white/10 bg-raised">
      <div className="flex items-center justify-between px-3 py-1.5 text-xs text-white/70">
        <span>{lang || labels.code}</span>
        <button
          type="button"
          onClick={copy}
          className="text-white min-h-9 py-1 text-sm rounded-md px-2 hover:bg-white/10 hover:text-white"
        >
          {copied ? labels.copied : labels.copy}
        </button>
      </div>
      <pre className="overflow-x-auto px-3 pb-3 text-code leading-6">
        <code className="hljs" dangerouslySetInnerHTML={{ __html: html }} />
      </pre>
    </div>
  )
}
