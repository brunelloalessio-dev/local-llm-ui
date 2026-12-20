import { useEffect, useState } from 'react'
import { useLanguage } from '../../language'
import { useSheetData } from '../../app/sheetState'
import { ChoiceNameContext } from '../common/choiceName'
import { Select } from '../common/Select'

/**
 * The model new chats of a project start with, in the project sheet: the usual one or an installed one.
 *
 * @param props.value the chosen model, empty for the usual one
 * @param props.onChange the choice made
 * @param props.hint the line under the field; the project one when missing
 * @returns the field with its hint
 */
export function ProjectModelField({
  value,
  onChange,
  hint
}: {
  value: string
  onChange: (model: string) => void
  hint?: string
}) {
  const texts = useLanguage().testi.projects
  const { settings } = useSheetData()
  const [models, setModels] = useState<string[]>([])
  useEffect(() => {
    let alive = true
    void window.lume
      .ollamaStatus()
      .then((status) => alive && setModels(status.models))
      .catch(() => undefined)
    return () => {
      alive = false
    }
  }, [])
  // A model no longer installed stays in the list, so the sheet still says what is saved.
  const listed = value && !models.includes(value) ? [value, ...models] : models
  return (
    <div className="block">
      <span className="mb-1 block text-xs text-white/70">{texts.model}</span>
      <ChoiceNameContext.Provider value={{ label: texts.model, wide: true }}>
        <Select
          value={value}
          onChange={onChange}
          options={[
            ['', texts.modelDefault(settings.defaultModel)],
            ...listed.map((name): [string, string] => [name, name])
          ]}
        />
      </ChoiceNameContext.Provider>
      <span className="mt-1 block text-xs text-white/70">{hint ?? texts.modelHint}</span>
    </div>
  )
}
