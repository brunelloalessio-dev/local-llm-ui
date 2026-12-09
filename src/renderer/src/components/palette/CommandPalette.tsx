import { useEffect, useState } from 'react'
import { createPortal } from 'react-dom'
import { Clock, Plus, Settings, Sparkles } from 'lucide-react'
import { useLanguage } from '../../language'
import { useChatList, useFooter, useRowCommands, useSidebarCommands } from '../sidebar/sidebarState'
import { PaletteDialog } from './PaletteDialog'
import { paletteItems, type PaletteItem } from './paletteItems'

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
  const [open, setOpen] = useState(false)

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
      if (document.querySelector('.sheet-panel')) return
      event.preventDefault()
      setOpen((now) => !now)
    }
    window.addEventListener('keydown', onKey)
    return () => window.removeEventListener('keydown', onKey)
  }, [])

  if (!open) return null
  const labels = testi.barra
  const commands: PaletteItem[] = [
    { id: 'new', kind: 'command', label: labels.nuovaChat, icon: Plus, run: onNew },
    ...(onAutomations
      ? [{ id: 'automations', kind: 'command' as const, label: labels.automazioni, icon: Clock, run: onAutomations }]
      : []),
    { id: 'settings', kind: 'command', label: labels.impostazioni, icon: Settings, run: onOpenSettings },
    { id: 'tries', kind: 'command', label: labels.primeProve, icon: Sparkles, run: onFirstTries }
  ]
  return createPortal(
    <PaletteDialog
      items={(query) => paletteItems(conversations, commands, query, onSelect, testi.palette.senzaTitolo)}
      onClose={() => setOpen(false)}
    />,
    document.body
  )
}
