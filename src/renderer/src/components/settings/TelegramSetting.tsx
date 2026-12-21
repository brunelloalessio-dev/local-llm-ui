import { useLanguage } from '../../language'
import { Field } from './Field'
import { SettingsGroup } from './SettingsGroup'
import { Switch } from './Switch'
import { Toggle } from './Toggle'
import { isOnServer, useSettingsForm } from './settingsState'

/**
 * The Telegram bot: the switch, the token (it stays on this computer, like the API key) and the ids
 * allowed to write. No props: it edits the settings form. ! Shown only on the computer that
 * acts as server, and on a paired one with the permission.
 *
 * @returns the group
 */
export function TelegramSetting() {
  const { form, set, toggle } = useSettingsForm()
  const t = useLanguage().testi.telegram.settings
  const { keepsSecret } = useLanguage().testi.impostazioni.server

  return (
    <SettingsGroup>
      <Toggle name={t.title} note={t.text}>
        <Switch checked={form.telegramOn} onChange={(on) => toggle('telegramOn', on)} />
      </Toggle>
      {form.telegramOn && (
        <>
          <Field label={t.tokenLabel} hint={t.tokenNote}>
            <input
              type="password"
              value={form.telegramToken}
              onChange={(event) => set('telegramToken', event.target.value)}
              className="field"
              spellCheck={false}
              autoComplete="off"
              placeholder={isOnServer() ? undefined : keepsSecret}
            />
          </Field>
          <Field label={t.usersLabel} hint={t.usersNote}>
            <input
              value={form.telegramUsers}
              onChange={(event) => set('telegramUsers', event.target.value)}
              className="field"
              spellCheck={false}
              autoComplete="off"
              placeholder={t.usersPlaceholder}
            />
          </Field>
          <Toggle name={t.resultsTitle} note={t.resultsNote}>
            <Switch checked={form.telegramAutomations} onChange={(on) => toggle('telegramAutomations', on)} />
          </Toggle>
          <p className="px-4 pb-3 text-xs leading-5 text-amber-100/80">{t.privacy}</p>
        </>
      )}
    </SettingsGroup>
  )
}
