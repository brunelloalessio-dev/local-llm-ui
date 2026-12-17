import type { SavedPrompt } from './prompts'

/** What a built-in «/» command does. */
export type CommandId = 'new' | 'web' | 'think' | 'plan' | 'compact' | 'model'

/** A command as the language files give it: the word after the slash and one line saying what it does. */
export type CommandText = { id: CommandId; name: string; hint: string }

/** A line of the «/» menu: a saved prompt, or a built-in command with the same look. */
export type SlashItem = SavedPrompt & {
  /** Present on a command line. `model` is the model picked by «/model name». */
  command?: { id: CommandId; model?: string }
}

/**
 * The built-in commands that match what was typed after the slash.
 * They run on the chat itself and never go to the model. A saved prompt with the same name wins.
 * «/model» lists the installed models once the word is complete.
 *
 * @param commands names and lines of the commands, in the chosen language
 * @param query what was typed, without the slash
 * @param models models installed on the computer
 * @param taken names of the saved prompts, which hide a command with the same name
 * @returns lines for the menu, in the order of `commands`
 * @example matchCommands([{ id: 'new', name: 'nuova', hint: '…' }], 'nu', [], []) // one line
 */
export function matchCommands(commands: CommandText[], query: string, models: string[], taken: string[]): SlashItem[] {
  const [word = '', ...rest] = query.trim().toLocaleLowerCase('it').split(/\s+/)
  const argument = rest.join(' ')
  const hidden = new Set(taken.map((name) => name.toLocaleLowerCase('it')))
  const lines: SlashItem[] = []
  for (const command of commands) {
    if (hidden.has(command.name.toLocaleLowerCase('it'))) continue
    if (command.id === 'model' && word === command.name) {
      for (const model of models.filter((name) => name.toLocaleLowerCase('it').includes(argument))) {
        lines.push({
          id: `cmd:model:${model}`,
          nome: `/${command.name} ${model}`,
          testo: command.hint,
          command: { id: 'model', model }
        })
      }
      continue
    }
    if (rest.length || !command.name.startsWith(word)) continue
    lines.push({ id: `cmd:${command.id}`, nome: `/${command.name}`, testo: command.hint, command: { id: command.id } })
  }
  return lines
}
