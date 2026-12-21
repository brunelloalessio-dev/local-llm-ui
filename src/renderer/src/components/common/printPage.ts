// Prints a page made for paper, from the window and from the phone: the rest of Fioca stays off the sheet.
import { paperHtml, type PaperPage } from '../../../../shared/paperPage'

/** The class of the element that is printed, and the one that hides everything else meanwhile (`paper.css`). */
const PAPER = 'paper-page'
const PRINTING = 'printing-page'

/** Takes the page away, once printed or given up. */
function clear(): void {
  document.documentElement.classList.remove(PRINTING)
  document.querySelector(`.${PAPER}`)?.remove()
}

/**
 * Opens the print dialog of the system on a page.
 *
 * @param page what goes on paper
 */
export function printPage(page: PaperPage): void {
  clear()
  const paper = document.createElement('div')
  paper.className = PAPER
  const language = document.documentElement.lang || 'it'
  paper.innerHTML = paperHtml(page, new Date().toLocaleDateString(language, { dateStyle: 'long' }))
  document.body.append(paper)
  document.documentElement.classList.add(PRINTING)
  window.addEventListener('afterprint', clear, { once: true })
  // ! Safari on the iPhone goes on before its sheet is closed, and may never say it was: the next tap clears it.
  window.addEventListener('pointerdown', clear, { once: true })
  window.print()
}
