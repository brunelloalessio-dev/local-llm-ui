import { useState } from 'react'
import { isHomeAddress } from '../../../../shared/modelLocation'
import { isInstalled } from '../../../../shared/recommendedModel'
import { ExampleInvite } from '../onboarding/ExampleInvite'
import { Mark } from '../common/Mark'
import { TemporaryGhost } from './TemporaryGhost'
import { useOpenChat } from './conversation'
import { useLanguage } from '../../language'
import { Today } from './Today'

/**
 * The new chat: the flame, the question and a ready-made idea to tap.
 *
 * ! NewChatLight finds the flame through data-fiamma and tilts it through data-inclina.
 *
 * @param props.external outside service that receives the questions, or null
 * @param props.projectName name of the project, if the chat is in one
 * @param props.onPick sends the chosen idea
 * @returns the centred welcome
 */
export function Empty({
  external,
  projectName,
  onPick
}: {
  external: string | null
  projectName?: string
  onPick: (text: string) => void
}) {
  const labels = useLanguage().testi.chat
  const { conversation, status } = useOpenChat()
  const temporary = conversation?.temporary === true
  // Nobody can answer yet: the server is off, or its model is not there.
  // ! An OpenAI-format server may list no models and answer all the same: there an empty list says nothing.
  const listed = status !== null && (status.gestisceMemoria !== false || status.models.length > 0)
  const noModel =
    status !== null && (!status.online || (listed && !isInstalled(status.models, conversation?.model ?? '')))
  // Read once per mount: the list must not change under a finger.
  const [ideas] = useState(() => (new Date().getHours() < 18 ? labels.ideasDay : labels.ideasEvening))
  return (
    <div className="flex flex-1 flex-col items-center justify-center px-1 pb-10 text-center md:pb-16">
      {temporary ? (
        <div className="si-accende">
          <TemporaryGhost size={64} />
        </div>
      ) : (
        <div data-fiamma className="h-11 w-11">
          <div className="si-accende">
            <div data-inclina className="origin-[50%_80%]">
              <Mark size={44} lit />
            </div>
          </div>
        </div>
      )}
      {projectName && <p className="sorge mt-4 text-xs text-white/70">{labels.project(projectName)}</p>}
      <h1 className="sorge mt-5 text-3xl font-semibold tracking-tight [--n:1] sm:text-4xl">{labels.question}</h1>
      <p className="sorge mt-3 max-w-md text-sm text-white/70 [--n:2]">
        {temporary
          ? labels.temporaryNote
          : !external
            ? labels.modelHere
            : isHomeAddress(external)
              ? labels.modelAtHome(external)
              : labels.questionsGoTo(external)}{' '}
        {labels.webHint}
      </p>
      <div className="mt-6 flex w-full gap-2 overflow-x-auto [scrollbar-width:none] [&::-webkit-scrollbar]:hidden sm:w-auto sm:flex-wrap sm:justify-center sm:overflow-visible">
        {ideas.map((idea, index) => (
          <button
            key={idea}
            type="button"
            onClick={() => onPick(idea)}
            // Each idea comes in after the flame has lit (--accensione), one after the other.
            style={{ animationDelay: `calc(var(--accensione, 200ms) + ${90 + 80 * (index + 3)}ms)` }}
            className="sorge min-h-9 shrink-0 rounded-full border border-white/10 px-3 py-1.5 text-sm text-white hover:bg-white/10"
          >
            {idea}
          </button>
        ))}
      </div>
      {noModel && !temporary && <ExampleInvite />}
      {!temporary && <Today />}
    </div>
  )
}
