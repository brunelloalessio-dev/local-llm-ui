import { useState } from 'react'
import * as DropdownMenu from '@radix-ui/react-dropdown-menu'
import { History } from 'lucide-react'
import type { CodingAction } from '../../../../shared/coding'
import { rewindPlan } from '../../../../shared/codingRewind'
import { useLanguage } from '../../language'
import { useCoding } from './codingState'
import { Hint } from '../common/Hint'
import { CodingLogRow } from './CodingLogRow'
import { stepLine } from './stepLine'
import { RewindConfirm } from './RewindConfirm'

/**
 * The record of what a coding chat wrote, deleted or ran: when, from which device, «Undo» for a
 * file that has not changed since, and «Back to here» on a step with file changes after it, which
 * asks first at the bottom of the list. A clock button in the header opens it.
 *
 * @param props.conversationId the coding chat
 * @param props.log its steps, oldest first
 * @returns the button and its list
 */
export function CodingActions({ conversationId, log }: { conversationId: string; log: CodingAction[] }) {
  const words = useLanguage().testi.coding
  const { run } = useCoding()
  const [problem, setProblem] = useState('')
  const [going, setGoing] = useState<CodingAction | null>(null)
  const plan = going && rewindPlan(log, going.id)

  return (
    <DropdownMenu.Root
      onOpenChange={() => {
        setProblem('')
        setGoing(null)
      }}
    >
      <Hint text={words.log.title}>
        <DropdownMenu.Trigger asChild>
          <button
            type="button"
            aria-label={words.log.title}
            className="app-no-drag press grid h-9 w-9 shrink-0 place-items-center rounded-full text-white hover:bg-white/10"
          >
            <History size={17} />
          </button>
        </DropdownMenu.Trigger>
      </Hint>
      <DropdownMenu.Portal>
        <DropdownMenu.Content
          align="end"
          sideOffset={6}
          className="z-30 max-h-[min(420px,var(--radix-dropdown-menu-content-available-height))] w-80 overflow-y-auto rounded-xl border border-white/10 bg-overlay p-2 text-sm shadow-xl"
        >
          <p className="px-1 pb-1 text-micro uppercase tracking-wide text-white/70">{words.log.title}</p>
          {log.length === 0 && <p className="px-1 py-2 text-white/70">{words.log.empty}</p>}
          {[...log].reverse().map((action) => (
            <CodingLogRow
              key={action.id}
              action={action}
              log={log}
              onPick={async (what) => {
                setProblem('')
                if (what === 'back') return setGoing(action)
                setGoing(null)
                setProblem(await run(() => window.lume.annullaCoding(conversationId, action.id)))
              }}
            />
          ))}
          {going && plan && (
            <RewindConfirm
              label={stepLine(words.steps, going)}
              plan={plan}
              onEnd={async (go) => {
                setGoing(null)
                if (go) setProblem(await run(() => window.lume.tornaCoding(conversationId, going.id)))
              }}
            />
          )}
          {problem && <p className="px-1 pt-1 text-xs text-red-300">{problem}</p>}
        </DropdownMenu.Content>
      </DropdownMenu.Portal>
    </DropdownMenu.Root>
  )
}
