import { ListChecks, X } from 'lucide-react'
import { FIRST_TRIES } from '../../../../shared/firstTries'
import { useLanguage } from '../../language'
import { setTriesShown, useTriesShown } from '../onboarding/triesShown'
import { useFooter } from './sidebarState'
import { Hint } from '../common/Hint'

/**
 * «First tries» at the bottom of the sidebar, while something is left to try and until it is taken off
 * with the cross. The settings can put it back. With no props.
 *
 * @returns the row, or nothing
 */
export function TriesRow() {
  const { triesDone, onFirstTries } = useFooter()
  const labels = useLanguage().testi.barra
  const shown = useTriesShown()
  if (!shown || triesDone >= FIRST_TRIES.length) return null
  return (
    <div className="flex items-center rounded-lg text-white hover:bg-white/10">
      <button
        type="button"
        onClick={onFirstTries}
        className="flex min-w-0 flex-1 items-center gap-2 px-2 py-1.5 text-left text-sm"
      >
        <ListChecks size={15} strokeWidth={1.75} />
        {labels.primeProve}
        <span className="ml-auto text-xs text-white/70">
          {triesDone}/{FIRST_TRIES.length}
        </span>
      </button>
      <Hint text={labels.nascondiProve}>
        <button
          type="button"
          onClick={() => setTriesShown(false)}
          aria-label={labels.nascondiProve}

          className="rounded-lg p-2 text-white"
        >
          <X size={14} />
        </button>
      </Hint>
    </div>
  )
}
