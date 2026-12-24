import { DayButton, type DayButtonProps } from 'react-day-picker'

/**
 * A day of the month of the diary: its number and, when it has a page, a small lit candle under it.
 *
 * @param props what react-day-picker gives a day; `modifiers.written` says that there is a page
 * @returns the button, off on the days without a page
 */
export function DiaryDayButton({ children, ...props }: DayButtonProps) {
  return (
    <DayButton {...props}>
      <span className="flex flex-col items-center leading-none">
        {children}
        {props.modifiers.written && (
          <svg viewBox="0 0 10 14" className="mt-0.5 h-3 w-2.5" aria-hidden="true">
            <path d="M5 0 7.2 4a2.5 2.5 0 1 1-4.4 0Z" className="fill-accent" />
            <rect x="3" y="7.5" width="4" height="6" rx="1" style={{ fill: 'rgb(var(--cream-hover))' }} />
          </svg>
        )}
      </span>
    </DayButton>
  )
}
