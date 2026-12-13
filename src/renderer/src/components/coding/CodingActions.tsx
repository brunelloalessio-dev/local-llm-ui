import { useState } from 'react'
import * as DropdownMenu from '@radix-ui/react-dropdown-menu'
import { History, Undo2 } from 'lucide-react'
import type { CodingAction } from '../../../../shared/coding'
import { useLanguage } from '../../language'
import { useCoding } from './codingState'
import { Hint } from '../common/Hint'

/**
 * The record of what a coding chat wrote, deleted or ran: when, from which device, and «Undo» for a
 * file that has not changed since. A clock button in the header opens it.
 *
 * @param props.conversationId the coding chat
 * @param props.log its steps, oldest first
 * @returns the button and its list
 */
export function CodingActions({ conversationId, log }: { conversationId: string; log: CodingAction[] }) {
  const words = useLanguage().testi.coding
  const { run } = useCoding()
  const [problem, setProblem] = useState('')
  const steps = words.steps

  /** The line of one step. @param action the step */
  const line = (action: CodingAction) =>
    action.kind === 'command'
      ? action.ok
        ? steps.command(action.target)
        : steps.failed(action.target)
      : action.kind === 'delete'
        ? steps.delete(action.target)
        : action.kind === 'edit'
          ? steps.edit(action.target)
          : steps.write(action.target)

  return (
    <DropdownMenu.Root onOpenChange={() => setProblem('')}>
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
            <div key={action.id} className="flex items-start gap-2 rounded-lg px-1 py-1.5">
              <div className="min-w-0 flex-1">
                <p
                  className={`break-words font-mono text-xs ${action.undone ? 'text-white/70 line-through' : 'text-white'}`}
                >
                  {line(action)}
                </p>
                <p className="text-micro text-white/70">
                  {new Date(action.at).toLocaleTimeString([], { hour: '2-digit', minute: '2-digit' })} ·{' '}
                  {words.log.by(action.by)}
                  {action.undone ? ` · ${words.log.undone}` : ''}
                </p>
              </div>
              {action.backup && !action.undone && (
                <button
                  type="button"
                  onClick={async () =>
                    setProblem(await run(() => window.lume.annullaCoding(conversationId, action.id)))
                  }
                  className="btn btn-ghost shrink-0"
                >
                  <Undo2 size={13} aria-hidden="true" />
                  {words.log.undo}
                </button>
              )}
            </div>
          ))}
          {problem && <p className="px-1 pt-1 text-xs text-red-300">{problem}</p>}
        </DropdownMenu.Content>
      </DropdownMenu.Portal>
    </DropdownMenu.Root>
  )
}
