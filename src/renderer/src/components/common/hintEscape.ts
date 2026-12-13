/**
 * Escape presses that only closed a tooltip. Radix marks them as used, but whoever stops the answer
 * with Escape must still hear them: a tooltip is not something one means to close.
 */
export const hintEscapes = new WeakSet<Event>()
