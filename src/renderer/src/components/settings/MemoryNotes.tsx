import { Field } from './Field'
import { SettingsGroup } from './SettingsGroup'
import { baseNotebook } from '../../../../shared/notebooks'
import { useLanguage } from '../../language'
import { CharacterCount } from './CharacterCount'
import { useSettingsForm } from './settingsState'

/**
 * The three texts of the base notebook: what to remember, how to answer, which sites to prefer.
 * No props: it edits the notebook in the settings form.
 *
 * @returns the group of fields, or nothing when there is no base notebook
 */
export function MemoryNotes() {
  const { form, editNotebook } = useSettingsForm()
  const t = useLanguage().testi.impostazioni.memoria
  const notebook = baseNotebook(form.quaderni)
  if (!notebook) return null

  return (
    <SettingsGroup>
      <Field
        label={
          <>
            {t.ricorda}
            <CharacterCount text={notebook.nota} max={20000} />
          </>
        }
      >
        <textarea
          value={notebook.nota}
          onChange={(event) => editNotebook({ nota: event.target.value })}
          rows={6}
          maxLength={20000}
          placeholder={t.ricordaEsempio}
          className="field min-h-28 resize-y"
        />
      </Field>
      <Field
        label={
          <>
            {t.rispondi}
            <CharacterCount text={notebook.consegna || ''} max={8000} />
          </>
        }
      >
        <textarea
          value={notebook.consegna || ''}
          onChange={(event) => editNotebook({ consegna: event.target.value })}
          rows={3}
          maxLength={8000}
          placeholder={t.rispondiEsempio}
          className="field min-h-20 resize-y"
        />
      </Field>
      <Field
        label={
          <>
            {t.siti}
            <CharacterCount text={notebook.fonti || ''} max={2000} />
          </>
        }
      >
        <textarea
          value={notebook.fonti || ''}
          onChange={(event) => editNotebook({ fonti: event.target.value })}
          rows={3}
          maxLength={2000}
          placeholder={t.sitiEsempio}
          className="field min-h-20 resize-y"
        />
      </Field>
    </SettingsGroup>
  )
}
