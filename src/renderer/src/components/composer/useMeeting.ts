import { useEffect, useRef, useState } from 'react'
import { useLanguage } from '../../language'
import { startRecording, type Recording } from '../../meetingRecorder'

/** What the recording of a meeting is doing. */
export type MeetingPhase = 'idle' | 'recording' | 'transcribing'

/**
 * The state of the recording of a meeting from the microphone. When it stops, the recording goes to
 * `onFile`, which attaches it like any recording: the Mac turns it into text and the message gets
 * its summary request.
 *
 * @param onFile - takes the recorded file; may take time (it is the transcription)
 * @param onProblem - shows why it did not work
 * @returns the phase, the seconds recorded, and the commands
 */
export function useMeeting(onFile: (file: File) => Promise<void>, onProblem: (problem: string) => void) {
  const words = useLanguage().testi.meeting
  const [phase, setPhase] = useState<MeetingPhase>('idle')
  const [seconds, setSeconds] = useState(0)
  const recording = useRef<Recording | null>(null)
  const mounted = useRef(true)
  const starting = useRef(false)

  // The seconds run only while recording.
  useEffect(() => {
    if (phase !== 'recording') return
    const id = window.setInterval(() => setSeconds((value) => value + 1), 1000)
    return () => window.clearInterval(id)
  }, [phase])

  // Leaving the screen switches the microphone off.
  useEffect(() => {
    mounted.current = true
    return () => {
      mounted.current = false
      recording.current?.cancel()
    }
  }, [])

  /** Ends the recording and hands the file over. */
  async function stop(reason = '') {
    const current = recording.current
    if (!current) return
    recording.current = null
    setPhase('transcribing')
    const stamp = new Date().toISOString().slice(0, 16).replace('T', ' ').replace(':', '.')
    try {
      await onFile(new File([current.stop()], words.fileName(stamp), { type: 'audio/wav' }))
      if (reason) onProblem(reason)
    } catch {
      onProblem(words.failed)
    } finally {
      setPhase('idle')
    }
  }

  /** Starts recording, or says why it cannot. */
  async function start() {
    if (starting.current || recording.current) return
    starting.current = true
    onProblem('')
    try {
      const started = await startRecording(() => void stop(words.tooLong))
      // The screen closed while the microphone was being asked for.
      if (!mounted.current) return started.cancel()
      recording.current = started
      setSeconds(0)
      setPhase('recording')
    } catch (error) {
      const denied = error instanceof DOMException && ['NotAllowedError', 'SecurityError'].includes(error.name)
      onProblem(denied ? words.denied : words.failed)
    } finally {
      starting.current = false
    }
  }

  /** Ends the recording and throws it away. */
  function cancel() {
    recording.current?.cancel()
    recording.current = null
    setPhase('idle')
  }

  return { phase, seconds, start, stop: () => void stop(), cancel }
}
