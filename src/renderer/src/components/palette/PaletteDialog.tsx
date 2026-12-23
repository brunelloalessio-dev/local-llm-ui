import { useEffect, useRef, useState } from 'react'
import { Search } from 'lucide-react'
import { useLanguage } from '../../language'
import { Modal } from '../common/Modal'
import type { PaletteItem } from './paletteItems'

/**
 * The open palette: a field and one list of chats and commands, to move with the arrows.
 *
 * ! The class palette-panel tells the chat a dialog is open, so its find shortcut stays off.
 *
 * @param props.items builds the lines for what was typed
 * @param props.onClose closes the palette, after a line was chosen or not
 * @param props.typed the words in the field, kept by the caller to search inside the documents
 * @returns the shade and the dialog
 */
export function PaletteDialog({
  items,
  onClose,
  typed
}: {
  items: (query: string) => PaletteItem[]
  onClose: () => void
  typed: { query: string; setQuery: (query: string) => void }
}) {
  const labels = useLanguage().testi.palette
  const { query, setQuery } = typed
  const [current, setCurrent] = useState(0)
  const list = useRef<HTMLDivElement>(null)
  const lines = items(query)
  const at = Math.min(current, Math.max(lines.length - 1, 0))

  // Keep the chosen line in view while moving with the arrows.
  useEffect(() => {
    list.current?.querySelector('[aria-selected="true"]')?.scrollIntoView({ block: 'nearest' })
  }, [at, query])

  /**
   * Arrows move, Enter runs the chosen line.
   *
   * @param event the key pressed in the field
   */
  function onKey(event: React.KeyboardEvent) {
    if (event.nativeEvent.isComposing) return
    if (event.key === 'ArrowDown' || event.key === 'ArrowUp') {
      event.preventDefault()
      if (!lines.length) return
      const step = event.key === 'ArrowDown' ? 1 : -1
      setCurrent((at + step + lines.length) % lines.length)
    } else if (event.key === 'Enter') {
      event.preventDefault()
      const line = lines[at]
      if (!line) return
      onClose()
      line.run()
    }
  }

  const chats = lines.filter((line) => line.kind === 'chat')
  const things = lines.filter((line) => line.kind === 'thing')
  const inside = lines.filter((line) => line.kind === 'inside')
  const commands = lines.filter((line) => line.kind === 'command')
  /** One heading and its lines. */
  const section = (title: string, group: PaletteItem[]) =>
    group.length > 0 && (
      <div role="group" aria-label={title} className="mb-1">
        <p className="px-3 pb-1 pt-2 text-xs font-medium uppercase tracking-wide text-white/70">{title}</p>
        {group.map((line) => {
          const selected = lines[at]?.id === line.id
          const Icon = line.icon
          return (
            <button
              key={line.id}
              id={`palette-${line.id}`}
              type="button"
              tabIndex={-1}
              role="option"
              aria-selected={selected}
              onMouseMove={() => setCurrent(lines.indexOf(line))}
              onClick={() => {
                onClose()
                line.run()
              }}
              className={`flex w-full items-center gap-2 rounded-lg px-3 py-2 text-left text-sm ${selected ? 'bg-white/10 text-white' : 'text-white'}`}
            >
              {Icon && <Icon size={15} strokeWidth={1.75} className="shrink-0 text-white" />}
              <span className="truncate">{line.label}</span>
              {line.hint && <span className="min-w-0 flex-1 truncate text-xs text-white/70">{line.hint}</span>}
            </button>
          )
        })}
      </div>
    )

  return (
    <div className="sheet-shade fixed inset-0 z-50 flex items-start justify-center bg-black/60 p-3 pt-[12vh] sm:p-6 sm:pt-[14vh]">
      <Modal label={labels.titolo} onClose={onClose}>
        <div className="palette-panel app-no-drag flex max-h-[min(520px,76dvh)] w-full max-w-xl flex-col overflow-hidden rounded-2xl border border-white/10 bg-raised shadow-2xl">
          <label className="flex items-center gap-3 border-b border-white/[0.07] px-4 py-3">
            <Search size={16} className="shrink-0 text-white" />
            <input
              autoFocus
              value={query}
              onChange={(event) => {
                setQuery(event.target.value)
                setCurrent(0)
              }}
              onKeyDown={onKey}
              placeholder={labels.cerca}
              aria-label={labels.cerca}
              role="combobox"
              aria-expanded="true"
              aria-controls="palette-list"
              aria-autocomplete="list"
              aria-activedescendant={lines[at] ? `palette-${lines[at].id}` : undefined}
              className="w-full bg-transparent text-base text-white outline-none placeholder:text-white/50"
            />
          </label>
          <div
            ref={list}
            id="palette-list"
            role="listbox"
            aria-label={labels.titolo}
            className="min-h-0 flex-1 overflow-y-auto p-1.5"
          >
            {section(labels.chat, chats)}
            {section(labels.cose, things)}
            {section(labels.dentro, inside)}
            {section(labels.comandi, commands)}
            {lines.length === 0 && (
              <p className="px-3 py-6 text-center text-sm text-white/70">{labels.nessunRisultato}</p>
            )}
          </div>
          <p className="hidden border-t border-white/[0.07] px-4 py-2 text-xs text-white/70 md:block">{labels.tasti}</p>
        </div>
      </Modal>
    </div>
  )
}
