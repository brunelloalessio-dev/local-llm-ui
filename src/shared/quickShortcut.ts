// The shortcut that opens the small window: a few fixed choices, so a wrong key can never be picked.

/** The ids saved in the settings. */
export type QuickShortcut = 'default' | 'second' | 'third' | 'off'

/** All the ids, in the order the menu shows them. */
export const QUICK_SHORTCUTS: readonly QuickShortcut[] = ['default', 'second', 'third', 'off']

/** @returns true if `value` is one of the ids */
export function isQuickShortcut(value: unknown): value is QuickShortcut {
  return typeof value === 'string' && (QUICK_SHORTCUTS as readonly string[]).includes(value)
}

/** The keys of each choice: Electron's accelerator, and how it reads on screen. */
const KEYS = {
  mac: {
    default: ['Alt+Space', '⌥Spazio'],
    second: ['Control+Alt+Space', '⌃⌥Spazio'],
    third: ['Command+Shift+Space', '⌘⇧Spazio']
  },
  other: {
    default: ['CommandOrControl+Alt+Space', 'Ctrl+Alt+Spazio'],
    second: ['Control+Shift+Space', 'Ctrl+Maiusc+Spazio'],
    third: ['Alt+Shift+Space', 'Alt+Maiusc+Spazio']
  }
} as const

/**
 * @param choice - the saved id
 * @param mac - true on the Mac
 * @returns the accelerator to register, or null when the shortcut is off
 * @example quickAccelerator('second', true) // 'Control+Alt+Space'
 */
export function quickAccelerator(choice: QuickShortcut, mac: boolean): string | null {
  if (choice === 'off') return null
  return KEYS[mac ? 'mac' : 'other'][choice][0]
}

/**
 * @param choice - the saved id
 * @param mac - true on the Mac
 * @returns the keys as the person reads them, empty when the shortcut is off
 * @example quickKeysLabel('default', true) // '⌥Spazio'
 */
export function quickKeysLabel(choice: QuickShortcut, mac: boolean): string {
  if (choice === 'off') return ''
  return KEYS[mac ? 'mac' : 'other'][choice][1]
}
