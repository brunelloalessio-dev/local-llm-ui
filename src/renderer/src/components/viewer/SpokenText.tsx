import type { Attachment } from '../../../../shared/types'
import { clock, spokenPieces } from '../../../../shared/spokenTimes'
import { useLanguage } from '../../language'
import type { AttachmentPlace } from './DocumentViewer'
import { SearchedText } from './SearchedText'
import { useSpokenPlayer } from './useSpokenPlayer'

/**
 * The words of a meeting whose recording is still here: a click on a sentence plays it from there, another click stops.
 *
 * @param props.place the meeting, with the times of its sentences
 * @returns the player, once something was played, and the text
 */
export function SpokenText({ place }: { place: AttachmentPlace & { doc: Attachment } }) {
  const words = useLanguage().testi.meeting
  const { testo: text, times = [] } = place.doc
  const { audio, ready, second, problem, toggle, follow } = useSpokenPlayer(place)
  const pieces = spokenPieces(text, times)
  const now =
    second === null ? -1 : pieces.findLastIndex((piece) => piece.second !== null && piece.second <= second + 0.05)
  return (
    <div className="mx-auto max-w-2xl">
      <p className="mb-3 text-xs text-white/70">{words.hearHint}</p>
      <audio
        ref={audio}
        controls
        aria-label={words.player}
        className={`sticky top-0 z-10 mb-3 h-9 w-full ${ready ? '' : 'hidden'}`}
        onTimeUpdate={follow}
        onPause={follow}
        onEnded={follow}
      />
      {problem && (
        <p role="alert" className="mb-3 text-sm text-red-300">
          {problem === 'gone' ? words.missing : words.replayFailed}
        </p>
      )}
      <SearchedText>
        <p className="selezionabile whitespace-pre-wrap text-sm leading-6">
          {pieces.map((piece, index) =>
            piece.second === null ? (
              piece.text
            ) : (
              // ! Not a <button>: it would not break over two lines, nor let its words be selected.
              <span
                key={index}
                role="button"
                tabIndex={0}
                aria-label={`${words.hearFrom(clock(piece.second))}: ${piece.text.trim()}`}
                aria-pressed={index === now}
                className={`cursor-pointer rounded hover:bg-white/10 ${index === now ? 'bg-white/10' : ''}`}
                onClick={() => {
                  // Selecting words to copy them is not asking to hear them.
                  if (window.getSelection()?.isCollapsed ?? true) void toggle(piece.second ?? 0, index === now)
                }}
                onKeyDown={(event) => {
                  if (event.key !== 'Enter' && event.key !== ' ') return
                  event.preventDefault()
                  void toggle(piece.second ?? 0, index === now)
                }}
              >
                {piece.text}
              </span>
            )
          )}
        </p>
      </SearchedText>
    </div>
  )
}
