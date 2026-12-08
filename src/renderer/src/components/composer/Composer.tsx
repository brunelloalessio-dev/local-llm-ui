import { useEffect, useRef, useState, type ClipboardEvent } from 'react'
import * as DropdownMenu from '@radix-ui/react-dropdown-menu'
import { ArrowUp, Brain, FileText, Globe, Image as ImageIcon, Mic, Plus, Square, X } from 'lucide-react'
import { MAX_ATTACHMENTS } from '../../../../shared/attachments'
import { tooLong } from '../../../../shared/documentParts'
import { MODES, type Attachment, type Mode } from '../../../../shared/types'
import { startDictation } from '../../dictation'
import { prepareDocument } from '../../textDocument'
import { preparePhoto } from '../../photo'
import { useLanguage } from '../../language'
import { etichettaModello } from './modelNames'
import { MenuScelta } from './MenuScelta'
import { Flag } from './Flag'

/**
 * The box where the message is written: attachments, text, mode and model, Web, reasoning,
 * dictation and the button that sends or stops. Enter sends, Shift+Enter goes to a new line.
 *
 * @param props.value the text; onChange changes it
 * @param props.image attached photo as a data URL, or null; onImage changes it
 * @param props.documenti attached documents; onDocumenti changes them
 * @param props.onSubmit sends the message
 * @param props.onStop stops the answer
 * @param props.busy true while the model is working
 * @param props.mode mode of the chat; onMode changes it
 * @param props.model chosen model; onModel changes it
 * @param props.models models offered by the server
 * @param props.webSearch whether web search is on; onWebSearch changes it
 * @param props.think whether reasoning is on; onThink changes it
 * @param props.disabled true when the model server does not answer
 * @param props.spazio characters of documents that fit whole in the context
 * @returns the composer
 */
