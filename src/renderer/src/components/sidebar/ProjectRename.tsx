import type { Notebook } from '../../../../shared/types'
import { useLanguage } from '../../language'
import { useListView } from './listView'
import { useSidebarCommands } from './sidebarState'

/**
 * The text field that replaces a project folder while it is being renamed. Enter or leaving the
 * field saves, Escape goes back.
 *
 * @param props.project the project being renamed
 * @returns the list item with the field
 */
export function ProjectRename({ project }: { project: Notebook }) {
  const labels = useLanguage().testi.barra
  const { onRenameProject } = useSidebarCommands()
  const { renaming, setRenaming } = useListView()

  /** Saves the name written in the field and goes back to the row. @param name what was written */
  function save(name: string) {
    if (name.trim() && name.trim() !== project.nome) onRenameProject(project.id, name.trim())
    setRenaming(null)
  }

  return (
    <li>
      <form
        onSubmit={(event) => {
          event.preventDefault()
          save(renaming?.draft ?? '')
        }}
      >
        <input
          autoFocus
          value={renaming?.draft ?? ''}
          maxLength={40}
          onChange={(event) => setRenaming({ id: project.id, draft: event.target.value })}
          onBlur={() => save(renaming?.draft ?? '')}
          onKeyDown={(event) => event.key === 'Escape' && setRenaming(null)}
          className="w-full rounded-lg border border-white/20 bg-surface px-2.5 py-2 text-sm outline-none"
          aria-label={labels.nuovoNomeProgetto}
        />
      </form>
    </li>
  )
}
