/**
 * Shares a text with the system share sheet, or copies it where there is none.
 *
 * @param text what to share
 * @returns 'ok' if shared, 'copiato' if copied instead, 'annullato' if neither
 */
export async function shareText(text: string): Promise<'ok' | 'annullato' | 'copiato'> {
  if (typeof navigator.share === 'function') {
    try {
      await navigator.share({ title: 'Fioca', text })
      return 'ok'
    } catch (error) {
      if (error instanceof DOMException && error.name === 'AbortError') return 'annullato'
    }
  }
  return copyText(text) ? 'copiato' : 'annullato'
}

/**
 * Copies a text to the clipboard.
 *
 * @param text what to copy
 * @param html the same content formatted, for the programs that prefer it, such as spreadsheets
 * @returns false only when the old copy command fails
 */
export function copyText(text: string, html?: string): boolean {
  if (!html && window.isSecureContext && navigator.clipboard?.writeText) {
    void navigator.clipboard.writeText(text).catch(() => undefined)
    return true
  }
  // ! Without HTTPS, as from the phone on the home network, there is no clipboard API:
  // the old way is to select a hidden textarea and run the copy command.
  const area = document.createElement('textarea')
  area.value = text
  area.setAttribute('readonly', '')
  area.style.position = 'fixed'
  area.style.top = '0'
  area.style.opacity = '0'
  document.body.appendChild(area)
  area.focus()
  area.select()
  area.setSelectionRange(0, area.value.length)
  /**
   * The copy command raises this event: here both forms are put on the clipboard.
   *
   * @param event the copy event
   */
  const fill = (event: ClipboardEvent) => {
    if (!html || !event.clipboardData) return
    event.preventDefault()
    event.clipboardData.setData('text/plain', text)
    event.clipboardData.setData('text/html', html)
  }
  document.addEventListener('copy', fill)
  let ok = false
  try {
    ok = document.execCommand('copy')
  } catch {
    ok = false
  }
  document.removeEventListener('copy', fill)
  area.remove()
  return ok
}