export function Composer({
  value,
  onChange,
  image,
  onImage,
  documenti,
  onDocumenti,
  onSubmit,
  onStop,
  busy,
  mode,
  onMode,
  model,
  models,
  onModel,
  webSearch,
  onWebSearch,
  think,
  onThink,
  disabled,
  spazio
}: {
  value: string
  onChange: (value: string) => void
  image: string | null
  onImage: (image: string | null) => void
  documenti: Attachment[]
  onDocumenti: (documenti: Attachment[]) => void
  onSubmit: () => void
  onStop: () => void
  busy: boolean
  mode: Mode
  onMode: (mode: Mode) => void
  model: string
  models: string[]
  onModel: (model: string) => void
  webSearch: boolean
  onWebSearch: (value: boolean) => void
  think: boolean
  onThink: (value: boolean) => void
  disabled: boolean
  /** Characters of documents that fit whole in the context. */
  spazio: number
}) {
  const { lingua, testi: tutti } = useLanguage()
  const testi = tutti.casella
  const ref = useRef<HTMLTextAreaElement>(null)
  const file = useRef<HTMLInputElement>(null)
  const docFile = useRef<HTMLInputElement>(null)
  // How to stop the dictation in progress, and the text that was there when it started.
  const fermaDetta = useRef<(() => void) | null>(null)
  const baseDetta = useRef('')
  const [ascolto, setAscolto] = useState(false)
  const [allegatoErrore, setAllegatoErrore] = useState('')

  /** Stops listening, if it was. */
  function fermaDettatura() {
    fermaDetta.current?.()
    fermaDetta.current = null
    setAscolto(false)
  }

  /** The microphone button: starts the dictation, or stops it. */
  function detta() {
    if (ascolto) {
      fermaDettatura()
      return
    }
    // Dictation sends the whole phrase again as it improves: it is appended to what was there before.
    baseDetta.current = value.trim()
    setAllegatoErrore('')
    setAscolto(true)
    fermaDetta.current = startDictation(
      (dettato) => {
        const pezzo = dettato.replace(/\s+/g, ' ').trim()
        onChange([baseDetta.current, pezzo].filter(Boolean).join(' '))
      },
      (errore) => {
        fermaDetta.current = null
        setAscolto(false)
        if (errore) setAllegatoErrore(errore)
      },
      tutti.dettatura
    )
  }

  // Once a message is on its way the microphone goes off.
  useEffect(() => {
    if (!busy) return
    fermaDettatura()
  }, [busy])

  // ! Leaving the screen must not leave the microphone on.
  useEffect(() => () => fermaDetta.current?.(), [])

  /**
   * Reads and attaches documents, up to the limit.
   *
   * @param files the chosen files
   */
  async function aggiungiDocumenti(files: File[]) {
    const prossimo = [...documenti]
    let errore = ''
    for (const file of files) {
      if (prossimo.length >= MAX_ATTACHMENTS) {
        errore = tutti.allegati.soloDue
        break
      }
      try {
        prossimo.push(await prepareDocument(file, tutti.allegati))
      } catch (error) {
        errore = error instanceof Error ? error.message : tutti.allegati.documentoIlleggibile
      }
    }
    setAllegatoErrore(errore)
    if (prossimo.length !== documenti.length) onDocumenti(prossimo)
  }

  /**
   * Attaches a pasted picture; pasted text is left to the textarea.
   *
   * @param event the paste event
   */
  function incolla(event: ClipboardEvent<HTMLTextAreaElement>) {
    const voci = [...(event.clipboardData?.items || [])]
    const foto = voci.find((item) => item.kind === 'file' && item.type.startsWith('image/'))?.getAsFile()
    if (!foto) return
    event.preventDefault()
    void preparePhoto(foto, tutti.allegati)
      .then((data) => {
        setAllegatoErrore('')
        onImage(data)
      })
      .catch((error: unknown) => {
        setAllegatoErrore(error instanceof Error ? error.message : tutti.allegati.fotoIlleggibile)
      })
  }

  // The box grows with the text up to a limit; resetting first lets it shrink too.
  useEffect(() => {
    const el = ref.current
    if (!el) return
    el.style.height = '0px'
    el.style.height = `${Math.min(el.scrollHeight, 180)}px`
  }, [value])

  // The chat's model stays in the list even if the server no longer offers it.
  const options = models.includes(model) || !model ? models : [model, ...models]
  const canSend = !disabled && Boolean(value.trim() || image || documenti.length) && Boolean(model)

  return (
    <div lang={lingua} className="border-t border-white/10 bg-[#101010] px-2 pb-2 pt-1 md:rounded-[28px] md:border md:bg-[#141414] md:shadow-[0_16px_60px_rgba(0,0,0,0.4)]">
      {image && (
        <div className="flex items-center gap-2 px-3 pt-2">
          <img src={image} alt={testi.fotoAllegata} className="h-14 w-14 rounded-xl object-cover" />
          <button
            type="button"
            onClick={() => onImage(null)}
            aria-label={testi.togliFoto}
            className="grid h-8 w-8 place-items-center rounded-full text-white/60 hover:bg-white/10 hover:text-white"
          >
            <X size={16} />
          </button>
        </div>
      )}
      {documenti.map((doc, index) => (
        <div key={`${doc.nome}-${index}`} className="flex items-center gap-2 px-3 pt-2">
          <span className="flex min-w-0 items-center gap-2 rounded-xl bg-white/[0.06] px-3 py-2 text-sm text-white/80">
            <FileText size={15} className="shrink-0" />
            <span className="truncate">{doc.nome}</span>
            {(doc.tagliato || tooLong(documenti, spazio)) && (
              <span className="shrink-0 text-xs text-white/45">{doc.tagliato ? testi.accorciato : testi.aParti}</span>
            )}
          </span>
          <button
            type="button"
            onClick={() => onDocumenti(documenti.filter((_, i) => i !== index))}
            aria-label={testi.togli(doc.nome)}
            className="grid h-8 w-8 place-items-center rounded-full text-white/60 hover:bg-white/10 hover:text-white"
          >
            <X size={16} />
          </button>
        </div>
      ))}
      {allegatoErrore && <p className="px-3 pt-2 text-xs text-red-300">{allegatoErrore}</p>}
      <label className="sr-only" htmlFor="messaggio">
        {testi.messaggio}
      </label>
      <textarea
        id="messaggio"
        ref={ref}
        rows={1}
        value={value}
        disabled={disabled}
        placeholder={disabled ? testi.modelloMuto : testi.chiedi}
        onChange={(event) => onChange(event.target.value)}
        onPaste={incolla}
        onKeyDown={(event) => {
          if (event.key === 'Enter' && !event.shiftKey) {
            event.preventDefault()
            if (busy || !canSend) return
            fermaDettatura()
            onSubmit()
          }
        }}
        className="max-h-44 w-full resize-none bg-transparent px-3 py-3 text-base leading-7 text-white outline-none placeholder:text-white/45 disabled:opacity-50 md:text-[15px]"
      />
      <div className="flex items-center gap-1 px-1">
        <input
          ref={file}
          type="file"
          accept="image/*"
          className="hidden"
          onChange={(event) => {
            const scelto = event.target.files?.[0]
            // Cleared so that choosing the same file again fires the change.
            event.target.value = ''
            if (!scelto) return
            void preparePhoto(scelto, tutti.allegati)
              .then((data) => {
                setAllegatoErrore('')
                onImage(data)
              })
              .catch((error: unknown) => {
                setAllegatoErrore(error instanceof Error ? error.message : tutti.allegati.fotoIlleggibile)
              })
          }}
        />
        <input
          ref={docFile}
          type="file"
          accept=".pdf,.txt,.md,.markdown,.csv,.json,application/pdf,text/plain"
          className="hidden"
          multiple
          onChange={(event) => {
            const scelti = [...(event.target.files || [])]
            event.target.value = ''
            if (scelti.length) void aggiungiDocumenti(scelti)
          }}
        />
        <DropdownMenu.Root>
          <DropdownMenu.Trigger asChild>
            <button
              type="button"
              disabled={busy}
              aria-label={testi.allega}
              className="grid h-9 w-9 shrink-0 place-items-center rounded-full text-white/55 hover:bg-white/[0.06] hover:text-white disabled:opacity-40"
            >
              <Plus size={18} strokeWidth={1.75} />
            </button>
          </DropdownMenu.Trigger>
          <DropdownMenu.Portal>
            <DropdownMenu.Content
              side="top"
              align="start"
              sideOffset={8}
              className="z-50 min-w-[180px] rounded-2xl border border-white/10 bg-[#1c1c1c] p-1 text-sm text-white shadow-xl"
            >
              <DropdownMenu.Item
                onSelect={() => file.current?.click()}
                className="flex cursor-pointer items-center gap-2 rounded-xl px-3 py-2 outline-none data-[highlighted]:bg-white/10"
              >
                <ImageIcon size={15} />
                {testi.foto}
              </DropdownMenu.Item>
              <DropdownMenu.Item
                onSelect={() => docFile.current?.click()}
                className="flex cursor-pointer items-center gap-2 rounded-xl px-3 py-2 outline-none data-[highlighted]:bg-white/10"
              >
                <FileText size={15} />
                {testi.documento}
              </DropdownMenu.Item>
            </DropdownMenu.Content>
          </DropdownMenu.Portal>
        </DropdownMenu.Root>
        <div className="flex h-9 min-w-0 items-center rounded-full bg-white/[0.05]">
          <MenuScelta
            label={testi.modalita}
            value={mode}
            display={testi.modi[mode].corto}
            disabled={busy}
            items={MODES.map(({ id }) => ({ id, label: testi.modi[id].nome, hint: testi.modi[id].aiuto }))}
            onChange={(next) => onMode(next as Mode)}
          />
          <span className="h-4 w-px shrink-0 bg-white/10" aria-hidden="true" />
          <MenuScelta
            label={testi.modello}
            value={model}
            display={options.length === 0 ? testi.nessuno : etichettaModello(model, options)}
            disabled={busy || options.length === 0}
            compatto
            items={
              options.length === 0
                ? [{ id: '', label: testi.nessunModello }]
                : options.map((name) => ({ id: name, label: etichettaModello(name, options), hint: name }))
            }
            onChange={onModel}
          />
        </div>
        <Flag
          pressed={webSearch}
          disabled={busy}
          label={testi.web.nome}
          hint={testi.web.aiuto}
          onClick={() => onWebSearch(!webSearch)}
        >
          <Globe size={16} strokeWidth={1.75} />
          <span className="hidden md:inline">{testi.web.corto}</span>
        </Flag>
        <Flag
          pressed={think}
          disabled={busy}
          label={testi.ragiona.nome}
          hint={testi.ragiona.aiuto}
          onClick={() => onThink(!think)}
        >
          <Brain size={16} strokeWidth={1.75} />
          <span className="hidden md:inline">{testi.ragiona.corto}</span>
        </Flag>
        <Flag
          pressed={ascolto}
          disabled={busy}
          label={(ascolto ? testi.ferma : testi.detta).nome}
          hint={(ascolto ? testi.ferma : testi.detta).aiuto}
          onClick={detta}
        >
          <Mic size={16} strokeWidth={1.75} />
        </Flag>
        <div className="ml-auto">
        {busy ? (
          <button
            type="button"
            onClick={onStop}
            aria-label={testi.interrompi}
            className="tono press flex h-9 w-9 shrink-0 items-center justify-center rounded-full"
          >
            <Square size={12} fill="currentColor" strokeWidth={0} />
          </button>
        ) : (
          <button
            type="button"
            onClick={() => {
              fermaDettatura()
              onSubmit()
            }}
            disabled={!canSend}
            aria-label={testi.invia}
            className="tono press flex h-9 w-9 shrink-0 items-center justify-center rounded-full transition disabled:bg-white/15 disabled:text-white/35"
          >
            <ArrowUp size={18} strokeWidth={2.25} />
          </button>
        )}
        </div>
      </div>
    </div>
  )
}
