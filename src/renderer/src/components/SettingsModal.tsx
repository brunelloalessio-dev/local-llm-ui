import { useState, type ReactNode } from 'react'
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

  function set<K extends keyof Settings>(key: K, value: Settings[K]) {
    setForm((current) => ({ ...current, [key]: value }))
  }

  return (
    <div className="fixed inset-0 z-40 flex items-end justify-center bg-black/70 p-3 sm:items-center sm:p-6" onMouseDown={onClose}>
      <form
        className="app-no-drag max-h-[min(640px,92dvh)] w-full max-w-lg overflow-y-auto rounded-t-3xl border border-white/10 bg-[#141414] p-5 shadow-2xl sm:rounded-2xl"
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
            maxResults: Number(form.maxResults)
          })
        }}
      >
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
          <p className="text-xs leading-5 text-white/40">
            num_ctx e think vengono inviati all&apos;API nativa /api/chat. Su 24 GB di memoria, 16384 è un buon punto di
            partenza; se Ollama non carica il modello, scendi a 8192. Il ragionamento allunga i tempi.
          </p>
        </div>
        <div className="mt-5 flex justify-end gap-2">
          <button type="button" onClick={onClose} className="rounded-full px-4 py-2 text-sm text-white/70 hover:bg-white/10">
            Annulla
          </button>
          <button type="submit" className="rounded-full bg-white px-4 py-2 text-sm font-medium text-black">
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
