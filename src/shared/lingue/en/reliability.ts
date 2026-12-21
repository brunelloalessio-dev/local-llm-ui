// Errors that say what to do, «Check again» and the reasons of a bad mark.
import type { reliability as model } from '../it/reliability'

export const reliability: typeof model = {
  whatToDo: 'What you can do',
  advice: {
    offline: 'Fioca cannot reach the model: check that Ollama, or the server, is open.',
    timeout: 'The model took too long. Try again; if the chat is long, start a new one.',
    memory: 'The model does not fit in memory: pick a smaller one or lower “Chat memory”.',
    model: 'The model of this chat is missing: pick another one from the selector or install it.',
    context: 'The chat is too long for the model: summarise it or start a new one.',
    serverContext:
      'In the program that runs the model (LM Studio, Jan…) raise the context to at least 16,000. If it is already, summarise the chat.',
    empty: 'The model wrote nothing. Try again, perhaps with «Think» off.',
    other: 'Try again. If it happens again, Settings › Data › Errors helps to understand.'
  },
  actions: {
    retry: 'Try again',
    newChat: 'New chat',
    compact: 'Summarise the chat',
    settings: 'Open Settings'
  },
  retrySmaller: (model) => `Try again with ${model}`,
  kindFailed: {
    photo: 'A request with a photo had already failed with this model too.',
    document: 'A request with a document had already failed with this model too.',
    long: 'A message this long had already failed with this model too.',
    web: 'A request with a web search had already failed with this model too.'
  },
  check: 'Why does it not answer?',
  checking: 'Checking…',
  cause: {
    closed: 'Ollama (or the server) does not answer: open it, then try again.',
    missing: (model) => `The model “${model}” is not installed: pick another one or download it.`,
    tight: (model) => `“${model}” does not fit in the free memory now: close a program or pick a smaller model.`,
    ok: 'Ollama and the model are there, and memory is enough: try again.'
  },
  recheck: 'Check again',
  whyBad: 'What was wrong?',
  reasons: {
    wrong: 'Wrong',
    invented: 'Made up',
    long: 'Too long',
    noTools: 'No tools'
  },
  reasonSaved: 'Noted. It stays on this computer.',
  reasonsLine: 'Reasons',
  decisions: {
    title: 'What I decided so far',
    titles: { decisions: 'Decisions', todos: 'To do', facts: 'Facts' },
    reading: 'Reading the chat…',
    empty: 'Nothing decided yet.',
    when: (time) => `Updated at ${time}, by the chat’s model. It can be wrong: check it.`,
    update: 'Update',
    copy: 'Copy',
    copied: 'Copied',
    close: 'Close'
  }
}
