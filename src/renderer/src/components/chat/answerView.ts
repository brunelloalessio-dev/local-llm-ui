import { createContext } from 'react'
import { useProvided } from './conversation'
import { useAnswerView } from './useAnswerView'

/** What the pieces of an answer share. */
export const AnswerViewContext = createContext<ReturnType<typeof useAnswerView> | null>(null)

/** @returns the answer on screen and the state of its buttons */
export const useAnswer = () => useProvided(AnswerViewContext)
