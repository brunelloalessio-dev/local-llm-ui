import { useEffect, useRef, useState } from 'react'
import { useLanguage } from '../../language'
import { meetingStamp } from '../../../../shared/meetings'
import { startRecording, type Recording } from '../../meetingRecorder'

/** What the recording of a meeting is doing. */
export type MeetingPhase = 'idle' | 'recording' | 'transcribing'

/** Where the last choice of the meeting menu is kept, on this device. */
const SOURCE_KEY = 'lume-meeting-computer'

/** Whether the last meeting also recorded the computer's sound: the menu starts from it. */
function lastChoice(): boolean {
  try {
    return localStorage.getItem(SOURCE_KEY) === '1'
  } catch {
    return false
  }
}

/**
 * The state of the recording of a meeting, from the microphone and, if chosen, the computer's sound. When it stops, the recording goes to
 * `onFile`, which attaches it like any recording: the Mac turns it into text and the message gets
 * its summary request.
 *
 * @param onFile - takes the recorded file; may take time (it is the transcription)
 * @param onProblem - shows why it did not work
 * @returns the phase, the seconds recorded, whether the computer's sound is in it, the last choice, and the commands
 */
export function useMeeting(
  onFile: (file: File, savedPath?: string) => Promise<void>,
  onProblem: (problem: string) => void
) {
  const words = useLanguage().testi.meeting
  const [phase, setPhase] = useState<MeetingPhase>('idle')
  const [seconds, setSeconds] = useState(0)
  // What the recording in progress holds, and what the menu offers first next time.
  const [computer, setComputer] = useState(false)
  const [preferred, setPreferred] = useState(lastChoice)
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
    const stamp = meetingStamp(new Date())
    try {
      const blob = current.stop()
      const bytes = new Uint8Array(await blob.arrayBuffer())
      // A recording that cannot be kept (full disk) must not lose the meeting: its words still arrive.
      const saved = (await window.lume.meetings?.keep(bytes).catch(() => '')) || ''
      await onFile(new File([bytes], words.fileName(stamp), { type: 'audio/wav' }), saved)
      if (reason) onProblem(reason)
    } catch {
      onProblem(words.failed)
    } finally {
      setPhase('idle')
    }
  }

  /**
   * Starts recording, or says why it cannot. Without the computer's sound it records the microphone alone.
   *
   * @param withComputer - also record what the computer plays
   */
  async function start(withComputer = false) {
    if (starting.current || recording.current) return
    starting.current = true
    onProblem('')
    setPreferred(withComputer)
    try {
      localStorage.setItem(SOURCE_KEY, withComputer ? '1' : '0')
    } catch {
      // A page that cannot keep it starts from the microphone next time.
    }
    try {
      const started = await startRecording(() => void stop(words.tooLong), withComputer)
      // The screen closed while the microphone was being asked for.
      if (!mounted.current) return started.recording.cancel()
      recording.current = started.recording
      setComputer(started.computer === 'ok')
      // * The meeting has begun: it goes on with the microphone, and the person learns why the call is missing.
      if (started.computer === 'denied') onProblem(words.computerDenied)
      else if (started.computer === 'unsupported' || started.computer === 'failed') onProblem(words.computerMissing)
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

  return { phase, seconds, computer, preferred, start, stop: () => void stop(), cancel }
}
