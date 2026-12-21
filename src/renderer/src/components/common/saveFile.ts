/**
 * Saves some content as a file, through the browser's own download: in the window, on the phone and on other computers.
 *
 * @param content - the text or the bytes
 * @param type - its media type, such as `text/csv`
 * @param name - the name proposed for the file
 */
export function saveFile(content: string | Uint8Array, type: string, name: string): void {
  const link = document.createElement('a')
  link.href = URL.createObjectURL(new Blob([content as BlobPart], { type }))
  link.download = name
  link.click()
  // ! Safari on the iPhone asks before it downloads, and reads the file only after the answer.
  window.setTimeout(() => URL.revokeObjectURL(link.href), 60_000)
}
