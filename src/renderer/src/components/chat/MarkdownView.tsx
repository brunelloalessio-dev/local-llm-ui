import { memo } from 'react'
import ReactMarkdown from 'react-markdown'
import remarkGfm from 'remark-gfm'
import { CodeBlock } from './CodeBlock'

type Nodo = { type: string; tagName?: string; value?: string; properties?: Record<string, unknown>; children?: Nodo[] }

/**
 * Mette ogni parola in un suo span: React tiene quelli già a schermo,
 * quindi la dissolvenza parte solo per le parole appena arrivate.
 */
function parolaPerParola() {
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

/** Con `memo` a ogni parola che arriva si ridisegna solo la risposta in corso, non tutta la chat. */
export const MarkdownView = memo(function MarkdownView({ text, streaming }: { text: string; streaming?: boolean }) {
  return (
    <div className={`${streaming ? 'scrivendo ' : ''}markdown prose prose-invert prose-neutral max-w-none prose-p:my-3 prose-headings:mb-2 prose-headings:mt-5 prose-headings:font-semibold prose-a:text-sky-300 prose-code:rounded prose-code:bg-white/10 prose-code:px-1 prose-code:py-0.5 prose-code:font-normal prose-code:text-sky-100 prose-code:before:content-none prose-code:after:content-none`}>
      <ReactMarkdown
        remarkPlugins={[remarkGfm]}
        rehypePlugins={streaming ? [parolaPerParola] : []}
        components={{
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
            if (streaming) {
              return (
                <pre className="my-3 overflow-x-auto rounded-xl border border-white/10 bg-[#101010] px-3 py-3 text-[13px]">
                  <code>{raw}</code>
                </pre>
              )
            }
            return <CodeBlock code={raw} lang={lang} />
          },
          // Un'immagine remota partirebbe da sola e porterebbe fuori ciò che c'è nel suo indirizzo.
          // Resta un collegamento, con il sito in chiaro: la apre solo chi tocca.
          img({ src, alt }) {
            const href = typeof src === 'string' ? src : ''
            if (!/^https?:\/\//i.test(href)) return <span>{alt || 'Immagine'}</span>
            let sito = href
            try {
              sito = new URL(href).hostname
            } catch {
              /* resta l'indirizzo intero */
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
