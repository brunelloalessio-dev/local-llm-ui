import { memo } from 'react'
import ReactMarkdown from 'react-markdown'
import remarkGfm from 'remark-gfm'
import { CodeBlock } from './CodeBlock'

// A node of the HTML tree handed over by rehype, reduced to what is read here.
type Nodo = { type: string; tagName?: string; value?: string; properties?: Record<string, unknown>; children?: Nodo[] }

/**
 * A rehype plugin that puts every word in its own span: React keeps the ones already on screen,
 * so the fade starts only for the words that have just arrived.
 *
 * @returns the transform applied to the tree
 */
function parolaPerParola() {
  /**
   * Splits the text of a node and of its children into words. Code is left untouched.
   *
   * @param nodo the node, changed in place
   */
  const dividi = (nodo: Nodo) => {
    if (!nodo.children || nodo.tagName === 'pre' || nodo.tagName === 'code') return
    nodo.children = nodo.children.flatMap((figlio): Nodo[] => {
      if (figlio.type !== 'text') {
        dividi(figlio)
        return [figlio]
      }
      return (figlio.value || '')
        .split(/(\s+)/)
        .filter(Boolean)
        .map((pezzo) =>
          pezzo.trim()
            ? { type: 'element', tagName: 'span', properties: { className: ['parola'] }, children: [{ type: 'text', value: pezzo }] }
            : { type: 'text', value: pezzo }
        )
    })
  }
  return (albero: Nodo) => dividi(albero)
}

/**
 * An answer written in Markdown. Links open outside the app and remote images are not loaded.
 * Thanks to `memo`, each arriving word redraws only the answer in progress, not the whole chat.
 *
 * @param props.text the Markdown
 * @param props.streaming true while it is still being written
 * @returns the formatted answer
 */
export const MarkdownView = memo(function MarkdownView({ text, streaming }: { text: string; streaming?: boolean }) {
  return (
    <div className={`${streaming ? 'scrivendo ' : ''}markdown prose prose-invert prose-neutral max-w-none prose-p:my-3 prose-headings:mb-2 prose-headings:mt-5 prose-headings:font-semibold prose-a:text-sky-300 prose-code:rounded prose-code:bg-white/10 prose-code:px-1 prose-code:py-0.5 prose-code:font-normal prose-code:text-sky-100 prose-code:before:content-none prose-code:after:content-none`}>
      <ReactMarkdown
        remarkPlugins={[remarkGfm]}
        rehypePlugins={streaming ? [parolaPerParola] : []}
        components={{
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
                <pre className="my-3 overflow-x-auto rounded-xl border border-white/10 bg-[#101010] px-3 py-3 text-[13px]">
                  <code>{raw}</code>
                </pre>
              )
            }
            return <CodeBlock code={raw} lang={lang} />
          },
          // ! A remote image would load by itself and carry out whatever is in its address.
          // It stays a link, with the site in the open: only whoever taps it opens it.
          img({ src, alt }) {
            const href = typeof src === 'string' ? src : ''
            if (!/^https?:\/\//i.test(href)) return <span>{alt || 'Immagine'}</span>
            let sito = href
            try {
              sito = new URL(href).hostname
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
                {alt || 'Immagine'} ({sito})
              </a>
            )
          },
          a({ href, children }) {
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
        }}
      >
        {text}
      </ReactMarkdown>
    </div>
  )
})
