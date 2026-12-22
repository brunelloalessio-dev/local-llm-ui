import { useEffect, useRef, useState } from 'react'
import { useOpenChat } from '../chat/conversation'
import type { AttachmentPlace } from './DocumentViewer'

/**
 * Plays the recording of a meeting from a point. The file is read at the first click, and only in the window.
 *
 * @param place - the meeting
 * @returns the sound, whether it is there, the second being heard (null when it is still), what went wrong, `toggle` to
 * start from a second or stop, and `follow`, which the sound calls as it goes
 */
export function useSpokenPlayer({ messageId, index }: AttachmentPlace) {
  const chatId = useOpenChat().conversation?.id ?? ''
  const audio = useRef<HTMLAudioElement>(null)
  const address = useRef('')
  const closed = useRef(false)
  /** The reading of the file: two quick clicks wait for the same one. */
  const reading = useRef<Promise<Uint8Array | null | undefined> | null>(null)
  const [ready, setReady] = useState(false)
  const [second, setSecond] = useState<number | null>(null)
  const [problem, setProblem] = useState<'' | 'gone' | 'failed'>('')
  // The address of the sound holds it in memory until it is given back.
  useEffect(() => {
    closed.current = false
    return () => {
      closed.current = true
      if (address.current) URL.revokeObjectURL(address.current)
      address.current = ''
    }
  }, [])

  /** Starts from a second; with `stop` it goes still. */
  async function toggle(from: number, stop: boolean) {
    const player = audio.current
    if (!player) return
    if (stop && !player.paused) return player.pause()
    setProblem('')
    try {
      reading.current ??= window.lume.meetings?.read(chatId, messageId, index) ?? Promise.resolve(null)
      const bytes = await reading.current
      // ! Closed while it was being read: a sound out of the page could not be stopped any more.
      if (closed.current) return
      if (!bytes) {
        reading.current = null
        return setProblem('gone')
      }
      if (!address.current) {
        address.current = URL.createObjectURL(new Blob([bytes as BlobPart], { type: 'audio/wav' }))
        // ! By hand, not as a prop: React would set it once more after this, and the sound would go back still.
        player.src = address.current
        setReady(true)
      }
      player.currentTime = from
      setSecond(from)
      await player.play()
    } catch (error) {
      // Another sentence was clicked before this one began: the new one is playing.
      if (!(error instanceof DOMException && error.name === 'AbortError')) setProblem('failed')
    }
  }

  return {
    audio,
    ready,
    second,
    problem,
    toggle,
    follow: () => setSecond(audio.current && !audio.current.paused ? audio.current.currentTime : null)
  }
}
