// The recording of a meeting as the composer shares it: the button, the bar and the composer read the same state.
import { createContext } from 'react'
import { useProvided } from '../chat/conversation'
import type { useMeeting } from './useMeeting'

export const MeetingContext = createContext<ReturnType<typeof useMeeting> | null>(null)

/** @returns the recording of a meeting: its phase, its seconds and the commands */
export const useMeetingState = () => useProvided(MeetingContext)
