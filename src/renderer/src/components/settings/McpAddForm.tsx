import { useState, type KeyboardEvent } from 'react'
import { MCP_COMMAND_MAX, MCP_NAME_MAX } from '../../../../shared/limits'
import { useLanguage } from '../../language'
import { useMcpList } from './mcpList'

const FIELD = 'w-full rounded-lg border border-white/10 bg-black/20 px-3 py-2 text-sm'

/**
 * The two fields that add a program: a name and the command line.
 * ! It sits inside the settings form: Enter must add the program, not save the settings.
 *
 * @returns the fields and the button
 */
export function McpAddForm() {
  const words = useLanguage().testi.tools
  const { change } = useMcpList()
  const [name, setName] = useState('')
  const [command, setCommand] = useState('')
  const [adding, setAdding] = useState(false)

  /** Adds the program and empties the fields. */
  async function add() {
    if (adding) return
    // The answer comes once the program has started, which can take a minute: no second click.
    setAdding(true)
    const added = await change(() => window.lume.mcp!.add(name, command))
    setAdding(false)
    if (!added) return
    setName('')
    setCommand('')
  }

  /** Enter adds. */
  function onKeyDown(event: KeyboardEvent) {
    if (event.key !== 'Enter') return
    event.preventDefault()
    void add()
  }

  return (
    <div className="space-y-2 px-4 py-3">
      <input
        className={FIELD}
        aria-label={words.name}
        placeholder={`${words.name} (${words.namePlaceholder})`}
        maxLength={MCP_NAME_MAX}
        value={name}
        onChange={(event) => setName(event.target.value)}
        onKeyDown={onKeyDown}
      />
      <input
        className={`${FIELD} font-mono`}
        aria-label={words.command}
        placeholder={`${words.command} (npx -y …)`}
        maxLength={MCP_COMMAND_MAX}
        spellCheck={false}
        value={command}
        onChange={(event) => setCommand(event.target.value)}
        onKeyDown={onKeyDown}
      />
      <button
        type="button"
        disabled={adding}
        onClick={() => void add()}
        className="rounded-full border border-white/15 px-3 py-1.5 text-xs hover:bg-white/10 disabled:opacity-50"
      >
        {adding ? words.loading : words.add}
      </button>
    </div>
  )
}
