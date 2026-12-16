import { useState } from 'react'
import { linguaDa, TESTI, type Testi } from '../../../../shared/lingue/index'
import type { Settings } from '../../../../shared/types'
import { Mark } from '../common/Mark'
import { Modal } from '../common/Modal'
import { NameStory } from '../common/NameStory'
import { accessFrom, ACCESS_CHOICES } from '../phone/PhoneSetup'

/** One answer: its texts and the settings it applies. */
type Choice = { id: string; titolo: string; testo: string; patch: Partial<Settings> }

/**
 * Moves the selection of a group of options with the arrow keys, as a radio group does, and
 * puts the focus on the new one.
 *
 * @param event - the key press on one option
 * @param choices - the options of the screen, in order
 * @param current - id of the one selected now
 * @param pick - selects an option by id
 * @returns nothing
 */
function moveChoice(
  event: React.KeyboardEvent<HTMLElement>,
  choices: Choice[],
  current: string,
  pick: (id: string) => void
): void {
  const step = ['ArrowDown', 'ArrowRight'].includes(event.key)
    ? 1
    : ['ArrowUp', 'ArrowLeft'].includes(event.key)
      ? -1
      : 0
  if (!step) return
  event.preventDefault()
  const index = choices.findIndex((item) => item.id === current)
  const target = (index + step + choices.length) % choices.length
  pick(choices[target].id)
  const buttons = event.currentTarget.parentElement?.querySelectorAll<HTMLElement>('[role=radio]')
  buttons?.[target]?.focus()
}

/**
 * The two questions of the first start, with their answers, in one language.
 *
 * @param all texts of that language
 * @returns how long chats are kept, then who can get in
 */
function questionsIn(all: Testi): { question: string; choices: Choice[] }[] {
  const t = all.primeScelte
  return [
    {
      question: t.quantoRestano,
      choices: [
        { id: 'sempre', ...t.sempre, patch: { retentionDays: 0 } },
        { id: 'mese', ...t.mese, patch: { retentionDays: 30 } }
      ]
    },
    {
      question: t.chiPuoEntrare,
      // Here each row has to say what happens: the link one alone only gives advice.
      choices: ACCESS_CHOICES.map(({ id, patch }) => {
        const item = all.chiEntra[id]
        return {
          id,
          patch,
          titolo: item.titolo,
          testo: id === 'codice' ? `${t.entraConLink} ${item.testo}` : item.testo
        }
      })
    }
  ]
}

/**
 * The first screens for someone installing from scratch: the story of the name, then the two questions, one per screen. Each answer is saved on moving on.
 *
 * ! The preselected answers come from the current settings: do not change those defaults without asking.
 *
 * @param props.settings current settings
 * @param props.onSettings saves a change to the settings
 * @param props.onDone called after the last question
 * @returns the full-screen dialog
 */
export function FirstChoices({
  settings,
  onSettings,
  onDone
}: {
  settings: Settings
  onSettings: (patch: Partial<Settings>) => void
  onDone: () => void
}) {
  const [step, setStep] = useState(0)
  // The settings already in place start out selected.
  const [picked, setPicked] = useState<string[]>(() => [
    settings.retentionDays ? 'mese' : 'sempre',
    accessFrom(settings)
  ])
  const language = linguaDa(settings.lingua, navigator.language)
  const all = TESTI[language]
  const questions = questionsIn(all)
  // The first screen asks nothing: why the app is called Fioca. Then come the questions.
  const total = questions.length + 1
  const onName = step === 0
  const { question, choices } = onName ? { question: all.perche.titolo, choices: [] } : questions[step - 1]

  /** Selects an answer on the screen being shown. */
  function pick(id: string) {
    setPicked((current) => current.map((item, index) => (index === step - 1 ? id : item)))
  }

  /** Saves the selected answer and goes to the next question, or finishes. */
  function next() {
    const choice = choices.find((item) => item.id === picked[step - 1])
    if (choice) onSettings(choice.patch)
    if (step + 1 < total) setStep(step + 1)
    else onDone()
  }

  // The questions cannot be skipped: the dialog has no way to close it.
  return (
    <Modal label={question} onClose={() => undefined}>
      <div lang={language} className="app-no-drag fixed inset-0 z-50 flex flex-col bg-surface">
        <p className="app-drag flex h-[52px] shrink-0 items-center justify-center text-xs text-white/70">
          {all.primeScelte.passo(step + 1, total)}
        </p>
        {/* In a short window it scrolls: the button to go on does not stay out of view. */}
        <div className="min-h-0 flex-1 overflow-y-auto">
          <div className="mx-auto flex min-h-full w-full max-w-md flex-col items-center justify-center px-5 pb-8">
            <div className="si-accende flex flex-col items-center">
              <Mark size={44} lit />
              {/* The wax under the flame, as in the chosen drawing. The margin removes the gap at the bottom of the drawing. */}
              <span aria-hidden="true" className="-mt-1.5 h-9 w-5 rounded bg-cream-hover" />
            </div>
            <div key={step} className="entra w-full">
              <h1 id="scelta-domanda" className="mt-5 text-center text-2xl font-semibold tracking-tight">
                {question}
              </h1>
              {onName && (
                <div className="mt-5">
                  <NameStory texts={all.perche} />
                </div>
              )}
              <div role="radiogroup" aria-labelledby="scelta-domanda" hidden={onName} className="mt-5 space-y-2">
                {choices.map((choice) => {
                  const isPicked = picked[step - 1] === choice.id
                  return (
                    <button
                      key={choice.id}
                      type="button"
                      role="radio"
                      aria-checked={isPicked}
                      tabIndex={isPicked ? 0 : -1}
                      onKeyDown={(event) => moveChoice(event, choices, picked[step - 1], pick)}
                      onClick={() => pick(choice.id)}
                      className={`flex w-full items-start gap-3 rounded-2xl border px-4 py-3 text-left ${isPicked ? 'border-cream/70 bg-white/[0.06]' : 'border-white/10 hover:bg-white/[0.04]'}`}
                    >
                      <span
                        aria-hidden="true"
                        className={`mt-1 flex size-4 shrink-0 items-center justify-center rounded-full border ${isPicked ? 'border-cream' : 'border-white/20'}`}
                      >
                        {isPicked && <span className="size-2 rounded-full bg-cream" />}
                      </span>
                      <span className="min-w-0">
                        <span className="block text-ui text-white">{choice.titolo}</span>
                        <span className="mt-0.5 block text-xs leading-5 text-white/70">{choice.testo}</span>
                      </span>
                    </button>
                  )
                })}
              </div>
            </div>
            {!onName && <p className="mt-3 text-center text-xs text-white/70">{all.primeScelte.cambiaIdea}</p>}
            <button
              type="button"
              autoFocus
              onClick={next}
              className="min-h-9 py-1 tono press mt-5 rounded-full px-10 text-sm font-medium"
            >
              {step + 1 === total ? all.primeScelte.inizia : all.primeScelte.avanti}
            </button>
          </div>
        </div>
      </div>
    </Modal>
  )
}
