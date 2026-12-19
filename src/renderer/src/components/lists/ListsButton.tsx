import { ListChecks } from 'lucide-react'
import { useLanguage } from '../../language'
import { HEAD_ENTRY } from '../sidebar/menuStyles'
import { showLists } from './listsSheetStore'

/**
 * The sidebar entry that opens the lists to tick.
 *
 * @returns the button
 */
export function ListsButton() {
  const { testi } = useLanguage()
  return (
    <button type="button" onClick={() => showLists(true)} className={HEAD_ENTRY}>
      <ListChecks size={16} strokeWidth={1.75} />
      <span className="max-w-full max-md:text-center max-md:text-micro max-md:leading-3 md:truncate">
        {testi.lists.menu}
      </span>
    </button>
  )
}
