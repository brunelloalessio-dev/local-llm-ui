import { Check, Circle, CircleDot } from 'lucide-react'
import type { ReplyPlan } from '../../../../shared/plan'
import { useLanguage } from '../../language'

/**
 * The steps of an answer, ticked as the model goes on. The first one not done is marked as the
 * current one only while the answer is being written.
 *
 * @param props.plan the steps and how many are finished
 * @param props.running whether the answer is still being written
 * @returns the list
 */
export function PlanList({ plan, running }: { plan: ReplyPlan; running: boolean }) {
  const labels = useLanguage().testi.chat
  return (
    <section aria-label={labels.plan} className="mb-3 rounded-xl border border-white/10 px-3 py-2 text-sm leading-6">
      <p className="text-xs text-white/50">{plan.state === 'proposed' ? labels.planProposed : labels.plan}</p>
      <ol>
        {plan.steps.map((step, index) => {
          const done = index < plan.done
          const current = running && index === plan.done
          const Icon = done ? Check : current ? CircleDot : Circle
          return (
            <li
              key={index}
              className={`flex items-start gap-2 ${done || current ? 'text-white/90' : 'text-white/50'}`}
              aria-current={current ? 'step' : undefined}
            >
              <Icon size={14} className="mt-[5px] shrink-0" aria-hidden="true" />
              <span className="min-w-0 break-words">
                {step}
                {done && <span className="sr-only">, {labels.stepDone}</span>}
              </span>
            </li>
          )
        })}
      </ol>
    </section>
  )
}
