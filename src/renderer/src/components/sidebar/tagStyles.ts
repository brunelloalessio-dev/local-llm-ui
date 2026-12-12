import type { ChatTag } from '../../../../shared/chatTag'

/** The dot of each colour. Kept in one place so the row and the menu show the same colours. */
export const TAG_DOT: Record<ChatTag, string> = {
  red: 'bg-red-400',
  orange: 'bg-orange-400',
  green: 'bg-green-400',
  blue: 'bg-sky-400',
  purple: 'bg-violet-400'
}
