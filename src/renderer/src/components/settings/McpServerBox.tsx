import type { McpServerView } from '../../../../shared/mcp'
import { useLanguage } from '../../language'
import { useMcpList } from './mcpList'
import { Switch } from './Switch'
import { Toggle } from './Toggle'

/**
 * One program: its name and command, a way to remove it, and a switch for each function.
 *
 * @param props.server the program, as the computer reported it
 * @returns the block
 */
export function McpServerBox({ server }: { server: McpServerView }) {
  const words = useLanguage().testi.tools
  const { change } = useMcpList()
  const api = window.lume.mcp!

  return (
    <div className="py-1">
      <div className="flex items-start justify-between gap-3 px-4 py-2">
        <div className="min-w-0">
          <span className="block font-medium">{server.name}</span>
          <span className="block break-all text-xs text-white/70">{[server.command, ...server.args].join(' ')}</span>
        </div>
        <button
          type="button"
          className="min-h-9 py-1 shrink-0 rounded-lg px-2 text-sm hover:bg-white/10"
          onClick={() => void change(() => api.remove(server.id))}
        >
          {words.remove}
        </button>
      </div>
      {server.error && <p className="px-4 pb-2 text-xs text-red-300">{server.error}</p>}
      {!server.error && server.available.length === 0 && (
        <p className="px-4 pb-2 text-xs text-white/70">{words.nothing}</p>
      )}
      {server.available.map((tool) => (
        <Toggle key={tool.name} name={tool.name} note={tool.description}>
          <Switch
            checked={server.tools.includes(tool.name)}
            onChange={(on) => void change(() => api.setTool(server.id, tool.name, on))}
          />
        </Toggle>
      ))}
    </div>
  )
}
