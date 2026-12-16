// Classes shared by the menus: one entry, the box, and the three-dots button (on touch screens always visible).
/** An entry at the top of the sidebar: a written row on a computer, an icon on the phone. */
export const HEAD_ENTRY =
  'press flex items-center gap-2 text-white hover:bg-white/10 max-md:min-w-0 max-md:flex-1 max-md:flex-col max-md:items-center max-md:justify-start max-md:gap-1 max-md:px-1 max-md:rounded-xl max-md:bg-white/[0.04] max-md:py-2 md:mt-1 md:w-full md:rounded-xl md:px-2.5 md:py-2 md:text-left md:text-sm'

export const MENU_ITEM =
  'flex cursor-pointer items-center gap-2 rounded-lg px-2.5 py-1.5 outline-none data-[disabled]:cursor-default data-[disabled]:text-white/30 data-[highlighted]:bg-white/10'
export const MENU = 'z-20 w-48 rounded-xl border border-white/10 bg-overlay p-1 text-sm shadow-xl'
export const DOTS_BUTTON =
  'rounded-md p-1 text-white opacity-100 hover:bg-white/10 focus:opacity-100 md:opacity-0 md:group-hover:opacity-100 data-[state=open]:opacity-100'
