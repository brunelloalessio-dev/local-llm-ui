import { useEffect, useRef } from 'react'
import type { RewindPlan } from '../../../../shared/codingRewind'
import { useLanguage } from '../../language'
import { HoldButton } from './HoldButton'

/**
 * The confirmation of «Back to here», at the bottom of the action log: which files go back as they were
 * and which commands stay done. On the phone the yes is held for a second, like every other write.
 *
 * @param props.label the line of the step gone back to
 * @param props.plan what going back would do
 * @param props.onEnd called with true for the yes, false for «Leave it»
 * @returns the box
 */
export function RewindConfirm({
  label,
  plan,
  onEnd
}: {
  label: string
  plan: RewindPlan
  onEnd: (go: boolean) => void
}) {
  const words = useLanguage().testi.coding.log
  const box = useRef<HTMLDivElement>(null)
  const inWindow = Boolean(window.lume.repoFolder)
  // The log scrolls: the box would open out of sight under a long list.
  // ! scrollIntoView returns a promise in this Chromium. An effect that returns it is later
  // called as its cleanup, throws, and takes the whole window down (the black window of «Back to here»).
  useEffect(() => {
    void box.current?.scrollIntoView({ block: 'nearest' })
  }, [label])

  return (
    <div ref={box} className="mt-2 rounded-xl border border-white/10 bg-raised p-3 text-xs leading-5 text-white">
      <p className="break-words">{words.backTo(label)}</p>
      <p className="mt-1 break-words font-mono">{words.backFiles(plan.files.join(', '))}</p>
      {plan.commands.length > 0 && (
        <p className="mt-1 break-words font-mono text-amber-100/80">{words.backCommands(plan.commands.join(', '))}</p>
      )}
      <div className="mt-2 flex flex-wrap justify-end gap-2">
        <button type="button" onClick={() => onEnd(false)} className="btn btn-ghost">
          {words.keep}
        </button>
        {inWindow ? (
          <button type="button" onClick={() => onEnd(true)} className="btn btn-solid">
            {words.back}
          </button>
        ) : (
          <HoldButton label={words.holdBack} onDone={() => onEnd(true)} />
        )}
      </div>
    </div>
  )
}
