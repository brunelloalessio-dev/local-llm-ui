import { Mark } from '../common/Mark'

/**
 * The new chat: the flame, the question and a ready-made idea to tap.
 *
 * ! LuceNuovaChat finds the flame through data-fiamma and tilts it through data-inclina.
 *
 * @param props.esterno outside service that receives the questions, or null
 * @param props.quadernoNome name of the project, if the chat is in one
 * @param props.onPick sends the chosen idea
 * @returns the centred welcome
 */
export function Empty({
  esterno,
  quadernoNome,
  onPick
}: {
  esterno: string | null
  quadernoNome?: string
  onPick: (text: string) => void
}) {
  const ideas = [
    'Spiegami in due frasi cosa sai fare'
  ]
  return (
    <div className="flex flex-1 flex-col items-center justify-center px-1 pb-10 text-center md:pb-16">
      <div data-fiamma className="h-11 w-11">
        <div className="si-accende">
          <div data-inclina className="origin-[50%_80%]">
            <Mark size={44} accesa />
          </div>
        </div>
      </div>
      {quadernoNome && <p className="sorge mt-4 text-xs text-white/50">{quadernoNome}</p>}
      <h1 className="sorge mt-5 text-[1.7rem] font-semibold tracking-tight [--n:1] sm:text-4xl">Cosa vuoi sapere?</h1>
      <p className="sorge mt-3 max-w-md text-sm text-white/45 [--n:2]">
        {esterno ? `Le domande vanno a ${esterno}.` : 'Il modello gira sul tuo computer.'} Attiva la ricerca web quando ti
        servono fonti aggiornate.
      </p>
      <div className="mt-6 flex w-full flex-col gap-2 sm:w-auto sm:flex-row sm:flex-wrap sm:justify-center">
        {ideas.map((idea, indice) => (
          <button
            key={idea}
            type="button"
            onClick={() => onPick(idea)}
            // Each idea comes in after the flame has lit (--accensione), one after the other.
            style={{ animationDelay: `calc(var(--accensione, 200ms) + ${90 + 80 * (indice + 3)}ms)` }}
            className="sorge rounded-2xl border border-white/10 px-4 py-3 text-left text-[15px] text-white/75 hover:bg-white/10 sm:rounded-full sm:px-3 sm:py-1.5 sm:text-center sm:text-sm"
          >
            {idea}
          </button>
        ))}
      </div>
    </div>
  )
}
