import { documentsGo } from './documentsGo'
import * as DropdownMenu from '@radix-ui/react-dropdown-menu'
import { FolderKanban, MoreHorizontal, Paperclip, Pencil, TextCursorInput, Trash2 } from 'lucide-react'
import type { Notebook } from '../../../../shared/types'
import { useLanguage } from '../../language'
import { useListView } from './listView'
import { DOTS_BUTTON, MENU, MENU_ITEM } from './menuStyles'
import { useChatList, useSidebarCommands } from './sidebarState'
import { Hint } from '../common/Hint'
import { showDossier } from '../dossier/dossierStore'
import { showProjectDocuments, useDocumentLists } from './projectDocsStore'

/**
 * The three dots of a project folder: instructions, rename, and delete with its chats (after a confirmation).
 *
 * @param props.project the project
 * @returns the menu button
 */
export function ProjectMenu({ project }: { project: Notebook }) {
  const { testi } = useLanguage()
  const labels = testi.barra
  const { onProject, onDeleteProject, onClose } = useSidebarCommands()
  const documents = useDocumentLists()[project.id]?.length ?? 0
  const { setRenaming } = useListView()
  // Every chat that goes: pinned ones too, and not only the ones a search leaves visible. Coding chats stay.
  const chatCount = useChatList().conversations.filter((chat) => chat.quadernoId === project.id && !chat.repoId).length

  /** Says how many chats go and that they stay seven days in the bin, then deletes on a yes. */
  function removeWithChats() {
    const question =
      labels.confermaEliminaConChat(project.nome, chatCount) +
      documentsGo(project.id, documents, testi.projectDocuments)
    if (window.confirm(question)) onDeleteProject(project.id, true)
  }

  return (
    <DropdownMenu.Root>
      <Hint text={labels.azioniProgetto(project.nome)}>
        <DropdownMenu.Trigger asChild>
          <button type="button" aria-label={labels.azioniProgetto(project.nome)} className={DOTS_BUTTON}>
            <MoreHorizontal size={16} />
          </button>
        </DropdownMenu.Trigger>
      </Hint>
      <DropdownMenu.Portal>
        <DropdownMenu.Content align="end" sideOffset={4} className={MENU}>
          <DropdownMenu.Item className={MENU_ITEM} onSelect={() => onProject(project.id)}>
            <Pencil size={14} />
            {labels.istruzioni}
          </DropdownMenu.Item>
          <DropdownMenu.Item
            className={MENU_ITEM}
            onSelect={() => {
              onClose()
              showDossier(project.id)
            }}
          >
            <FolderKanban size={14} />
            {testi.dossier.menu}
          </DropdownMenu.Item>
          <DropdownMenu.Item
            className={MENU_ITEM}
            onSelect={() => {
              onClose()
              showProjectDocuments(project.id)
            }}
          >
            <Paperclip size={14} />
            {testi.projectDocuments.menu}
          </DropdownMenu.Item>
          <DropdownMenu.Item
            className={MENU_ITEM}
            onSelect={() => setRenaming({ id: project.id, draft: project.nome })}
          >
            <TextCursorInput size={14} />
            {labels.rinomina}
          </DropdownMenu.Item>
          <DropdownMenu.Separator className="my-1 h-px bg-white/10" />
          <DropdownMenu.Item className={`${MENU_ITEM} text-red-300`} onSelect={removeWithChats}>
            <Trash2 size={14} />
            {labels.eliminaConChat}
          </DropdownMenu.Item>
        </DropdownMenu.Content>
      </DropdownMenu.Portal>
    </DropdownMenu.Root>
  )
}
