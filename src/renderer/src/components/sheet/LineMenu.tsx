import * as DropdownMenu from '@radix-ui/react-dropdown-menu'
import { ArrowDownAZ, ArrowUpZA, Plus, Trash2 } from 'lucide-react'
import { letter } from '../../../../shared/office/workbook'
import { addLine, removeLine, sortByColumn, type Line } from '../../../../shared/sheetShape'
import { useLanguage } from '../../language'
import { MENU_ITEM, MENU_OVER_SHEET } from '../sidebar/menuStyles'
import type { SheetCells } from './useSheetCells'

/**
 * The letter of a column or the number of a row: a tap opens what can be done to it. A column sorts the table too.
 *
 * @param props.line whether it is a row or a column
 * @param props.at its place, from 0
 * @param props.cells the cells of the sheet
 * @returns the letter or number, with its menu
 */
export function LineMenu({ line, at, cells }: { line: Line; at: number; cells: SheetCells }) {
  const words = useLanguage().testi.chat.sheet
  const { grid, set } = cells
  const column = line === 'column'
  const name = column ? letter(at) : String(at + 1)
  const items: [string, typeof Plus, () => string[][]][] = [
    ...(column
      ? ([
          [words.sortUp, ArrowDownAZ, () => sortByColumn(grid, at, 'up')],
          [words.sortDown, ArrowUpZA, () => sortByColumn(grid, at, 'down')]
        ] as [string, typeof Plus, () => string[][]][])
      : []),
    [column ? words.addLeft : words.addAbove, Plus, () => addLine(grid, line, at)],
    [column ? words.addRight : words.addBelow, Plus, () => addLine(grid, line, at + 1)],
    [column ? words.removeColumn : words.removeRow, Trash2, () => removeLine(grid, line, at)]
  ]
  return (
    <DropdownMenu.Root>
      <DropdownMenu.Trigger asChild>
        <button
          type="button"
          aria-label={column ? words.column(name) : words.row(at + 1)}
          className="h-full w-full tabular-nums hover:bg-white/10 data-[state=open]:bg-white/10"
        >
          {name}
        </button>
      </DropdownMenu.Trigger>
      <DropdownMenu.Portal>
        <DropdownMenu.Content align="start" sideOffset={4} collisionPadding={8} className={MENU_OVER_SHEET}>
          {items.map(([text, Icon, change]) => (
            <DropdownMenu.Item key={text} className={MENU_ITEM} onSelect={() => set(change())}>
              <Icon size={14} aria-hidden="true" />
              {text}
            </DropdownMenu.Item>
          ))}
        </DropdownMenu.Content>
      </DropdownMenu.Portal>
    </DropdownMenu.Root>
  )
}
