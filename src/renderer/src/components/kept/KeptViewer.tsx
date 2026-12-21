import type { KeptThing } from '../../../../shared/kept'
import { ChartBlock } from '../chat/ChartBlock'
import { TableBlock } from '../chat/TableBlock'
import { useOpenSheet } from '../sheet/sheetStore'
import { ViewerFrame } from '../viewer/ViewerFrame'

/**
 * A kept table or chart, as it was in the answer: the table sorts and opens as a sheet, the chart answers the pointer.
 *
 * @param props.thing what to show
 * @param props.onClose closes it
 * @returns the viewer, or nothing while the table is open as a sheet
 */
export function KeptViewer({ thing, onClose }: { thing: KeptThing; onClose: () => void }) {
  // ! A sheet opens under this viewer in the page: it would not be seen.
  if (useOpenSheet()) return null
  const [head = [], ...rows] = thing.grid ?? []
  return (
    <ViewerFrame title={thing.name} onClose={onClose}>
      <div className="min-h-0 flex-1 overflow-y-auto px-4 py-3">
        <div className="markdown mx-auto max-w-3xl">
          {thing.chart ? (
            <ChartBlock code={thing.chart} />
          ) : (
            <TableBlock>
              <thead>
                <tr>
                  {head.map((cell, column) => (
                    <th key={column}>{cell}</th>
                  ))}
                </tr>
              </thead>
              <tbody>
                {rows.map((cells, row) => (
                  <tr key={row}>
                    {cells.map((cell, column) => (
                      <td key={column}>{cell}</td>
                    ))}
                  </tr>
                ))}
              </tbody>
            </TableBlock>
          )}
        </div>
      </div>
    </ViewerFrame>
  )
}
