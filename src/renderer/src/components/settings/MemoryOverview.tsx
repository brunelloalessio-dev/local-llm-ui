import { changeLine, forgetAll, rememberedByProject } from '../../../../shared/memoryOverview'
import { useLanguage } from '../../language'
import { MemoryLineRow } from './MemoryLineRow'
import { isOnServer, useSettingsForm } from './settingsState'

/**
 * «What Fioca knows about you»: every line of the «things to remember» note of every project. On the
 * computer each line is corrected or taken away, and «Remove all» asks first; from the phone it is
 * only read. Changes stay in the form until Save, like the rest of the Settings. No props.
 *
 * @returns the list, or the line saying there is nothing
 */
export function MemoryOverview() {
  const { form, set } = useSettingsForm()
  const t = useLanguage().testi.impostazioni.memoria
  const projects = rememberedByProject(form.quaderni)
  const editable = isOnServer()

  /**
   * Rewrites or takes away one line of one project.
   *
   * @param id - the project
   * @param line - the line as it is
   * @param next - the new text, empty to take it away
   */
  function change(id: string, line: string, next: string) {
    set(
      'quaderni',
      form.quaderni.map((project) =>
        project.id === id ? { ...project, nota: changeLine(project.nota, line, next) } : project
      )
    )
  }

  if (!projects.length) return <p className="px-1 text-xs leading-5 text-white/70">{t.tuttoNiente}</p>
  return (
    <div className="space-y-3 px-1">
      <p className="text-xs leading-5 text-white/70">{editable ? t.tutto : t.tuttoSoloLettura}</p>
      {projects.map((project) => (
        <section key={project.id}>
          {projects.length > 1 && <h4 className="text-xs text-white/70">{project.name}</h4>}
          <ul>
            {project.lines.map((line, index) => (
              <MemoryLineRow key={`${index}-${line}`} line={line} onChange={(next) => change(project.id, line, next)} />
            ))}
          </ul>
        </section>
      ))}
      {editable && (
        <button
          type="button"
          className="btn btn-outline"
          onClick={() => {
            if (window.confirm(t.togliTuttoConferma)) set('quaderni', forgetAll(form.quaderni))
          }}
        >
          {t.togliTutto}
        </button>
      )}
    </div>
  )
}
