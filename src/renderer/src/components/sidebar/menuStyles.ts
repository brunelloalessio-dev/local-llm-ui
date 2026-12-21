// Classes shared by the menus: one entry, the box, and the three-dots button (on touch screens always visible).
/** An entry at the top of the sidebar: a written row, on the phone as well as on a computer. */
export const HEAD_ENTRY =
  'press flex w-full items-center gap-2 rounded-xl px-2.5 py-2 text-left text-base text-white hover:bg-white/10 md:mt-1 md:text-sm'

export const MENU_ITEM =
  'flex cursor-pointer items-center gap-2 rounded-lg px-2.5 py-1.5 outline-none data-[disabled]:cursor-default data-[disabled]:text-white/30 data-[highlighted]:bg-white/10'
export const MENU = 'z-20 w-48 rounded-xl border border-white/10 bg-overlay p-1 text-sm shadow-xl'
/** The same box over a sheet or a viewer that covers the whole window. */
export const MENU_OVER_SHEET = 'z-60 w-60 rounded-xl border border-white/10 bg-overlay p-1 text-sm shadow-xl'
export const DOTS_BUTTON =
  'rounded-md p-1 text-white opacity-100 hover:bg-white/10 focus:opacity-100 md:opacity-0 md:group-hover:opacity-100 data-[state=open]:opacity-100'
