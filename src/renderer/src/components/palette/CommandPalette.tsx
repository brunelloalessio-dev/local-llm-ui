import { useEffect, useState } from 'react'
import { createPortal } from 'react-dom'
import { BookMarked, Clock, Keyboard, Languages, Library, ListChecks, Plus, Settings, Sparkles } from 'lucide-react'
import { showFace } from '../face/faceStore'
import { showKept } from '../kept/keptStore'
import { showLists } from '../lists/listsSheetStore'
import { useThings } from './useThings'
import { useDocumentMatches, type FoundPlace } from './useDocumentMatches'
import { ProjectDocumentViewer } from '../viewer/ProjectDocumentViewer'
import { useLanguage } from '../../language'
import { isScreenLocked } from '../common/screenLock'
import { usePrompts } from '../prompts/promptsState'
import { useChatList, useFooter, useRowCommands, useSidebarCommands } from '../sidebar/sidebarState'
import { PaletteDialog } from './PaletteDialog'
import { OPEN_SHORTCUTS_EVENT } from './ShortcutsDialog'
import { paletteItems, type PaletteItem } from './paletteItems'

/** Sent on `window` to open the quick jump without the keyboard shortcut. */
export const OPEN_PALETTE_EVENT = 'fioca-open-palette'

/**
 * The quick jump: ⌘K on the Mac, Ctrl+K elsewhere opens a field to reach a chat or a command.
 * With no props: it reads the chats, the sidebar commands and the footer.
 *
 * It draws on the body: the drawer of the phone is moved with a transform, which would drag it along.
 *
 * @returns the palette while open, nothing otherwise
 */
export function CommandPalette() {
  const { testi } = useLanguage()
  const { conversations } = useChatList()
  const { onSelect } = useRowCommands()
  const { onNew, onAutomations } = useSidebarCommands()
  const { onOpenSettings, onFirstTries } = useFooter()
  const { prompts, onUse, onManage } = usePrompts()
  const [open, setOpen] = useState(false)
  const things = useThings(open)
  const [query, setQuery] = useState('')
  const [shown, setShown] = useState<FoundPlace | null>(null)
  const inside = useDocumentMatches(open ? query : '', setShown)

  // ⌘K on the Mac, Ctrl+K elsewhere; the same key closes it. Over another sheet it stays off.
  useEffect(() => {
    const mac = /Mac|iPhone|iPad/.test(navigator.platform)
    /**
     * Opens or closes the palette on the shortcut.
     *
     * @param event the key pressed
     */
    const onKey = (event: KeyboardEvent) => {
      const command = mac ? event.metaKey : event.ctrlKey
      if (!command || event.altKey || event.shiftKey || event.key.toLowerCase() !== 'k') return
      if (isScreenLocked() || document.querySelector('.sheet-panel')) return
      event.preventDefault()
      setQuery('')
      setOpen((now) => !now)
    }
    // The phone has no keyboard shortcut: the field at the top of the list asks for it this way.
    const onAsk = () => {
      setQuery('')
      setOpen(true)
    }
    window.addEventListener('keydown', onKey)
    window.addEventListener(OPEN_PALETTE_EVENT, onAsk)
    return () => {
      window.removeEventListener('keydown', onKey)
      window.removeEventListener(OPEN_PALETTE_EVENT, onAsk)
    }
  }, [])

  if (shown) return <ProjectDocumentViewer place={shown} onClose={() => setShown(null)} />
  if (!open) return null
  const labels = testi.barra
  const commands: PaletteItem[] = [
    { id: 'new', kind: 'command', label: labels.nuovaChat, icon: Plus, run: onNew },
    ...(onAutomations
      ? [{ id: 'automations', kind: 'command' as const, label: labels.automazioni, icon: Clock, run: onAutomations }]
      : []),
    { id: 'lists', kind: 'command', label: testi.lists.menu, icon: ListChecks, run: () => showLists(true) },
    { id: 'kept', kind: 'command', label: testi.kept.menu, icon: Library, run: () => showKept(true) },
    { id: 'face', kind: 'command', label: testi.face.title, icon: Languages, run: () => showFace(true) },
    { id: 'prompts', kind: 'command', label: testi.prompts.title, icon: BookMarked, run: onManage },
    { id: 'settings', kind: 'command', label: labels.impostazioni, icon: Settings, run: onOpenSettings },
    { id: 'tries', kind: 'command', label: labels.primeProve, icon: Sparkles, run: onFirstTries },
    {
      id: 'shortcuts',
      kind: 'command',
      label: testi.palette.scorciatoie.titolo,
      icon: Keyboard,
      run: () => window.dispatchEvent(new Event(OPEN_SHORTCUTS_EVENT))
    }
  ]
  // Each prompt is a line too, but only once something is typed: a long library would bury the commands.
  const promptCommands = prompts.map<PaletteItem>((prompt) => ({
    id: `prompt-${prompt.id}`,
    kind: 'command',
    label: `${prompt.procedure ? testi.prompts.procedureWord : testi.prompts.paletteWord}: ${prompt.nome}`,
    icon: BookMarked,
    run: () => onUse(prompt)
  }))
  return createPortal(
    <PaletteDialog
      items={(query) => {
        const found = paletteItems(
          conversations,
          query.trim() ? [...commands, ...promptCommands] : commands,
          query,
          onSelect,
          testi.palette.senzaTitolo,
          testi.palette.segnalibri
        )
        const place = found.findIndex((line) => line.kind === 'command')
        const at = place < 0 ? found.length : place
        // In the order of the sections: the arrows walk the list as it is seen.
        return [...found.slice(0, at), ...things(query), ...inside, ...found.slice(at)]
      }}
      typed={{ query, setQuery }}
      onClose={() => setOpen(false)}
    />,
    document.body
  )
}
