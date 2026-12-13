/**
 * A shortcut with the command key, written as this computer writes it.
 *
 * @param key the other key of the shortcut
 * @returns the two keys
 * @example commandKeys('F') // '⌘F' on a Mac, 'Ctrl+F' elsewhere
 */
export function commandKeys(key: string): string {
  return /Mac|iPhone|iPad/.test(navigator.platform) ? `⌘${key}` : `Ctrl+${key}`
}
