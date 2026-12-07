import { useEffect, useRef, type ReactNode } from 'react'
import * as Tooltip from '@radix-ui/react-tooltip'
import { ArrowUp, Brain, ChevronDown, Globe, Square } from 'lucide-react'
import { MODES, type Mode } from '../../../shared/types'

export function Composer({
  value,
  onChange,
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
  disabled
}: {
  value: string
  onChange: (value: string) => void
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
}) {
  const ref = useRef<HTMLTextAreaElement>(null)

  useEffect(() => {
    const el = ref.current
    if (!el) return
    el.style.height = '0px'
    el.style.height = `${Math.min(el.scrollHeight, 180)}px`
  }, [value])

  const options = models.includes(model) || !model ? models : [model, ...models]
  const canSend = !disabled && Boolean(value.trim()) && Boolean(model)

  return (
    <div className="border-t border-white/10 bg-[#101010] px-2 pb-2 pt-1 md:rounded-[28px] md:border md:bg-[#141414] md:shadow-[0_16px_60px_rgba(0,0,0,0.4)]">
      <label className="sr-only" htmlFor="messaggio">
        Messaggio
      </label>
      <textarea
        id="messaggio"
        ref={ref}
        rows={1}
        value={value}
        disabled={disabled}
        placeholder={disabled ? 'Ollama non è attivo' : 'Chiedi qualcosa'}
        onChange={(event) => onChange(event.target.value)}
        onKeyDown={(event) => {
          if (event.key === 'Enter' && !event.shiftKey) {
            event.preventDefault()
            if (busy || !canSend) return
            onSubmit()
          }
        }}
        className="max-h-44 w-full resize-none bg-transparent px-3 py-2.5 text-base leading-6 text-white outline-none placeholder:text-white/35 disabled:opacity-50 md:text-[15px]"
      />
      <div className="flex items-center gap-1 px-1">
        <PillSelect label="Modalità" value={mode} disabled={busy} onChange={(next) => onMode(next as Mode)}>
          {MODES.map((item) => (
            <option key={item.id} value={item.id} className="bg-[#161616]">
              {item.label}
            </option>
          ))}
        </PillSelect>
        <PillSelect label="Modello" value={model} disabled={busy || options.length === 0} onChange={onModel} wide>
          {options.length === 0 && (
            <option value="" className="bg-[#161616]">
              Nessun modello
            </option>
          )}
          {options.map((name) => (
            <option key={name} value={name} className="bg-[#161616]">
              {name}
            </option>
          ))}
        </PillSelect>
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
        <div className="ml-auto">
        {busy ? (
          <button
            type="button"
            onClick={onStop}
            aria-label="Interrompi"
            className="flex h-9 w-9 shrink-0 items-center justify-center rounded-full bg-white text-black"
          >
            <Square size={12} fill="currentColor" strokeWidth={0} />
          </button>
        ) : (
          <button
            type="button"
            onClick={onSubmit}
            disabled={!canSend}
            aria-label="Invia"
            className="flex h-9 w-9 shrink-0 items-center justify-center rounded-full bg-white text-black transition disabled:bg-white/15 disabled:text-white/35"
          >
            <ArrowUp size={18} strokeWidth={2.25} />
          </button>
        )}
        </div>
      </div>
    </div>
  )
}

function PillSelect({
  label,
  value,
  disabled,
  onChange,
  wide,
  children
}: {
  label: string
  value: string
  disabled: boolean
  onChange: (value: string) => void
  wide?: boolean
  children: ReactNode
}) {
  return (
    <div className={`relative shrink-0 ${wide ? 'min-w-0 flex-1 md:max-w-[200px] md:flex-none' : 'max-w-[5.5rem] md:max-w-[132px]'}`}>
      <select
        aria-label={label}
        value={value}
        disabled={disabled}
        onChange={(event) => onChange(event.target.value)}
        className="w-full appearance-none truncate rounded-full bg-transparent py-1.5 pl-2.5 pr-6 text-xs text-white/75 outline-none hover:bg-white/[0.06] disabled:opacity-50"
      >
        {children}
      </select>
      <ChevronDown size={12} className="pointer-events-none absolute right-2 top-1/2 -translate-y-1/2 text-white/40" />
    </div>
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
            pressed ? 'bg-white text-black' : 'text-white/55 hover:bg-white/[0.06] hover:text-white'
          }`}
        >
          {children}
        </button>
      </Tooltip.Trigger>
      <Tooltip.Portal>
        <Tooltip.Content
          side="top"
          sideOffset={8}
          className="z-30 max-w-[220px] rounded-lg bg-white px-2.5 py-1.5 text-xs text-black shadow-lg"
        >
          {hint}
        </Tooltip.Content>
      </Tooltip.Portal>
    </Tooltip.Root>
  )
}
