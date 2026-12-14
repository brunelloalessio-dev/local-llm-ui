import { Search } from 'lucide-react'
import { useLanguage } from '../../language'
import { useSettingsFrame } from './settingsFrame'

/**
 * The search field at the top of Settings. Typing shows, from every tab, only the settings that
 * contain the words. With no props.
 *
 * ! Enter must not reach the form: it would save the settings.
 *
 * @returns the field
 */
export function SettingsSearch() {
  const t = useLanguage().testi.impostazioni.cerca
  const { query, setQuery } = useSettingsFrame()
  return (
    <div className="relative">
      <Search size={16} aria-hidden="true" className="pointer-events-none absolute left-3 top-1/2 -translate-y-1/2" />
      <input
        type="search"
        value={query}
        aria-label={t.campo}
        placeholder={t.segnaposto}
        autoComplete="off"
        spellCheck={false}
        onChange={(event) => setQuery(event.target.value)}
        data-escape-clears=""
        onKeyDown={(event) => {
          if (event.key === 'Enter') event.preventDefault()
          // The sheet stays open while there is text (see `Modal`): the first Escape only empties the field.
          if (event.key === 'Escape' && query) setQuery('')
        }}
        className="field !pl-9"
      />
    </div>
  )
}
