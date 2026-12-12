import type { PatchFile } from '../../../../shared/patch'
import { useLanguage } from '../../language'
import { Sheet } from '../common/Sheet'
import { CloseSheetContext } from '../common/closeSheet'

/**
 * The sheet that shows, for one file, each edit as the lines that go out and the lines that come in.
 *
 * @param props.file the file and its edits
 * @param props.onClose closes the sheet
 * @returns the sheet
 */
export function PatchSheet({ file, onClose }: { file: PatchFile; onClose: () => void }) {
  const words = useLanguage().testi.patch
  return (
    <CloseSheetContext.Provider value={onClose}>
      <Sheet title={file.name}>
        <div className="flex flex-col gap-3">
          {file.edits.map((edit, index) => (
            <section key={index} aria-label={words.edit(index + 1)}>
              {file.edits.length > 1 && <h3 className="mb-1 text-xs text-white/50">{words.edit(index + 1)}</h3>}
              <pre className="overflow-x-auto rounded-xl border border-white/10 bg-surface p-2 text-code leading-5">
                <span className="block whitespace-pre-wrap break-words text-red-300">
                  {edit.find
                    .split('\n')
                    .map((line) => `− ${line}`)
                    .join('\n')}
                </span>
                <span className="block whitespace-pre-wrap break-words text-emerald-400">
                  {edit.replace
                    ? edit.replace
                        .split('\n')
                        .map((line) => `+ ${line}`)
                        .join('\n')
                    : words.empty}
                </span>
              </pre>
            </section>
          ))}
        </div>
      </Sheet>
    </CloseSheetContext.Provider>
  )
}
