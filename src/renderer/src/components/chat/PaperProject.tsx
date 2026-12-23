import { useState } from 'react'
import { useReadyFrame } from '../../app/appFrame'
import { useLanguage } from '../../language'
import { ChoiceNameContext } from '../common/choiceName'
import { Select } from '../common/Select'
import { useOpenChat } from './conversation'
import { usePaperView } from './paperView'

/**
 * In which project a photographed paper goes, and the click that puts it there.
 *
 * @param props.onClose puts the choice away
 * @returns the line
 */
export function PaperProject({ onClose }: { onClose: () => void }) {
  const words = useLanguage().testi.paper
  const { settings } = useReadyFrame()
  const { conversation } = useOpenChat()
  const { decide } = usePaperView()
  const [projectId, setProjectId] = useState(conversation?.quadernoId ?? settings.quaderni[0]?.id ?? '')
  const [state, setState] = useState<'asking' | 'writing' | string>('asking')

  /** Puts it there, and says what went wrong. */
  async function put() {
    setState('writing')
    const done = await decide({ projectId })
    setState(done.ok ? 'asking' : (done.errore ?? words.check))
  }

  return (
    <div className="rounded-xl border border-white/10 bg-white/[0.04] px-3 py-2.5">
      <div className="flex flex-wrap items-center gap-2">
        <ChoiceNameContext.Provider value={{ label: words.project }}>
          <Select
            value={projectId}
            options={settings.quaderni.map(({ id, nome }): [string, string] => [id, nome])}
            onChange={setProjectId}
          />
        </ChoiceNameContext.Provider>
        <button type="button" className="btn btn-solid" disabled={state === 'writing'} onClick={() => void put()}>
          {words.put}
        </button>
        <button type="button" className="btn btn-ghost" onClick={onClose}>
          {words.cancel}
        </button>
      </div>
      {!['asking', 'writing'].includes(state) && (
        <p className="mt-2 text-xs text-red-300" role="alert">
          {state}
        </p>
      )}
    </div>
  )
}
