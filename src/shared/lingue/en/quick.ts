// The small window that opens with a shortcut, over any app.
export const quick = {
  placeholder: 'Ask Fioca…',
  hint: 'Enter sends · ⌘Enter opens the chat · Esc closes',
  hintOther: 'Enter sends · Ctrl+Enter opens the chat · Esc closes',
  waiting: 'Waiting for the model…',
  copied: (text: string) => `Copied: “${text}”`,
  stop: 'Stop',
  photograph: 'Photograph the window behind',
  windowOf: (name: string) => `With a photo of “${name}”`,
  anotherWindow: 'Another',
  withoutWindow: 'Take it out',
  // The /rapido page, made to sit on the Home screen of the phone.
  page: {
    title: 'Ask Fioca',
    placeholder: 'Type or paste here…',
    ask: 'Ask',
    summarize: 'Summarize',
    translate: 'Translate',
    open: 'Open the chat'
  }
}
