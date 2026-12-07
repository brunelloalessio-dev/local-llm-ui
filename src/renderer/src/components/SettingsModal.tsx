import { useEffect, useRef, useState, type ReactNode } from 'react'
import type { Settings } from '../../../shared/types'

export function SettingsModal({
  initial,
  onClose,
  onSave
}: {
  initial: Settings
  onClose: () => void
  onSave: (settings: Settings) => void
}) {
  const [form, setForm] = useState(initial)
  const [tirata, setTirata] = useState(0)
  const [trascinando, setTrascinando] = useState(false)
  const panel = useRef<HTMLFormElement>(null)
  const closeRef = useRef(onClose)
  closeRef.current = onClose

  useEffect(() => {
    const handle = panel.current?.querySelector('.sheet-handle')
    if (!handle) return
    let startY = 0
    let active = false
    let last = 0
    const down = (event: Event) => {
      const touch = (event as TouchEvent).touches[0]
      if (!touch) return
      startY = touch.clientY
      active = true
      last = 0
    }
    const move = (event: Event) => {
      if (!active) return
      const touch = (event as TouchEvent).touches[0]
      if (!touch) return
      const dy = Math.max(0, touch.clientY - startY)
      if (dy > 4) event.preventDefault()
      last = dy
      setTirata(dy)
      setTrascinando(true)
    }
    const up = () => {
      if (!active) return
      active = false
      setTrascinando(false)
      if (last > 90) closeRef.current()
      else setTirata(0)
    }
    handle.addEventListener('touchstart', down, { passive: true })
    handle.addEventListener('touchmove', move, { passive: false })
    handle.addEventListener('touchend', up)
    handle.addEventListener('touchcancel', up)
    return () => {
      handle.removeEventListener('touchstart', down)
      handle.removeEventListener('touchmove', move)
      handle.removeEventListener('touchend', up)
      handle.removeEventListener('touchcancel', up)
    }
  }, [])

  function set<K extends keyof Settings>(key: K, value: Settings[K]) {
    setForm((current) => ({ ...current, [key]: value }))
  }

  return (
    <div className="sheet-shade fixed inset-0 z-40 flex items-end justify-center bg-black/70 p-3 sm:items-center sm:p-6" onMouseDown={onClose}>
      <form
        ref={panel}
        className={`sheet-panel app-no-drag max-h-[min(640px,92dvh)] w-full max-w-lg overflow-y-auto rounded-t-3xl border border-white/10 bg-[#141414] p-5 shadow-2xl sm:rounded-2xl ${trascinando ? 'is-dragging' : ''}`}
        style={tirata > 0 ? { transform: `translateY(${tirata}px)` } : undefined}
        onMouseDown={(event) => event.stopPropagation()}
        onSubmit={(event) => {
          event.preventDefault()
          onSave({
            ...form,
            ollamaUrl: form.ollamaUrl.trim(),
            defaultModel: form.defaultModel.trim(),
            pythonPath: form.pythonPath.trim(),
            numCtx: Number(form.numCtx),
            temperature: Number(form.temperature),
            maxResults: Number(form.maxResults),
            retentionDays: Number(form.retentionDays),
            nota: form.nota.trim()
          })
        }}
      >
        <div className="sheet-handle mx-auto mb-3 h-6 w-full sm:hidden" aria-hidden="true">
          <span className="mx-auto mt-1 block h-1 w-10 rounded-full bg-white/25" />
        </div>
        <div className="mb-4 flex items-center justify-between">
          <h2 className="text-lg font-semibold">Impostazioni</h2>
          <button type="button" onClick={onClose} className="rounded-lg px-2 py-1 text-sm text-white/60 hover:bg-white/10" aria-label="Chiudi">
            Chiudi
          </button>
        </div>
        <div className="space-y-3 text-sm">
          <Field label="URL di Ollama">
            <input
              value={form.ollamaUrl}
              onChange={(event) => set('ollamaUrl', event.target.value)}
              className="field"
              spellCheck={false}
            />
          </Field>
          <Field label="Modello predefinito">
            <input
              value={form.defaultModel}
              onChange={(event) => set('defaultModel', event.target.value)}
              className="field"
              spellCheck={false}
            />
          </Field>
          <div className="grid grid-cols-1 gap-3 sm:grid-cols-3">
            <Field label="num_ctx">
              <input
                type="number"
                min={1024}
                max={131072}
                value={form.numCtx}
                onChange={(event) => set('numCtx', Number(event.target.value))}
                className="field"
              />
            </Field>
            <Field label="Temperatura">
              <input
                type="number"
                min={0}
                max={2}
                step={0.1}
                value={form.temperature}
                onChange={(event) => set('temperature', Number(event.target.value))}
                className="field"
              />
            </Field>
            <Field label="Max risultati">
              <input
                type="number"
                min={1}
                max={8}
                value={form.maxResults}
                onChange={(event) => set('maxResults', Number(event.target.value))}
                className="field"
              />
            </Field>
          </div>
          <Field label="Giorni di storico">
            <input
              type="number"
              min={0}
              max={365}
              value={form.retentionDays}
              onChange={(event) => set('retentionDays', Number(event.target.value))}
              className="field"
            />
          </Field>
          <Field label="Nota personale">
            <textarea
              value={form.nota}
              onChange={(event) => set('nota', event.target.value)}
              rows={12}
              maxLength={20000}
              placeholder="Per esempio: vivo a Roma, mi interessano energia e cucina. Puoi scrivere anche un profilo lungo."
              className="field min-h-48 resize-y"
            />
            <span className="mt-1 block text-right text-[11px] text-white/35">{form.nota.length} / 20000</span>
          </Field>
          <Field label="Python del kit (ddgs)">
            <div className="flex gap-2">
              <input
                value={form.pythonPath}
                onChange={(event) => set('pythonPath', event.target.value)}
                className="field"
                spellCheck={false}
              />
              <button
                type="button"
                className="shrink-0 rounded-lg border border-white/15 px-3 hover:bg-white/10"
                onClick={() => {
                  void window.lume.pickPython().then((path) => {
                    if (path) set('pythonPath', path)
                  })
                }}
              >
                Sfoglia
              </button>
            </div>
          </Field>
          <label className="flex items-center gap-2 pt-1 text-white/80">
            <input type="checkbox" checked={form.think} onChange={(event) => set('think', event.target.checked)} />
            Ragionamento del modello (lo stesso flag «Ragiona» sotto il messaggio)
          </label>
          <p className="text-xs leading-6 text-white/55">
            num_ctx e think vengono inviati all&apos;API nativa /api/chat. Su 24 GB di memoria, 16384 è un buon punto di
            partenza; se Ollama non carica il modello, scendi a 8192. Il ragionamento allunga i tempi. All&apos;avvio si
            tengono le chat degli ultimi giorni indicati sopra (0 le tiene tutte) e si tolgono quelle vuote, tranne
            quella aperta. La nota personale, fino a 20.000 caratteri, viene aggiunta a ogni richiesta.
          </p>
        </div>
        <div className="mt-5 flex justify-end gap-2">
          <button type="button" onClick={onClose} className="rounded-full px-4 py-2 text-sm text-white/70 hover:bg-white/10">
            Annulla
          </button>
          <button type="submit" className="tono rounded-full px-4 py-2 text-sm font-medium">
            Salva
          </button>
        </div>
      </form>
    </div>
  )
}

function Field({ label, children }: { label: string; children: ReactNode }) {
  return (
    <label className="block">
      <span className="mb-1 block text-xs text-white/50">{label}</span>
      {children}
    </label>
  )
}
