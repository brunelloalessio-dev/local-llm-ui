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
  // Some browsers read the file a moment after the click.
  window.setTimeout(() => URL.revokeObjectURL(link.href), 1000)
}
