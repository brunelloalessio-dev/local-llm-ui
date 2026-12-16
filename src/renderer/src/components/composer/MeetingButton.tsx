import * as DropdownMenu from '@radix-ui/react-dropdown-menu'
import { AudioLines, Check, List, Mic, Volume2 } from 'lucide-react'
import { showMeetings } from './meetingListStore'
import { useLanguage } from '../../language'
import { useOpenChat } from '../chat/conversation'
import { flagLook } from './flagLook'
import { Hint } from '../common/Hint'
import { useMeetingState } from './meetingState'

/**
 * The button that starts recording a meeting, beside the microphone. It exists only in the
 * computer's window, where the recording can be turned into text. It always opens a menu: the
 * microphone, and, where the computer can give its own sound (Mac and Windows), the microphone with
 * that sound; the last choice is ticked. The same menu opens the list of meetings already recorded.
 *
 * No props: it reads the recording from the composer.
 *
 * @returns the button with its tooltip, or nothing where it cannot work
 */
export function MeetingButton() {
  const words = useLanguage().testi.meeting
  const { phase, start, preferred } = useMeetingState()
  const { busy } = useOpenChat()
  if (window.lume.kind === 'remote' || !window.lume.transcribeAudio || !navigator.mediaDevices) return null
  const disabled = busy || phase !== 'idle'
  const icon = <AudioLines size={16} strokeWidth={1.75} />
  const choices = window.lume.computerAudio
    ? [
        { computer: false, label: words.microphoneOnly, Icon: Mic },
        { computer: true, label: words.withComputer, Icon: Volume2 }
      ]
    : [{ computer: false, label: words.microphoneOnly, Icon: Mic }]
  return (
    <DropdownMenu.Root>
      <Hint text={words.help}>
        <DropdownMenu.Trigger asChild>
          <button {...flagLook(false, true)} aria-label={words.name}>
            {icon}
          </button>
        </DropdownMenu.Trigger>
      </Hint>
      <DropdownMenu.Portal>
        <DropdownMenu.Content
          side="top"
          align="end"
          sideOffset={8}
          collisionPadding={8}
          className="z-50 min-w-[180px] rounded-2xl border border-white/10 bg-overlay p-1 text-sm text-white shadow-xl"
        >
          {choices.map(({ computer, label, Icon }) => (
            <DropdownMenu.Item
              key={label}
              disabled={disabled}
              onSelect={() => void start(computer)}
              className="flex cursor-pointer items-center gap-2 rounded-xl px-3 py-2 outline-none data-[highlighted]:bg-white/10 data-[disabled]:opacity-40"
            >
              <Icon size={15} aria-hidden="true" />
              <span className="flex-1">{label}</span>
              {preferred === computer && <Check size={15} aria-hidden="true" />}
            </DropdownMenu.Item>
          ))}
          <DropdownMenu.Separator className="my-1 h-px bg-white/10" />
          <DropdownMenu.Item
            onSelect={() => showMeetings(true)}
            className="flex cursor-pointer items-center gap-2 rounded-xl px-3 py-2 outline-none data-[highlighted]:bg-white/10"
          >
            <List size={15} aria-hidden="true" />
            <span className="flex-1">{words.list}</span>
          </DropdownMenu.Item>
        </DropdownMenu.Content>
      </DropdownMenu.Portal>
    </DropdownMenu.Root>
  )
}
