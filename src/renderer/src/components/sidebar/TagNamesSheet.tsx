import { useState } from 'react'
import { CHAT_TAGS } from '../../../../shared/chatTag'
import { TAG_NAME_MAX } from '../../../../shared/limits'
import { useSheetActions, useSheetData } from '../../app/sheetState'
import { useLanguage } from '../../language'
import { useCloseSheet } from '../common/closeSheet'
import { Sheet } from '../common/Sheet'
import { TAG_DOT } from './tagStyles'

/**
 * The names of the colours of the chats, one field each. An empty one goes back to the name of the colour. No props.
 *
 * @returns the sheet
 */
export function TagNamesSheet() {
  const words = useLanguage().testi.barra
  const { settings } = useSheetData()
  const { applySettings } = useSheetActions()
  const close = useCloseSheet()
  const [names, setNames] = useState(settings.tagNames ?? {})
  return (
    <Sheet title={words.nomiTitolo} subtitle={words.nomiNota}>
      <form
        className="space-y-2"
        onSubmit={(event) => {
          event.preventDefault()
          void applySettings({ tagNames: names })
          close()
        }}
      >
        {CHAT_TAGS.map((tag) => (
          <label key={tag} className="flex items-center gap-3">
            <span className={`h-3 w-3 shrink-0 rounded-full ${TAG_DOT[tag]}`} aria-hidden="true" />
            <input
              className="field min-w-0 flex-1"
              aria-label={words.colori[tag]}
              placeholder={words.colori[tag]}
              maxLength={TAG_NAME_MAX}
              value={names[tag] ?? ''}
              onChange={(event) => setNames({ ...names, [tag]: event.target.value })}
            />
          </label>
        ))}
        <button type="submit" className="btn btn-solid btn-lg mt-2 w-full">
          {words.nomiSalva}
        </button>
      </form>
    </Sheet>
  )
}
