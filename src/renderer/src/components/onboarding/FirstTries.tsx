import { useCallback, useEffect, useMemo, useState } from 'react'
import { Circle, CircleCheck } from 'lucide-react'
import { FIRST_TRIES, completedTries, type FirstTry, type FirstTryId } from '../../../../shared/firstTries'
import type { Conversation, Notebook, Settings } from '../../../../shared/types'
import { Sheet } from '../common/Sheet'
import { PhoneSetup } from '../phone/PhoneSetup'
import { useFirstTriesState } from './firstTriesState'
import { useLanguage } from '../../language'

// localStorage key of the first steps already done.
const STORAGE_KEY = 'lume-prove'
const GUIDE_URL = 'https://github.com/brunelloalessio-dev/local-llm-ui/blob/main/docs/guida.md'

/**
 * Reads which first steps were done on this device, keeping only ids that still exist.
 *
 * @returns the ids; empty if nothing readable was saved
 */
function rememberedTries(): FirstTryId[] {
  try {
    const stored = JSON.parse(localStorage.getItem(STORAGE_KEY) || '[]') as unknown
    return FIRST_TRIES.map((entry) => entry.id).filter((id) => Array.isArray(stored) && stored.includes(id))
  } catch {
    return []
  }
}

/**
 * Tracks the first steps. A step once done stays done, even when its chat expires or is deleted.
 *
 * @param conversations chats, used to detect what has been tried
 * @param notebooks notebooks, used for the same
 * @returns done: the ids done; markPhone: call it when a phone connects
 */
export function useFirstTries(conversations: Conversation[] | undefined, notebooks: Notebook[] | undefined) {
  const [kept, setKept] = useState(rememberedTries)
  const [seen, setSeen] = useState<FirstTryId[]>([])
  const fromChats = useMemo(() => completedTries(conversations || [], notebooks || []), [conversations, notebooks])

  useEffect(() => {
    // On the phone, opened from its icon, the phone step is done.
    if (window.lume?.kind === 'remote' && document.documentElement.classList.contains('pwa')) setSeen(['telefono'])
  }, [])

  const fresh = [...fromChats, ...seen].filter((id) => !kept.includes(id))
  // No dependency list: it runs after each render and stops once nothing is new.
  // oxlint-disable-next-line react-hooks/exhaustive-deps -- no list on purpose, see above
  useEffect(() => {
    if (!fresh.length) return
    const all = [...kept, ...new Set(fresh)]
    localStorage.setItem(STORAGE_KEY, JSON.stringify(all))
    setKept(all)
  })

  const markPhone = useCallback(() => setSeen((list) => (list.includes('telefono') ? list : [...list, 'telefono'])), [])
  return { done: new Set<FirstTryId>([...kept, ...fresh]), markPhone }
}

/**
 * The sheet with the first things to try, and which ones are done.
 * What is done and what the buttons do come from `useFirstTriesState`.
 *
 * @param props.settings current settings
 * @param props.onSettings saves a change to the settings
 * @returns the sheet
 */
export function FirstTries({
  settings,
  onSettings
}: {
  settings: Settings
  onSettings: (patch: Partial<Settings>) => void
}) {
  const { done, onPhoneConnected, onTry, onCheckSetup } = useFirstTriesState()
  const { lingua: language, testi: all } = useLanguage()
  const { tries: labels, setup } = all
  const [phoneOpen, setPhoneOpen] = useState(false)
  const count = FIRST_TRIES.filter((entry) => done.has(entry.id)).length

  const phoneDone = done.has('telefono')

  useEffect(() => {
    if (phoneDone || !window.lume.remoteInfo) return
    /** Asks the computer whether another device has been seen. */
    const read = () => void window.lume.remoteInfo?.().then((info) => info.visto && onPhoneConnected())
    read()
    const timer = window.setInterval(read, 3000)
    return () => window.clearInterval(timer)
  }, [phoneDone, onPhoneConnected])

  return (
    <div lang={language} className="contents">
      <Sheet title={labels.title} subtitle={labels.progress(count, FIRST_TRIES.length)}>
        <div className="h-1 rounded-full bg-white/10" aria-hidden="true">
          <div
            className="h-1 rounded-full bg-[#e7a33a] transition-[width]"
            style={{ width: `${(count / FIRST_TRIES.length) * 100}%` }}
          />
        </div>
        <ul className="mt-2">
          {FIRST_TRIES.map((item) => {
            const entry: FirstTry = { ...item, ...labels.list[item.id] }
            const isDone = done.has(entry.id)
            const isPhone = entry.id === 'telefono'
            return (
              <li key={entry.id} className="border-b border-white/10 py-3 last:border-0">
                <div className="flex items-center gap-3">
                  {isDone ? (
                    <CircleCheck
                      size={20}
                      strokeWidth={1.75}
                      className="shrink-0 text-emerald-400"
                      aria-label={labels.done}
                    />
                  ) : (
                    <Circle size={20} strokeWidth={1.75} className="shrink-0 text-white/35" aria-label={labels.todo} />
                  )}
                  <div className="min-w-0 flex-1">
                    <p className={`text-sm ${isDone ? 'text-white/50' : 'text-white/90'}`}>{entry.titolo}</p>
                    {!isDone && entry.id === 'quaderno' && (
                      <p className="text-xs leading-5 text-white/45">{entry.aiuto}</p>
                    )}
                  </div>
                  {(!isDone || isPhone) && (
                    <button
                      type="button"
                      className="shrink-0 rounded-full border border-white/20 px-3 py-1.5 text-xs text-white/80 hover:bg-white/10"
                      onClick={() => (isPhone ? setPhoneOpen((open) => !open) : onTry(entry))}
                    >
                      {isPhone ? (phoneOpen ? setup.closeSteps : labels.showSteps) : labels.run}
                    </button>
                  )}
                </div>
                {isPhone && phoneOpen && (
                  <div className="mt-3 pl-8">
                    <PhoneSetup settings={settings} onSettings={onSettings} />
                  </div>
                )}
              </li>
            )
          })}
        </ul>
        <p className="mt-3 text-xs leading-5 text-white/50">{labels.how}</p>
        <div className="mt-3 flex flex-wrap gap-x-4 gap-y-1 text-xs text-white/70">
          {onCheckSetup && (
            <button type="button" className="underline decoration-white/25 underline-offset-2" onClick={onCheckSetup}>
              {labels.checkSetup}
            </button>
          )}
          <button
            type="button"
            className="underline decoration-white/25 underline-offset-2"
            onClick={() => void window.lume.openExternal(GUIDE_URL)}
          >
            {labels.guide}
          </button>
        </div>
      </Sheet>
    </div>
  )
}
