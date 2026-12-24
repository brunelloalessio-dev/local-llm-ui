import { useState } from 'react'
import { dossierOf } from '../../../../shared/dossier'
import { homePage } from '../../../../shared/homePage'
import { useSheetData } from '../../app/sheetState'
import { useLanguage } from '../../language'
import { printPage } from '../common/printPage'
import { useDayName } from '../dossier/useDayName'

/**
 * Prints «Se non ci sono io» from the dossiers of all the projects. No props.
 *
 * @returns the button, and a line when there is nothing to print; nothing on another device, where the dossiers are not
 */
export function HomePageButton() {
  const { testi } = useLanguage()
  const words = testi.dossier.home
  const { state, settings } = useSheetData()
  const nameOf = useDayName()
  const [empty, setEmpty] = useState(false)
  const api = window.lume.dossier
  if (!api) return null

  /** Reads every dossier, then opens the print dialog. */
  async function print(): Promise<void> {
    const now = new Date()
    const projects = await Promise.all(
      settings.quaderni.map(async ({ id, nome }) => {
        const chats = state.conversations.filter((chat) => chat.quadernoId === id && !chat.repoId)
        return { name: nome, dossier: dossierOf(await api!.read(id), chats, now) }
      })
    )
    const page = homePage(projects, { testi, now, nameOf })
    setEmpty(!page)
    if (page) printPage(page)
  }

  return (
    <>
      <button type="button" className="btn btn-outline" onClick={() => void print().catch(() => setEmpty(true))}>
        {words.button}
      </button>
      {empty && (
        <p role="status" className="text-xs text-white/70">
          {words.empty}
        </p>
      )}
    </>
  )
}
