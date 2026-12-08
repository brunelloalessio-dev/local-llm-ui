/**
 * The sheet open over the chat, if any. Settings and projects have their own state.
 * `scelte` are the first-run questions, `preparazione` the checklist, `prove` the first things to try,
 * `automazioni` the automations, `novita` what is new after an update and `scadenze` the chats about to be deleted.
 */
export type Sheet = 'scelte' | 'preparazione' | 'prove' | 'automazioni' | 'scadenze' | 'novita' | null
