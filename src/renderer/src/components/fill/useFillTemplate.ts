import { createContext, useContext, useEffect, useRef, useState } from 'react'
import {
  rowsWithHoles,
  type FieldSource,
  type FillPlan,
  type FillResult,
  type FillState
} from '../../../../shared/fillTemplate'

/** How it is going: making the letters, or how it ended. */
type Outcome = FillResult | 'creating'

/**
 * The two files, how the fields are filled, and what is made of them.
 *
 * @returns the files (null until they are picked), the plan with its commands, and what the buttons do
 */
export function useFillTemplate() {
  const api = window.lume.fill
  const [state, setState] = useState<FillState | null>(null)
  const [plan, setPlan] = useState<FillPlan>({ sources: [], skip: false, together: false })
  const [preview, setPreview] = useState<string | null>(null)
  const [outcome, setOutcome] = useState<Outcome>(null)
  /** Which files the plan is about. */
  const revision = useRef(-1)

  /** Takes the files as they are now, with the pairs the program found. */
  const take = (next: FillState) => {
    setState(next)
    // ! A dialog closed, or a file that could not be read, leaves the files as they were, and what was chosen by hand.
    if (next.revision === revision.current) return
    revision.current = next.revision
    setPlan((now) => ({ ...now, sources: next.paired }))
    setPreview(null)
    setOutcome(null)
  }

  useEffect(() => () => api?.close(), [api])

  /** Changes the plan: what was seen of the first letter is not true any more. */
  const change = (part: Partial<FillPlan>) => {
    setPlan((now) => ({ ...now, ...part }))
    setPreview(null)
    setOutcome(null)
  }

  const sheet = state?.sheet ?? null
  const holes = sheet ? rowsWithHoles(plan.sources, sheet.empty) : []
  return {
    word: state?.word ?? null,
    sheet,
    problem: state?.problem,
    plan,
    holes,
    letters: (sheet?.rows ?? 0) - (plan.skip ? holes.length : 0),
    preview,
    outcome,
    change,
    setSource: (field: number, source: FieldSource) =>
      change({ sources: plan.sources.map((one, index) => (index === field ? source : one)) }),
    pickWord: () => void api?.pickWord().then(take),
    pickSheet: () => void api?.pickSheet().then(take),
    togglePreview: () => {
      if (preview !== null) return setPreview(null)
      void api?.preview(plan, 0).then(setPreview)
    },
    create: () => {
      setOutcome('creating')
      void api
        ?.create(plan)
        .catch((): FillResult => ({ made: 0, where: '', failed: true }))
        .then(setOutcome)
    }
  }
}

export const FillContext = createContext<ReturnType<typeof useFillTemplate> | null>(null)

/** @returns the template being filled. ! Only inside the sheet, where there is always one. */
export function useFilling() {
  const filling = useContext(FillContext)
  if (!filling) throw new Error('No template here')
  return filling
}
