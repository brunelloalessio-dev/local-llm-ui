import { FACE_LANGUAGES } from '../../../../shared/faceToFace'
import { useLanguage } from '../../language'
import { ChoiceNameContext } from '../common/choiceName'
import { CloseSheetContext } from '../common/closeSheet'
import { Select } from '../common/Select'
import { Sheet } from '../common/Sheet'
import { TranslateDoubts } from './TranslateDoubts'
import { useTranslateDocument } from './useTranslateDocument'

/**
 * Translates a whole document (22/12/2026): the file, the language, how far it is, what to check, and the Word file to
 * save. The work goes on with the sheet closed.
 *
 * @param props.onClose closes it
 * @returns the sheet
 */
export function TranslateSheet({ onClose }: { onClose: () => void }) {
  const words = useLanguage().testi.translate
  const { state, language, setLanguage, outcome, pick, start, stop, save } = useTranslateDocument()
  const phase = state?.phase ?? 'none'
  const percent = state?.total ? Math.round((state.done / state.total) * 100) : 0
  return (
    <CloseSheetContext.Provider value={onClose}>
      <Sheet title={words.title} subtitle={words.subtitle}>
        <div className="space-y-3 text-sm">
          {state?.name && <p className="break-words font-semibold">{state.name}</p>}
          {state && phase === 'ready' && <p className="text-white/70">{words.ready(state.total)}</p>}
          {state && !['none', 'ready'].includes(phase) && (
            <div className="space-y-1">
              <div
                className="h-1.5 rounded-full bg-white/10"
                role="progressbar"
                aria-label={words.title}
                aria-valuenow={percent}
                aria-valuemin={0}
                aria-valuemax={100}
              >
                <div className="h-1.5 rounded-full bg-accent" style={{ width: `${percent}%` }} />
              </div>
              <p className="tabular-nums" role="status">
                {words.progress(state.done, state.total)}
              </p>
              {phase !== 'done' && (
                <p className="text-xs text-white/70">{phase === 'running' ? words.background : words.halfway}</p>
              )}
            </div>
          )}
          {state?.problem && (
            <p role="alert" className="text-red-300">
              {words.problems[state.problem]}
            </p>
          )}
          {state && <TranslateDoubts state={state} />}
          {phase === 'ready' && (
            <ChoiceNameContext.Provider value={{ label: words.into }}>
              <Select
                value={language}
                options={FACE_LANGUAGES.map(({ id, name }) => [id, name])}
                onChange={setLanguage}
              />
            </ChoiceNameContext.Provider>
          )}
          {outcome && (
            <p role="status" className={outcome === 'saved' ? 'text-emerald-400' : 'text-red-300'}>
              {words[outcome]}
            </p>
          )}
          <p className="text-xs text-white/70">{words.pdfNote}</p>
          <div className="flex flex-wrap gap-2">
            {phase === 'done' && (
              <button type="button" className="btn btn-solid" onClick={save}>
                {words.save}
              </button>
            )}
            {(phase === 'ready' || phase === 'stopped') && (
              <button type="button" className="btn btn-solid" onClick={start}>
                {phase === 'ready' ? words.start : words.again}
              </button>
            )}
            {phase === 'running' ? (
              <button type="button" className="btn btn-outline" onClick={stop}>
                {words.stop}
              </button>
            ) : (
              <button type="button" className={phase === 'none' ? 'btn btn-solid' : 'btn btn-outline'} onClick={pick}>
                {phase === 'none' ? words.pick : words.another}
              </button>
            )}
          </div>
        </div>
      </Sheet>
    </CloseSheetContext.Provider>
  )
}
