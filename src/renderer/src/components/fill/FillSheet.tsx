import { useLanguage } from '../../language'
import { CloseSheetContext } from '../common/closeSheet'
import { Sheet } from '../common/Sheet'
import { FillEnd } from './FillEnd'
import { FillFields } from './FillFields'
import { FillFile } from './FillFile'
import { FillContext, useFillTemplate } from './useFillTemplate'

/**
 * A Word template and a sheet become a letter for each row (proposal A of 23/12/2026): the two files, the pairs of
 * fields and columns with what is missing in amber, and then the letters.
 *
 * @param props.onClose closes it
 * @returns the sheet
 */
export function FillSheet({ onClose }: { onClose: () => void }) {
  const words = useLanguage().testi.fill
  const filling = useFillTemplate()
  const { word, sheet, problem } = filling
  return (
    <CloseSheetContext.Provider value={onClose}>
      <FillContext.Provider value={filling}>
        <Sheet title={words.title} subtitle={words.subtitle}>
          <div className="space-y-3 text-sm">
            <FillFile name={word?.name} choose={words.pickWord} onPick={filling.pickWord} />
            <FillFile name={sheet?.name} choose={words.pickSheet} onPick={filling.pickSheet} />
            {problem && (
              <p role="alert" className="text-red-300">
                {words.problems[problem]}
              </p>
            )}
            {word && sheet && (
              <>
                <FillFields />
                <FillEnd />
              </>
            )}
          </div>
        </Sheet>
      </FillContext.Provider>
    </CloseSheetContext.Provider>
  )
}
