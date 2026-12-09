import { projectsOf } from '../../../../shared/notebooks'
import { MODES, type Mode } from '../../../../shared/types'
import { Select } from '../common/Select'
import { ChoiceField } from './ChoiceField'
import { useAutomationSheetState } from './automationSheet'

/**
 * How the automation answers, which project it uses and whether it searches the web.
 *
 * @returns the choices
 */
export function AutomationChoices() {
  const { draft, texts, modi, notebooks, update } = useAutomationSheetState()
  if (!draft) return null
  const projects = projectsOf(notebooks)
  return (
    <>
      <ChoiceField label={texts.answerKind}>
        <Select
          value={draft.mode}
          onChange={(id) => update('mode', id as Mode)}
          options={MODES.map(({ id }): [string, string] => [id, modi[id].nome])}
        />
      </ChoiceField>
      {projects.length > 0 && (
        <ChoiceField label={texts.project}>
          <Select
            value={projects.some((project) => project.id === draft.quadernoId) ? draft.quadernoId : ''}
            onChange={(id) => update('quadernoId', id)}
            options={[
              ['', texts.noProject],
              ...projects.map((project): [string, string] => [project.id, project.nome])
            ]}
          />
        </ChoiceField>
      )}
      <label className="flex items-center gap-2 text-white/80">
        <input
          type="checkbox"
          checked={draft.webSearch}
          onChange={(event) => update('webSearch', event.target.checked)}
        />
        {texts.web}
      </label>
    </>
  )
}
