import { useState } from 'react'
import type { McpImportOffer } from '../../../../shared/mcp'
import { useLanguage } from '../../language'
import { McpImportSheet } from './McpImportSheet'

/**
 * The «Import from Claude Desktop or Cursor…» button of the Tools tab. It asks the computer to read the
 * configuration file and opens the window with what it found.
 * ! It sits inside the settings form: the button is `type="button"` so it never saves the settings.
 *
 * @returns the button, and the window while there is something to show
 */
export function McpImport() {
  const words = useLanguage().testi.tools
  const [offer, setOffer] = useState<McpImportOffer | null>(null)
  const [busy, setBusy] = useState(false)

  /** Reads the file; a cancelled dialog shows nothing. */
  async function scan() {
    setBusy(true)
    let found: McpImportOffer
    try {
      found = await window.lume.mcp!.importScan()
    } finally {
      setBusy(false)
    }
    if (found.from || found.found.length || found.skipped.length) setOffer(found)
  }

  return (
    <div className="px-4 pb-3">
      <button type="button" disabled={busy} className="btn btn-ghost" onClick={() => void scan()}>
        {busy ? words.loading : words.importButton}
      </button>
      {offer && <McpImportSheet offer={offer} onClose={() => setOffer(null)} />}
    </div>
  )
}
