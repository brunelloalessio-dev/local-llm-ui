import { useEffect, useRef, useState, type ClipboardEvent, type ReactNode } from 'react'
import * as DropdownMenu from '@radix-ui/react-dropdown-menu'
import * as Tooltip from '@radix-ui/react-tooltip'
import { ArrowUp, Brain, Check, ChevronDown, FileText, Globe, Image as ImageIcon, Mic, Plus, Square, X } from 'lucide-react'
import { MAX_DOCUMENTI } from '../../../shared/allegati'
import { troppoLunghi } from '../../../shared/documenti'
import { MODES, type Documento, type Mode } from '../../../shared/types'
import { avviaDettatura } from '../detta'
import { preparaDocumento } from '../documento'
import { preparaFoto } from '../foto'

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
  documenti: Documento[]
  onDocumenti: (documenti: Documento[]) => void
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
  /** Caratteri di documenti che entrano interi nel contesto. */
  spazio: number
}) {
  const ref = useRef<HTMLTextAreaElement>(null)
  const file = useRef<HTMLInputElement>(null)
  const docFile = useRef<HTMLInputElement>(null)
  const fermaDetta = useRef<(() => void) | null>(null)
  const baseDetta = useRef('')
  const [ascolto, setAscolto] = useState(false)
  const [allegatoErrore, setAllegatoErrore] = useState('')

  function fermaDettatura() {
    fermaDetta.current?.()
    fermaDetta.current = null
    setAscolto(false)
  }

  function detta() {
    if (ascolto) {
      fermaDettatura()
      return
    }
    baseDetta.current = value.trim()
    setAllegatoErrore('')
    setAscolto(true)
    fermaDetta.current = avviaDettatura(
      (dettato) => {
        const pezzo = dettato.replace(/\s+/g, ' ').trim()
        onChange([baseDetta.current, pezzo].filter(Boolean).join(' '))
      },
      (errore) => {
        fermaDetta.current = null
        setAscolto(false)
        if (errore) setAllegatoErrore(errore)
      }
    )
  }

  useEffect(() => {
    if (!busy) return
    fermaDettatura()
  }, [busy])

  useEffect(() => () => fermaDetta.current?.(), [])

  async function aggiungiDocumenti(files: File[]) {
    const prossimo = [...documenti]
    let errore = ''
    for (const file of files) {
      if (prossimo.length >= MAX_DOCUMENTI) {
        errore = 'Puoi allegare due documenti.'
        break
      }
      try {
        prossimo.push(await preparaDocumento(file))
      } catch (error) {
        errore = error instanceof Error ? error.message : 'Questo documento non si legge.'
      }
    }
    setAllegatoErrore(errore)
    if (prossimo.length !== documenti.length) onDocumenti(prossimo)
  }

  function incolla(event: ClipboardEvent<HTMLTextAreaElement>) {
    const voci = [...(event.clipboardData?.items || [])]
    const foto = voci.find((item) => item.kind === 'file' && item.type.startsWith('image/'))?.getAsFile()
    if (!foto) return
    event.preventDefault()
    void preparaFoto(foto)
      .then((data) => {
        setAllegatoErrore('')
        onImage(data)
      })
      .catch((error: unknown) => {
        setAllegatoErrore(error instanceof Error ? error.message : 'Questa foto non si legge.')
      })
  }

  useEffect(() => {
    const el = ref.current
    if (!el) return
    el.style.height = '0px'
    el.style.height = `${Math.min(el.scrollHeight, 180)}px`
  }, [value])

  const options = models.includes(model) || !model ? models : [model, ...models]
  const canSend = !disabled && Boolean(value.trim() || image || documenti.length) && Boolean(model)

  return (
    <div className="border-t border-white/10 bg-[#101010] px-2 pb-2 pt-1 md:rounded-[28px] md:border md:bg-[#141414] md:shadow-[0_16px_60px_rgba(0,0,0,0.4)]">
      {image && (
        <div className="flex items-center gap-2 px-3 pt-2">
          <img src={image} alt="Foto allegata" className="h-14 w-14 rounded-xl object-cover" />
          <button
            type="button"
            onClick={() => onImage(null)}
            aria-label="Togli la foto"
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
            {(doc.tagliato || troppoLunghi(documenti, spazio)) && (
              <span className="shrink-0 text-xs text-white/45">{doc.tagliato ? 'accorciato' : 'lo leggo a parti'}</span>
            )}
          </span>
          <button
            type="button"
            onClick={() => onDocumenti(documenti.filter((_, i) => i !== index))}
            aria-label={`Togli ${doc.nome}`}
            className="grid h-8 w-8 place-items-center rounded-full text-white/60 hover:bg-white/10 hover:text-white"
          >
            <X size={16} />
          </button>
        </div>
      ))}
      {allegatoErrore && <p className="px-3 pt-2 text-xs text-red-300">{allegatoErrore}</p>}
      <label className="sr-only" htmlFor="messaggio">
        Messaggio
      </label>
      <textarea
        id="messaggio"
        ref={ref}
        rows={1}
        value={value}
        disabled={disabled}
        placeholder={disabled ? 'Il modello non risponde' : 'Chiedi qualcosa'}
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
            event.target.value = ''
            if (!scelto) return
            void preparaFoto(scelto)
              .then((data) => {
                setAllegatoErrore('')
                onImage(data)
              })
              .catch((error: unknown) => {
                setAllegatoErrore(error instanceof Error ? error.message : 'Questa foto non si legge.')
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
              aria-label="Allega"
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
                Foto
              </DropdownMenu.Item>
              <DropdownMenu.Item
                onSelect={() => docFile.current?.click()}
                className="flex cursor-pointer items-center gap-2 rounded-xl px-3 py-2 outline-none data-[highlighted]:bg-white/10"
              >
                <FileText size={15} />
                Documento
              </DropdownMenu.Item>
            </DropdownMenu.Content>
          </DropdownMenu.Portal>
        </DropdownMenu.Root>
        <div className="flex h-9 min-w-0 items-center rounded-full bg-white/[0.05]">
          <MenuScelta
            label="Modalità"
            value={mode}
            display={MODI_CORTE[mode]}
            disabled={busy}
            items={MODES.map((item) => ({ id: item.id, label: item.label, hint: MODI_HINT[item.id] }))}
            onChange={(next) => onMode(next as Mode)}
          />
          <span className="h-4 w-px shrink-0 bg-white/10" aria-hidden="true" />
          <MenuScelta
            label="Modello"
            value={model}
            display={options.length === 0 ? 'Nessuno' : etichettaModello(model, options)}
            disabled={busy || options.length === 0}
            compatto
            items={
              options.length === 0
                ? [{ id: '', label: 'Nessun modello' }]
                : options.map((name) => ({ id: name, label: etichettaModello(name, options), hint: name }))
            }
            onChange={onModel}
          />
        </div>
        <Flag
          pressed={webSearch}
          disabled={busy}
          label="Ricerca web"
          hint="Cerca su DuckDuckGo e legge le pagine utili"
          onClick={() => onWebSearch(!webSearch)}
        >
          <Globe size={16} strokeWidth={1.75} />
          <span className="hidden md:inline">Web</span>
        </Flag>
        <Flag
          pressed={think}
          disabled={busy}
          label="Ragionamento"
          hint="Il modello ragiona prima di rispondere. È più lento"
          onClick={() => onThink(!think)}
        >
          <Brain size={16} strokeWidth={1.75} />
          <span className="hidden md:inline">Ragiona</span>
        </Flag>
        <Flag
          pressed={ascolto}
          disabled={busy}
          label={ascolto ? 'Ferma dettatura' : 'Detta'}
          hint={ascolto ? 'Tocca per fermare' : 'Scrive quello che dici, in italiano'}
          onClick={detta}
        >
          <Mic size={16} strokeWidth={1.75} />
        </Flag>
        <div className="ml-auto">
        {busy ? (
          <button
            type="button"
            onClick={onStop}
            aria-label="Interrompi"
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
            aria-label="Invia"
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

const MODI_CORTE: Record<Mode, string> = {
  chat: 'Chat',
  digest: 'Digest',
  recap: 'Recap',
  analisi: 'Analisi'
}

const MODI_HINT: Record<Mode, string> = {
  chat: 'Domande e risposte',
  digest: 'Rassegna di notizie',
  recap: 'Riassunto di un periodo',
  analisi: 'Confronto tra fonti'
}

function nomeCorto(name: string): string {
  const base = name.split(':')[0] || name
  const match = base.match(/^([A-Za-z]+)(\d+(?:\.\d+)?)?/)
  if (!match) return base
  const parola = match[1].charAt(0).toUpperCase() + match[1].slice(1).toLowerCase()
  return match[2] ? `${parola} ${match[2]}` : parola
}

function etichettaModello(name: string, tutti: string[]): string {
  const corto = nomeCorto(name)
  const uguali = tutti.filter((item) => nomeCorto(item) === corto)
  if (uguali.length < 2) return corto
  const tag = name.split(':')[1]?.split('-')[0]
  return tag ? `${corto} ${tag}` : name
}

function MenuScelta({
  label,
  value,
  display,
  disabled,
  compatto,
  items,
  onChange
}: {
  label: string
  value: string
  display: string
  disabled: boolean
  compatto?: boolean
  items: { id: string; label: string; hint?: string }[]
  onChange: (id: string) => void
}) {
  return (
    <DropdownMenu.Root>
      <DropdownMenu.Trigger asChild>
        <button
          type="button"
          disabled={disabled}
          aria-label={label}
          className={`flex h-9 min-w-0 items-center gap-1 rounded-full px-2.5 text-xs text-[#f4efe6]/80 hover:bg-white/[0.06] disabled:opacity-40 ${compatto ? 'max-w-[7.5rem]' : ''}`}
        >
          <span className="truncate">{display}</span>
          <ChevronDown size={12} className="shrink-0 text-white/40" />
        </button>
      </DropdownMenu.Trigger>
      <DropdownMenu.Portal>
        <DropdownMenu.Content
          side="top"
          align="start"
          sideOffset={8}
          className="z-50 max-h-72 min-w-[220px] overflow-y-auto rounded-2xl border border-white/10 bg-[#1c1c1c] p-1 text-sm text-white shadow-xl"
        >
          <div className="px-3 pb-1 pt-2 text-[11px] uppercase tracking-wide text-white/40">{label}</div>
          {items.map((item) => (
            <DropdownMenu.Item
              key={item.id || item.label}
              disabled={!item.id}
              onSelect={() => item.id && onChange(item.id)}
              className="flex cursor-pointer items-center gap-3 rounded-xl px-3 py-2 outline-none data-[disabled]:cursor-default data-[highlighted]:bg-white/10"
            >
              <span className="min-w-0 flex-1">
                <span className="block truncate">{item.label}</span>
                {item.hint && item.hint !== item.label && <span className="block truncate text-xs text-white/40">{item.hint}</span>}
              </span>
              {item.id === value && <Check size={14} className="shrink-0 text-[#f4efe6]" />}
            </DropdownMenu.Item>
          ))}
        </DropdownMenu.Content>
      </DropdownMenu.Portal>
    </DropdownMenu.Root>
  )
}

function Flag({
  pressed,
  disabled,
  label,
  hint,
  onClick,
  children
}: {
  pressed: boolean
  disabled: boolean
  label: string
  hint: string
  onClick: () => void
  children: ReactNode
}) {
  return (
    <Tooltip.Root>
      <Tooltip.Trigger asChild>
        <button
          type="button"
          aria-pressed={pressed}
          aria-label={label}
          disabled={disabled}
          onClick={onClick}
          className={`flex h-9 w-9 shrink-0 items-center justify-center gap-1.5 rounded-full text-xs disabled:opacity-50 md:h-auto md:w-auto md:px-2.5 md:py-1.5 ${
            pressed ? 'tono' : 'text-white/60 hover:bg-white/[0.06] hover:text-white'
          }`}
        >
          {children}
        </button>
      </Tooltip.Trigger>
      <Tooltip.Portal>
        <Tooltip.Content
          side="top"
          sideOffset={8}
          className="tono z-30 max-w-[220px] rounded-lg px-2.5 py-1.5 text-xs shadow-lg"
        >
          {hint}
        </Tooltip.Content>
      </Tooltip.Portal>
    </Tooltip.Root>
  )
}
