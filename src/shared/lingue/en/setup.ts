// Texts of the first start: the checklist and the first things to try.
import type { setup as setupModel, tries as triesModel } from '../it/setup'

export const setup: typeof setupModel = {
  close: 'Close',
  title: 'Let’s set up Fioca',
  checking: 'Checking…',
  allSet: 'Everything is in order.',
  progress: (done, left) => `${done} ${done === 1 ? 'thing' : 'things'} in order, ${left} to look at`,
  recheck: 'Check again',
  start: 'Start writing',
  status: { ok: 'In order', manca: 'To fix', lavoro: 'In progress', attesa: 'Not done yet' },
  serverUp: 'The model server answers',
  ollamaUp: 'Ollama is running',
  ollamaWhat: 'It is the program that runs the model.',
  serverDown: 'The model server does not answer',
  checkAddress: 'Check the address and the key in Settings.',
  ollamaDown: 'Ollama does not answer',
  getOllamaText:
    'It is the free program that runs the model. Download it, install it, open it: this row updates by itself.',
  getOllama: 'Download Ollama',
  downloading: 'Downloading the model',
  downloaded: (name, done, total) => `${name}: ${done} of ${total}`,
  beginning: (name) => `${name}: starting…`,
  stop: 'Stop',
  modelReady: 'Model ready',
  model: 'Model',
  needsServer: 'The server is needed first.',
  needsOllama: 'Ollama is needed first.',
  chooseModel: 'Choose a model',
  modelMissing: 'The model is missing',
  notOnServer: (model) => `The server does not have “${model}”. Choose one below, or write it in Settings.`,
  computer: (memory, video) =>
    `This computer has ${memory} GB of memory${video ? ` and a ${video} GB video card` : ''}`,
  suggestInstalled: (computer, model) => `${computer}: I suggest ${model}, which you already have.`,
  suggestDownload: (computer, model, size) => `${computer}: I suggest ${model}, ${size} to download.`,
  useThis: 'Use this',
  download: 'Download',
  orUseYours: 'Or use one you have:',
  test: 'Test answer',
  needsModel: 'The model is needed first.',
  waitingReply: 'Waiting for the answer…',
  firstTimeSlow: 'The first time it can take a minute.',
  testPassed: 'Test passed',
  testReply: (seconds, reply) => `${seconds} ${seconds === 1 ? 'second' : 'seconds'}. “${reply}”`,
  testFailed: 'The test did not work',
  again: 'Try again',
  testWhat: 'Checks that the model really answers.',
  runTest: 'Test',
  preparingWeb: 'Setting up web search…',
  fewMinutes: 'It can take a couple of minutes.',
  webReady: 'Web search ready',
  webWhat: 'The model can look up today’s news and facts.',
  web: 'Web search',
  needsPython: 'Optional. It needs Python 3.10 or newer: install it, then press Check again.',
  getPython: 'Download Python',
  needsLibrary: 'Python is there, the search library is missing. I download it into a separate folder.',
  prepare: 'Set up',
  phoneSeen: 'A device has connected',
  phone: 'Phone',
  phoneSeenText: 'You can use Fioca from there too.',
  phoneText: 'Optional: use Fioca from your phone, on the same Wi-Fi.',
  closeSteps: 'Hide the steps',
  connect: 'Connect',
  whyTitle: 'Why doesn’t it work?',
  whySome: (count) => (count === 1 ? 'One thing to fix.' : `${count} things to fix.`),
  whyServer: 'Open Ollama and leave that window open.',
  whyServerOther: 'The model server does not answer. Check the address and the key in Settings.',
  whyNetworkClosed: 'The phone cannot get in: in Settings, turn off “This computer only”.',
  whyNetworkMissing: 'I cannot find an address on the home network. Check the Wi-Fi.',
  whyPython: 'Python is missing, and without it there is no web search. Download it, then press Set up search here.',
  whyCalendar:
    'The Mac does not let Fioca read the Calendar. In System Settings, Privacy & Security, Calendars, turn Fioca on.',
  whyReminders:
    'The Mac does not let Fioca read Reminders. In System Settings, Privacy & Security, Reminders, turn Fioca on.',
  whyCalendarAddress: 'The calendar address is missing. In Settings › General, paste it.',
  whyOpen: 'Open Settings'
}

export const tries: typeof triesModel = {
  title: 'First tries',
  progress: (done, total) => `${done} of ${total} done`,
  done: 'Done',
  todo: 'To do',
  showSteps: 'Show the steps',
  run: 'Try',
  how: '“Try” writes the request in the message box. The tick appears when the answer arrives.',
  checkSetup: 'Check the connections',
  guide: 'Full guide',
  list: {
    domanda: {
      titolo: 'Ask a question',
      richiesta: 'Explain in three lines what an artificial intelligence model is.'
    },
    web: {
      titolo: 'Look up news on the web',
      richiesta: 'What is in the news today? Give me three points with sources.'
    },
    foto: {
      titolo: 'Attach a photo',
      richiesta: 'What do you see in this photo?',
      aiuto: 'Press + and choose Photo, then send.'
    },
    documento: {
      titolo: 'Have a PDF read',
      richiesta: 'Summarise this document in five points.',
      aiuto: 'Press + and choose Document, then send.'
    },
    quaderno: { titolo: 'Save something to remember', aiuto: 'In Settings write in “Things to remember”, then Save.' },
    telefono: { titolo: 'Put Fioca on your phone' }
  }
}
