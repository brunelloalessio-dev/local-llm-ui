import { chatPdfHtml } from '../../../../shared/chatPdf'

/**
 * Saves a chat as one HTML page, readable offline and without scripts.
 * It goes through the browser download, so it works the same in the window and on the phone.
 *
 * @param name the chat's title, used for the file name
 * @param markdown the chat, as written by `chatText`
 */
export function saveHtml(name: string, markdown: string): void {
  const clean = name
    .replace(/[^\p{L}\p{N}\s._-]+/gu, '')
    .trim()
    .slice(0, 60)
  const file = URL.createObjectURL(new Blob([chatPdfHtml(markdown)], { type: 'text/html' }))
  const link = document.createElement('a')
  link.href = file
  link.download = `${clean || 'chat'}.html`
  link.click()
  URL.revokeObjectURL(file)
}
