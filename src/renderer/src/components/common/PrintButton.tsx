import type { PaperPage } from '../../../../shared/paperPage'
import { useLanguage } from '../../language'
import { printPage } from './printPage'

/**
 * «Print»: opens the print dialog of the system on a page made for paper.
 *
 * @param props.page gives what goes on paper, as it is now on screen
 * @returns the button
 */
export function PrintButton({ page }: { page: () => PaperPage }) {
  const words = useLanguage().testi.chat
  return (
    <button type="button" className="btn btn-outline" onClick={() => printPage(page())}>
      {words.print}
    </button>
  )
}
