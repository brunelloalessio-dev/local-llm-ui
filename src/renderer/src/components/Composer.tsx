import { useEffect, useRef } from 'react'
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

  return (
    <div className="rounded-[28px] border border-white/10 bg-[#141414] px-3 py-2 shadow-[0_20px_80px_rgba(0,0,0,0.45)]">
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
            if (busy) return
            onSubmit()
          }
        }}
        className="max-h-44 w-full resize-none bg-transparent px-2 py-2 text-[15px] leading-6 text-white outline-none placeholder:text-white/35 disabled:opacity-50"
      />
      <div className="flex items-center gap-2 px-1 pb-1">
        <select
          aria-label="Modalità"
          value={mode}
          disabled={busy}
          onChange={(event) => onMode(event.target.value as Mode)}
          className="max-w-[150px] rounded-full border border-white/10 bg-transparent px-2 py-1 text-xs text-white/80 outline-none"
        >
          {MODES.map((item) => (
            <option key={item.id} value={item.id} className="bg-[#161616]">
              {item.label}
            </option>
          ))}
        </select>
        <select
          aria-label="Modello"
          value={model}
          disabled={busy || options.length === 0}
          onChange={(event) => onModel(event.target.value)}
          className="max-w-[220px] truncate rounded-full border border-white/10 bg-transparent px-2 py-1 text-xs text-white/80 outline-none"
        >
          {options.length === 0 && <option value="">Nessun modello</option>}
          {options.map((name) => (
            <option key={name} value={name} className="bg-[#161616]">
              {name}
            </option>
          ))}
        </select>
        <button
          type="button"
          aria-pressed={webSearch}
          disabled={busy}
          onClick={() => onWebSearch(!webSearch)}
          className={`rounded-full border px-3 py-1 text-xs ${
            webSearch ? 'border-white/40 bg-white/15 text-white' : 'border-white/10 text-white/60 hover:text-white'
          }`}
        >
          Ricerca web
        </button>
        <div className="flex-1" />
        {busy ? (
          <button
            type="button"
            onClick={onStop}
            aria-label="Interrompi"
            className="flex h-9 w-9 items-center justify-center rounded-full bg-white text-black"
          >
            <span className="h-3 w-3 rounded-[3px] bg-black" />
          </button>
        ) : (
          <button
            type="button"
            onClick={onSubmit}
            disabled={disabled || !value.trim() || !model}
            aria-label="Invia"
            className="flex h-9 w-9 items-center justify-center rounded-full bg-white text-black disabled:bg-white/20 disabled:text-white/40"
          >
            <svg width="16" height="16" viewBox="0 0 16 16" aria-hidden="true">
              <path d="M8 13V3M8 3L4 7M8 3l4 4" fill="none" stroke="currentColor" strokeWidth="1.6" strokeLinecap="round" />
            </svg>
          </button>
        )}
      </div>
    </div>
  )
}
