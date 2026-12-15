/**
 * Replay of one meeting, shared by the sheet and its rows.
 */
import { createContext, useContext } from 'react'
import type { MeetingLine } from '../../../../shared/meetings'

/** What a row needs to play its recording. */
export type MeetingPlayback = {
  /** `messageId:index` of the recording that is playing, or empty. */
  current: string
  /** Starts or stops that meeting. `gone` when the file is missing, `failed` when it will not play. */
  play: (line: MeetingLine) => Promise<'ok' | 'gone' | 'failed'>
}

export const MeetingPlayContext = createContext<MeetingPlayback | null>(null)

/** @returns the playback of the open sheet */
export function useMeetingPlayback(): MeetingPlayback {
  const playback = useContext(MeetingPlayContext)
  if (!playback) throw new Error('Meeting playback is only available inside the sheet')
  return playback
}
