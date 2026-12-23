import { useContext } from 'react'
import { gridWorkbook } from '../../../../shared/office/gridWorkbook'
import { marksOf } from '../../../../shared/sheetMarks'
import { useLanguage } from '../../language'
import { DragHint } from '../common/DragHint'
import { saveFile } from '../common/saveFile'
import { useKeep } from '../kept/useKeep'
import { openSheet } from '../sheet/sheetStore'
import { OpenChatContext } from './conversation'

const XLSX = 'application/vnd.openxmlformats-officedocument.spreadsheetml.sheet'

/**
 * What can be done with the table of a card: open it as a sheet, save it for Excel, keep it in the collection. One with
 * cells to check is kept as a sheet, where they stay in amber.
 *
 * @param props.name the name of the sheet and of the file
 * @param props.cells gives the cells, heading first
 * @param props.doubts the row and column of the cells to check, which stay in amber in the sheet
 * @returns the buttons
 */
export function GridActions({
  name,
  cells,
  doubts
}: {
  name: string
  cells: () => string[][]
  doubts?: [number, number][]
}) {
  const { recurring: words, kept: keepWords } = useLanguage().testi
  const chatId = useContext(OpenChatContext)?.conversation?.id
  /** The Excel file, with the cells to check in amber there too. */
  const workbook = () => gridWorkbook(name, cells(), marksOf(cells(), doubts))
  const { can, kept, closed, problem, keep } = useKeep()
  return (
    <>
      <div className="mt-3 flex flex-wrap gap-2">
        <button type="button" className="btn btn-solid" onClick={() => openSheet(name, cells(), { chatId, doubts })}>
          {words.sheet}
        </button>
        <DragHint name={`${name}.xlsx`} content={workbook}>
          <button type="button" className="btn btn-outline" onClick={() => saveFile(workbook(), XLSX, `${name}.xlsx`)}>
            {words.excel}
          </button>
        </DragHint>
        {can && (
          <button
            type="button"
            className="btn btn-outline"
            disabled={closed}
            onClick={() => void keep({ kind: doubts?.length ? 'sheet' : 'table', name, grid: cells(), doubts })}
          >
            {kept ? keepWords.done : keepWords.keep}
          </button>
        )}
      </div>
      {problem && (
        <p role="alert" className="mt-2 text-xs text-red-300">
          {problem}
        </p>
      )}
    </>
  )
}
