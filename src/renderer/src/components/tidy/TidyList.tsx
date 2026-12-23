import type { TidyItem } from '../../../../shared/tidy'
import { TidyRow, type TidyLine } from './TidyRow'
import type { useTidy } from './useTidy'

/** The rows of the list: the files one by one, then the groups; those that stay are last. */
function linesOf(items: TidyItem[], from: string, to: string): TidyLine[] {
  const line = (files: TidyItem[]): TidyLine => ({
    items: files,
    place: `${files[0].group ? from : to} / ${files[0].folder ?? ''}`
  })
  const single = (test: (item: TidyItem) => boolean) =>
    items.filter((item) => !item.group && test(item)).map((item) => line([item]))
  const groups = (['installer', 'twin'] as const).flatMap((group) => {
    const own = items.filter((item) => item.group === group)
    return own.length ? [line(own)] : []
  })
  return [
    ...single((item) => Boolean(item.name) && !item.doubt),
    ...groups,
    ...single((item) => Boolean(item.name) && Boolean(item.doubt)),
    ...single((item) => !item.name)
  ]
}

/**
 * The files and what is proposed for each one.
 *
 * @param props.tidying the folder being tidied
 * @returns the list, or nothing before the files are read
 */
export function TidyList({ tidying }: { tidying: ReturnType<typeof useTidy> }) {
  const { state, ticked, tick } = tidying
  if (!state?.from || !state.to || !state.items.length) return null
  return (
    <ul className="divide-y divide-white/10">
      {linesOf(state.items, state.from.name, state.to).map((line) => {
        const ids = line.items.map(({ id }) => id)
        return (
          <TidyRow key={ids[0]} line={line} on={ids.every((id) => ticked.has(id))} onTick={(on) => tick(ids, on)} />
        )
      })}
    </ul>
  )
}
