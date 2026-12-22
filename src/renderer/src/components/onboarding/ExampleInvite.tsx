import { useReadyFrame } from '../../app/appFrame'
import { useLanguage } from '../../language'

/**
 * The button that opens the example chat, with a line saying what it is: under the checklist and in a new
 * chat, only while no model can answer.
 *
 * @param props.fromSetup true under the checklist: closing the example goes back there
 * @returns the line and the button
 */
export function ExampleInvite({ fromSetup = false }: { fromSetup?: boolean }) {
  const { setSheet } = useReadyFrame()
  const words = useLanguage().testi.example
  return (
    <div className={fromSetup ? 'mt-3 flex items-center gap-3' : 'mt-6 flex flex-col items-center gap-2'}>
      <p className={`text-xs leading-5 text-white/70 ${fromSetup ? 'min-w-0 flex-1' : 'max-w-xs'}`}>
        {words.inviteText}
      </p>
      <button
        type="button"
        onClick={() => setSheet(fromSetup ? 'esempioPreparazione' : 'esempio')}
        className="btn btn-outline shrink-0"
      >
        {words.invite}
      </button>
    </div>
  )
}
