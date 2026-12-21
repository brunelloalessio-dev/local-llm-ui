import { memo, useContext, useMemo } from 'react'
import ReactMarkdown, { type Components } from 'react-markdown'
import remarkGfm from 'remark-gfm'
import { CodeBlock } from './CodeBlock'
import { parseChart } from '../../../../shared/chart'
import { ChartBlock } from './ChartBlock'
import { parseExpenses } from '../../../../shared/expenses'
import { ExpensesBlock } from './ExpensesBlock'
import { MermaidBlock } from './MermaidBlock'
import { ContactBlock } from './ContactBlock'
import { QrBlock } from './QrBlock'
import { TableBlock } from './TableBlock'
import { useLanguage } from '../../language'
import { CitationChip } from './CitationChip'
import { CitationContext } from './citations'
import { pageOfHref } from '../../../../shared/pageCitations'
import { useMathText } from './useMathPlugins'

// A node of the HTML tree handed over by rehype, reduced to what is read here.
type HastNode = {
  type: string
  tagName?: string
  value?: string
  properties?: Record<string, unknown>
  children?: HastNode[]
}

/**
 * A rehype plugin that puts every word in its own span: React keeps the ones already on screen,
 * so the fade starts only for the words that have just arrived.
 *
 * @returns the transform applied to the tree
 */
function wordByWord() {
  /**
   * Splits the text of a node and of its children into words. Code is left untouched.
   *
   * @param node the node, changed in place
   */
  const split = (node: HastNode) => {
    if (!node.children || node.tagName === 'pre' || node.tagName === 'code') return
    // ! A drawn formula is a tree of its own: splitting its text would break it apart.
    if (String(node.properties?.className ?? '').includes('katex')) return
    node.children = node.children.flatMap((child): HastNode[] => {
      if (child.type !== 'text') {
        split(child)
        return [child]
      }
      return (child.value || '')
        .split(/(\s+)/)
        .filter(Boolean)
        .map((piece) =>
          piece.trim()
            ? {
                type: 'element',
                tagName: 'span',
                properties: { className: ['parola'] },
                children: [{ type: 'text', value: piece }]
              }
            : { type: 'text', value: piece }
        )
    })
  }
  return (tree: HastNode) => split(tree)
}

/**
 * An answer written in Markdown. Links open outside the app and remote images are not loaded.
 * «[pagina N]» is a button when a `CitationContext` can open that page.
 * Thanks to `memo`, each arriving word redraws only the answer in progress, not the whole chat.
 *
 * @param props.text the Markdown
 * @param props.streaming true while it is still being written
 * @returns the formatted answer
 */
export const MarkdownView = memo(function MarkdownView({ text, streaming }: { text: string; streaming?: boolean }) {
  const labels = useLanguage().testi.chat
  const cite = useContext(CitationContext)
  // ! These are used as component types: new ones at every word would build the tables and
  // ! blocks again from scratch, losing their scroll and replaying the fade.
  const components = useMemo<Components>(
    () => ({
      // The frame is drawn by the code renderer below: the default <pre> would double it.
      pre({ children }) {
        return <>{children}</>
      },
      code({ className, children }) {
        const raw = String(children).replace(/\n$/, '')
        const lang = /language-([\w-]+)/.exec(className || '')?.[1]
        const inline = !className && !raw.includes('\n')
        if (inline) {
          return <code className={className}>{children}</code>
        }
        // While streaming, plain code: colouring it again at every word would be wasted work.
        if (streaming) {
          return (
            <pre className="my-3 overflow-x-auto rounded-xl border border-white/10 bg-raised px-3 py-3 text-code">
              <code>{raw}</code>
            </pre>
          )
        }
        if (lang === 'mermaid') return <MermaidBlock code={raw} />
        if (lang === 'qr') return <QrBlock code={raw} />
        if (lang === 'contatto') return <ContactBlock code={raw} />
        if (lang === 'spese' && parseExpenses(raw)) return <ExpensesBlock code={raw} />
        // A model often writes the chart's data as «json»: it is drawn too when it reads as a chart.
        if (lang === 'grafico' || (lang === 'json' && parseChart(raw))) return <ChartBlock code={raw} />
        return <CodeBlock code={raw} lang={lang} />
      },
      table({ children }) {
        return <TableBlock streaming={streaming}>{children}</TableBlock>
      },
      // ! A remote image would load by itself and carry out whatever is in its address.
      // It stays a link, with the site in the open: only whoever taps it opens it.
      img({ src, alt }) {
        const href = typeof src === 'string' ? src : ''
        if (!/^https?:\/\//i.test(href)) return <span>{alt || labels.picture}</span>
        let site = href
        try {
          site = new URL(href).hostname
        } catch {
          /* keeps the whole address */
        }
        return (
          <a
            href={href}
            onClick={(event) => {
              event.preventDefault()
              void window.lume.openExternal(href)
            }}
          >
            {alt || labels.picture} ({site})
          </a>
        )
      },
      a({ href, children }) {
        const page = pageOfHref(href)
        // Without a file to open the citation is never turned into a link: it stays as written.
        if (page !== null && cite) return <CitationChip page={page} onOpen={cite} />
        return (
          <a
            href={href}
            onClick={(event) => {
              event.preventDefault()
              if (href) void window.lume.openExternal(href)
            }}
          >
            {children}
          </a>
        )
      }
    }),
    [streaming, labels, cite]
  )
  const shown = useMathText(text, Boolean(cite))
  const rehype = [...shown.rehype, ...(streaming ? [wordByWord] : [])]
  return (
    <div
      className={`${streaming ? 'scrivendo ' : ''}markdown prose prose-invert prose-neutral max-w-none prose-p:my-3 prose-headings:mb-2 prose-headings:mt-5 prose-headings:font-semibold prose-a:text-sky-300 prose-code:rounded prose-code:bg-white/10 prose-code:px-1 prose-code:py-0.5 prose-code:font-normal prose-code:text-sky-100 prose-code:before:content-none prose-code:after:content-none`}
    >
      <ReactMarkdown remarkPlugins={[remarkGfm, ...shown.remark]} rehypePlugins={rehype} components={components}>
        {shown.text}
      </ReactMarkdown>
    </div>
  )
})
