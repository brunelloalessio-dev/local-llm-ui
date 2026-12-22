import { useLanguage } from '../../language'
import { useLeaveSheet } from './leaveSheet'

/**
 * The «Close» button in the heading of a sheet. No props: it closes the sheet it is in.
 *
 * @returns the button
 */
export function SheetCloseButton() {
  const label = useLanguage().testi.setup.close
  return (
    <button type="button" onClick={useLeaveSheet()} className="btn btn-ghost">
      {label}
    </button>
  )
}
