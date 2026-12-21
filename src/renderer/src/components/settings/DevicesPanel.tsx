import type { DevicePermissions } from '../../../../shared/devices'
import { useLanguage } from '../../language'
import { PairingCode } from './PairingCode'
import { SettingsBlock } from './SettingsBlock'
import { SettingsGroup } from './SettingsGroup'
import { useSettingsForm } from './settingsState'
import { Switch } from './Switch'
import { Toggle } from './Toggle'
import { useDevices } from './useDevices'

/**
 * «Paired computers» (proposal A of 22/12/2026): who has a key, the code that adds one, and what they may change from
 * there, all off to begin with. No props. ! Only in the window of the server.
 *
 * @returns the group
 */
export function DevicesPanel() {
  const words = useLanguage().testi.devices
  const { form, toggle } = useSettingsForm()
  const { list, screen, left, add, stop, remove } = useDevices()
  const day = (at: number) => new Date(at).toLocaleDateString(words.locale, { day: 'numeric', month: 'short' })
  const permissions = form.devicePermissions
  /** A switch of one permission. */
  const allow = (name: keyof DevicePermissions) => (
    <Toggle name={words[name].name} note={words[name].note}>
      <Switch
        checked={permissions?.[name] ?? false}
        onChange={(on) => toggle('devicePermissions', { ...permissions, [name]: on })}
      />
    </Toggle>
  )
  return (
    <SettingsBlock title={words.title}>
      <SettingsGroup>
        <div className="space-y-3 px-4 py-3">
          <p className="text-xs text-white/70">{words.note}</p>
          <ul className="divide-y divide-white/10">
            {list.map(({ id, name, created, lastUsed }) => (
              <li key={id} className="flex items-center justify-between gap-3 py-2 text-sm">
                <span className="min-w-0">
                  <span className="block truncate">{name}</span>
                  <span className="block text-xs text-white/70">
                    {words.since(day(created))} · {lastUsed ? words.used(day(lastUsed)) : words.never}
                  </span>
                </span>
                <button
                  type="button"
                  className="btn btn-outline"
                  aria-label={`${words.remove}: ${name}`}
                  onClick={() => void remove(id)}
                >
                  {words.remove}
                </button>
              </li>
            ))}
          </ul>
          {screen && 'code' in screen ? (
            <PairingCode screen={screen} left={left} onStop={stop} />
          ) : (
            <button type="button" className="btn btn-outline" onClick={() => void add()}>
              {words.add}
            </button>
          )}
          {screen && 'problem' in screen && <p className="text-xs text-red-300">{words.problems[screen.problem]}</p>}
        </div>
      </SettingsGroup>
      <SettingsGroup title={words.permissions}>
        {allow('connections')}
        {allow('services')}
        <p className="px-4 py-3 text-xs text-white/70">{words.onlyHere}</p>
      </SettingsGroup>
    </SettingsBlock>
  )
}
