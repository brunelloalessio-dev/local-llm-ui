import { useState } from 'react'
import { linguaDa, TESTI, type Testi } from '../../../../shared/lingue/index'
import type { Settings } from '../../../../shared/types'
import { Mark } from '../common/Mark'
import { accessFrom, ACCESS_CHOICES } from '../phone/PhoneSetup'

/** One answer: its texts and the settings it applies. */
type Choice = { id: string; titolo: string; testo: string; patch: Partial<Settings> }

/**
 * The two questions of the first start, with their answers, in one language.
 *
 * @param all texts of that language
 * @returns who can get in, then how long chats are kept
 */
function questionsIn(all: Testi): { question: string; choices: Choice[] }[] {
  const t = all.primeScelte
  return [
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
    },
    {
      question: t.quantoRestano,
      choices: [
        { id: 'sempre', ...t.sempre, patch: { retentionDays: 0 } },
        { id: 'mese', ...t.mese, patch: { retentionDays: 30 } }
      ]
    }
  ]
}

/**
 * The two questions for someone installing from scratch, one per screen. Each answer is saved on moving on.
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
    accessFrom(settings),
    settings.retentionDays ? 'mese' : 'sempre'
  ])
  const language = linguaDa(settings.lingua, navigator.language)
  const all = TESTI[language]
  const questions = questionsIn(all)
  const { question, choices } = questions[step]

  /** Saves the selected answer and goes to the next question, or finishes. */
  function next() {
    const choice = choices.find((item) => item.id === picked[step])
    if (choice) onSettings(choice.patch)
    if (step + 1 < questions.length) setStep(step + 1)
    else onDone()
  }

  return (
    <div
      lang={language}
      role="dialog"
      aria-modal="true"
      aria-labelledby="scelta-domanda"
      className="app-no-drag fixed inset-0 z-50 flex flex-col bg-[#0a0a0a]"
    >
      <p className="app-drag flex h-[52px] shrink-0 items-center justify-center text-xs text-white/55">
        {all.primeScelte.passo(step + 1, questions.length)}
      </p>
      {/* In a short window it scrolls: the button to go on does not stay out of view. */}
      <div className="min-h-0 flex-1 overflow-y-auto">
        <div className="mx-auto flex min-h-full w-full max-w-md flex-col items-center justify-center px-5 pb-8">
          <div className="si-accende flex flex-col items-center">
            <Mark size={44} lit />
            {/* The wax under the flame, as in the chosen drawing. The margin removes the gap at the bottom of the drawing. */}
            <span aria-hidden="true" className="-mt-1.5 h-9 w-5 rounded bg-[#e9e1d2]" />
          </div>
          <div key={step} className="entra w-full">
            <h1 id="scelta-domanda" className="mt-5 text-center text-2xl font-semibold tracking-tight">
              {question}
            </h1>
            <div role="radiogroup" aria-labelledby="scelta-domanda" className="mt-5 space-y-2">
              {choices.map((choice) => {
                const isPicked = picked[step] === choice.id
                return (
                  <button
                    key={choice.id}
                    type="button"
                    role="radio"
                    aria-checked={isPicked}
                    onClick={() =>
                      setPicked((current) => current.map((item, index) => (index === step ? choice.id : item)))
                    }
                    className={`block w-full rounded-2xl border px-4 py-3 text-left ${isPicked ? 'border-[#f4efe6]/70 bg-white/[0.06]' : 'border-white/10 hover:bg-white/[0.04]'}`}
                  >
                    <span className="block text-[15px] text-white/90">{choice.titolo}</span>
                    <span className="mt-0.5 block text-xs leading-5 text-white/55">{choice.testo}</span>
                  </button>
                )
              })}
            </div>
          </div>
          <p className="mt-3 text-center text-xs text-white/45">{all.primeScelte.cambiaIdea}</p>
          <button
            type="button"
            autoFocus
            onClick={next}
            className="tono press mt-5 rounded-full px-10 py-2.5 text-sm font-medium"
          >
            {all.primeScelte.avanti}
          </button>
        </div>
      </div>
    </div>
  )
}
