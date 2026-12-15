import { Mic, Volume2 } from 'lucide-react'
import { useLanguage } from '../../language'
import { useMeetingState } from './meetingState'

/**
 * The bar above the message while a meeting is recorded and then transcribed: a red dot, the time, what is heard,
 * where the sound stays, and the buttons to stop or throw it away.
 *
 * No props: it reads the recording from the composer.
 *
 * @returns the bar, or nothing while there is no recording
 */
export function MeetingBar() {
  const words = useLanguage().testi.meeting
  const { phase, seconds, computer, stop: onStop, cancel: onCancel } = useMeetingState()
  if (phase === 'idle') return null
  const time = `${Math.floor(seconds / 60)}:${String(seconds % 60).padStart(2, '0')}`
  return (
    <div role="status" className="mx-1 mb-1 flex items-center gap-2 rounded-2xl bg-white/[0.06] px-3 py-2 text-sm">
      {phase === 'recording' ? (
        <>
          <span className="size-2 shrink-0 animate-pulse rounded-full bg-red-300" aria-hidden="true" />
          <span className="tabular-nums">{words.recording(time)}</span>
          {/* What goes into the recording: the microphone, and the computer's sound when it came. */}
          <span
            role="img"
            aria-label={computer ? words.sources.both : words.sources.microphone}
            className="flex shrink-0 items-center gap-1"
          >
            <Mic size={14} aria-hidden="true" />
            {computer && <Volume2 size={14} aria-hidden="true" />}
          </span>
          <span className="hidden min-w-0 flex-1 truncate text-xs text-white/70 md:block">{words.only}</span>
          <span className="flex-1 md:hidden" />
          <button type="button" onClick={onCancel} className="btn btn-ghost">
            {words.cancel}
          </button>
          <button type="button" onClick={onStop} className="btn btn-solid">
            {words.stop}
          </button>
        </>
      ) : (
        <span className="text-white/70">{words.transcribing}</span>
      )}
    </div>
  )
}
