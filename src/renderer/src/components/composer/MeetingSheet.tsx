import { useEffect, useRef, useState } from 'react'
import { meetingsFrom, type MeetingLine } from '../../../../shared/meetings'
import { useLanguage } from '../../language'
import { Sheet } from '../common/Sheet'
import { MeetingPlayContext } from './meetingPlayback'
import { MeetingRow } from './MeetingRow'

/**
 * The meetings recorded from this window: date, text and replay.
 * Replay reads the file the message already points at.
 *
 * @returns the sheet
 */
export function MeetingSheet() {
  const { testi } = useLanguage()
  const words = testi.meeting
  const [lines, setLines] = useState<MeetingLine[] | null>(null)
  const [current, setCurrent] = useState('')
  const audio = useRef<HTMLAudioElement | null>(null)
  const link = useRef('')

  useEffect(() => {
    let gone = false
    void window.lume
      .getState()
      .then((state) => {
        if (!gone) setLines(meetingsFrom(state.conversations))
      })
      .catch(() => {
        if (!gone) setLines([])
      })
    return () => {
      gone = true
      audio.current?.pause()
      if (link.current) URL.revokeObjectURL(link.current)
    }
  }, [])

  /**
   * Plays a meeting, or stops it if it is already playing.
   *
   * @param line - the row
   * @returns `gone` when the recording is no longer there, `failed` when it will not play
   */
  async function play(line: MeetingLine): Promise<'ok' | 'gone' | 'failed'> {
    const key = `${line.messageId}:${line.index}`
    if (current === key) {
      audio.current?.pause()
      setCurrent('')
      return 'ok'
    }
    audio.current?.pause()
    if (link.current) URL.revokeObjectURL(link.current)
    const bytes = await window.lume.meetings?.read(line.chatId, line.messageId, line.index)
    if (!bytes?.byteLength) return 'gone'
    const url = URL.createObjectURL(new Blob([new Uint8Array(bytes)], { type: 'audio/wav' }))
    link.current = url
    const next = new Audio(url)
    next.onended = () => setCurrent('')
    audio.current = next
    try {
      await next.play()
    } catch {
      URL.revokeObjectURL(url)
      link.current = ''
      return 'failed'
    }
    setCurrent(key)
    return 'ok'
  }

  return (
    <MeetingPlayContext.Provider value={{ current, play }}>
      <Sheet title={words.listTitle} subtitle={words.listSubtitle}>
        <div className="space-y-3 text-sm">
          {!lines && <p className="text-white/70">{words.loading}</p>}
          {lines && lines.length === 0 && <p className="text-white/70">{words.empty}</p>}
          {lines && lines.length > 0 && (
            <ul className="space-y-3">
              {lines.map((line) => (
                <MeetingRow key={`${line.chatId}:${line.messageId}:${line.index}`} line={line} />
              ))}
            </ul>
          )}
        </div>
      </Sheet>
    </MeetingPlayContext.Provider>
  )
}
