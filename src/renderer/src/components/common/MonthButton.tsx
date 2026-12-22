import type { ButtonHTMLAttributes } from 'react'
import { Hint } from './Hint'

/**
 * The arrow of `DayCalendar` that goes to the month before or after: the library's own button, with a tooltip.
 *
 * @param props what react-day-picker gives a month button; its `aria-label` is also the tooltip
 * @returns the button
 */
export function MonthButton(props: ButtonHTMLAttributes<HTMLButtonElement>) {
  return (
    <Hint text={props['aria-label']}>
      <button type="button" {...props} />
    </Hint>
  )
}
