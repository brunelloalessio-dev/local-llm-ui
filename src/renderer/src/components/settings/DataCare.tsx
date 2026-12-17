import { useEffect, useState } from 'react'
import { useLanguage } from '../../language'
import { sizeLabel } from '../../../../shared/health'
import { formatSize } from '../../../../shared/modelSize'
import { SettingRow } from './SettingRow'
import { SettingsGroup } from './SettingsGroup'

/**
 * Two small chores in Settings › Data: freeing the space of Fioca's temporary leftovers and
 * rebuilding the search index. Only in the computer's window, which owns the disk. No props.
 *
 * @returns the group, or nothing on the phone
 */
export function DataCare() {
  const { lingua, testi } = useLanguage()
  const words = testi.dataCare
  const decimal = lingua === 'it' ? ',' : '.'
  const clean = window.lume.cleanTemp
  const rebuild = window.lume.rebuildSearchIndex
  const [space, setSpace] = useState('')
  const [found, setFound] = useState(0)
  const [indexNote, setIndexNote] = useState('')
  const [disk, setDisk] = useState('')

  useEffect(() => {
    if (!clean) return
    void clean.scan().then((report) => {
      setFound(report.files)
      setSpace(report.files ? words.spaceFound(sizeLabel(report.bytes), report.files) : words.spaceNothing)
    })
  }, [clean, words])

  useEffect(() => {
    void window.lume.diskSpace?.().then(({ free, low }) => {
      if (free === null) setDisk(words.diskUnknown)
      else setDisk(low ? words.diskLow(formatSize(free, decimal)) : words.diskFree(formatSize(free, decimal)))
    })
  }, [words, decimal])

  if (!clean || !rebuild) return null

  /** Removes the leftovers and says how much space came back. */
  async function free() {
    const report = await clean?.clean()
    if (!report) return
    setFound(0)
    setSpace(words.spaceDone(sizeLabel(report.bytes)))
  }

  /** Forgets the index and says whether it could. */
  async function remake() {
    setIndexNote((await rebuild?.()) ? words.indexDone : words.indexBusy)
  }

  return (
    <SettingsGroup>
      {disk ? (
        <SettingRow name={words.diskTitle} note={`${words.diskNote} ${disk}`}>
          {null}
        </SettingRow>
      ) : null}
      <SettingRow name={words.spaceTitle} note={space ? `${words.spaceNote} ${space}` : words.spaceNote}>
        <button type="button" disabled={found === 0} onClick={() => void free()} className="btn btn-outline">
          {words.spaceButton}
        </button>
      </SettingRow>
      <SettingRow name={words.indexTitle} note={indexNote ? `${words.indexNote} ${indexNote}` : words.indexNote}>
        <button type="button" onClick={() => void remake()} className="btn btn-outline">
          {words.indexButton}
        </button>
      </SettingRow>
    </SettingsGroup>
  )
}
