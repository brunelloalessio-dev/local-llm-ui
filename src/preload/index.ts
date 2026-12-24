import { contextBridge, ipcRenderer, webUtils } from 'electron'
import { OPERATION_NAMES, OPERATIONS, type OperationName, type Operation } from '../shared/operations'
import type { TranslateState } from '../shared/translate/api'
import type { PasswordQuestion } from '../shared/pdfPassword'
import type { AutoCopyStatus, ChatEvent, ChatStart, Command, ExportResult, LumeApi, RemoteInfo } from '../shared/types'

/**
 * The shared operations (see `shared/operations.ts`) as functions of `window.lume`: each one turns its
 * arguments into the same body the web page would send, and hands it to the main process.
 */
const operations = Object.fromEntries(
  OPERATION_NAMES.map((name) => [
    name,
    (...args: unknown[]) => ipcRenderer.invoke('operazione', name, (OPERATIONS[name] as Operation).corpo(...args))
  ])
)

/**
 * What exists only in the window of the computer that acts as the server: none of it is reachable from
 * the network. «soloMac» means that computer, on Windows too.
 *
 * ! The `on…` functions return the function that removes the listener: whoever subscribes must call it.
 */
const windowOnly: Omit<LumeApi, OperationName | 'kind'> = {
  startChat: (request: ChatStart): void => {
    ipcRenderer.send('chat:start', request)
  },
  stopChat: (): void => {
    ipcRenderer.send('chat:stop')
  },
  onChatEvent: (callback: (event: ChatEvent) => void): (() => void) => {
    // Electron passes its own event first: the page only gets the data.
    const listener = (_event: unknown, data: ChatEvent) => callback(data)
    ipcRenderer.on('chat:event', listener)
    return () => ipcRenderer.removeListener('chat:event', listener)
  },
  onCommand: (callback: (command: Command) => void): (() => void) => {
    // Same as above, for the commands of the menu.
    const listener = (_event: unknown, command: Command) => callback(command)
    ipcRenderer.on('command', listener)
    return () => ipcRenderer.removeListener('command', listener)
  },
  quick: {
    start: (request: ChatStart): void => ipcRenderer.send('quick:start', request),
    open: (chatId: string): void => ipcRenderer.send('quick:open', chatId),
    close: (): void => ipcRenderer.send('quick:close'),
    size: (height: number): void => ipcRenderer.send('quick:size', height),
    copied: (): Promise<string> => ipcRenderer.invoke('quick:copied')
  },
  talk: {
    background: (): void => ipcRenderer.send('talk:background'),
    state: (phase: string, level: number): void => ipcRenderer.send('talk:state', phase, level),
    ended: (): void => ipcRenderer.send('talk:ended'),
    back: (): void => ipcRenderer.send('talk:back'),
    stop: (): void => ipcRenderer.send('talk:stop'),
    onState: (callback: (phase: string, level: number) => void): (() => void) => {
      const listener = (_event: unknown, phase: string, level: number) => callback(phase, level)
      ipcRenderer.on('talk:state', listener)
      return () => ipcRenderer.removeListener('talk:state', listener)
    }
  },
  lessMotion: (on: boolean): void => ipcRenderer.send('appearance:less-motion', on === true),
  exportMarkdown: (defaultName: string, content: string): Promise<ExportResult> =>
    ipcRenderer.invoke('dialog:export', defaultName, content),
  dragOut: (name: string, content: string | Uint8Array): void => ipcRenderer.send('drag:out', name, content),
  exportDocx: (defaultName: string, content: string, as?: 'writing'): Promise<ExportResult> =>
    ipcRenderer.invoke('dialog:exportDocx', defaultName, content, as),
  exportPdf: (defaultName: string, content: string, as?: 'writing'): Promise<ExportResult> =>
    ipcRenderer.invoke('dialog:exportPdf', defaultName, content, as),
  exportImage: (defaultName: string, content: string): Promise<ExportResult> =>
    ipcRenderer.invoke('dialog:exportImage', defaultName, content),
  shareChat: (defaultName: string, content: string): Promise<ExportResult> =>
    ipcRenderer.invoke('share:chat', defaultName, content),
  originals: {
    pathOf: (file) => webUtils.getPathForFile(file),
    read: (conversationId, messageId, index) => ipcRenderer.invoke('original:read', conversationId, messageId, index),
    show: (conversationId, messageId, index) => ipcRenderer.invoke('original:show', conversationId, messageId, index),
    markedCopy: (conversationId, messageId, index, marks) =>
      ipcRenderer.invoke('original:marked-copy', conversationId, messageId, index, marks)
  },
  readImageText: (images: string[]): Promise<string[] | null> => ipcRenderer.invoke('vision:text', images),
  scanFromIphone: () => ipcRenderer.invoke('scan:iphone'),
  decidePatch: (conversationId, messageId, choice) =>
    ipcRenderer.invoke('patch:decide', conversationId, messageId, choice),
  decidePdf: (conversationId, messageId, choice, edit) =>
    ipcRenderer.invoke('pdf:decide', conversationId, messageId, choice, edit),
  openMail: (draft) => ipcRenderer.invoke('mail:open', draft),
  signature: {
    read: () => ipcRenderer.invoke('signature:read'),
    keep: (image: string) => ipcRenderer.invoke('signature:keep', image),
    forget: () => ipcRenderer.invoke('signature:forget')
  },
  sender: {
    read: () => ipcRenderer.invoke('sender:read'),
    keep: (sender: string) => ipcRenderer.invoke('sender:keep', sender),
    forget: () => ipcRenderer.invoke('sender:forget')
  },
  runCode: (conversationId, messageId, choice) => ipcRenderer.invoke('code:run', conversationId, messageId, choice),
  // On Linux the menu has no line for it: there each system asks in its own way.
  windowPhoto:
    process.platform === 'linux'
      ? undefined
      : {
          list: () => ipcRenderer.invoke('window-photo:list'),
          take: (id: string) => ipcRenderer.invoke('window-photo:take', id),
          openSettings: () => ipcRenderer.invoke('window-photo:settings')
        },
  // Linux gives no system sound: there the meeting button has no menu.
  computerAudio: process.platform === 'linux' ? undefined : () => ipcRenderer.invoke('meeting:computer-audio'),
  transcribeAudio: (data: Uint8Array, extension: string, locale: string) =>
    ipcRenderer.invoke('audio:transcribe', data, extension, locale),
  readOldOffice: (data: Uint8Array, extension: string) => ipcRenderer.invoke('office:old', data, extension),
  voice: {
    start: async (locale, onText, onEnd) => {
      /** Passes a piece of dictated text to the page. */
      const text = (_event: unknown, heard: string) => onText(heard)
      /** Tells the page that dictation has ended and stops listening. */
      const end = () => {
        ipcRenderer.removeListener('voice:text', text)
        ipcRenderer.removeListener('voice:end', end)
        onEnd()
      }
      ipcRenderer.on('voice:text', text)
      ipcRenderer.on('voice:end', end)
      const started: boolean = await Promise.resolve(ipcRenderer.invoke('voice:start', locale)).catch(() => false)
      if (!started) {
        ipcRenderer.removeListener('voice:text', text)
        ipcRenderer.removeListener('voice:end', end)
      }
      return started
    },
    stop: () => ipcRenderer.send('voice:stop')
  },
  macServiceState: (): Promise<boolean> => ipcRenderer.invoke('service:state'),
  setMacService: (on: boolean): Promise<boolean> => ipcRenderer.invoke('service:set', on),
  salvaFile: (defaultName: string, content: string): Promise<ExportResult> =>
    ipcRenderer.invoke('dialog:salva', defaultName, content),
  pickWatchedFolder: (): Promise<string | null> => ipcRenderer.invoke('dialog:watchedFolder'),
  pickCopyFolder: (): Promise<string | null> => ipcRenderer.invoke('dialog:copyFolder'),
  icloudCopyFolder: (): Promise<string | null> => ipcRenderer.invoke('copy:icloud'),
  autoCopyStatus: (): Promise<AutoCopyStatus> => ipcRenderer.invoke('copy:status'),
  copies: {
    list: () => ipcRenderer.invoke('copies:list'),
    restore: (name: string) => ipcRenderer.invoke('copies:restore', name)
  },
  lock: {
    state: () => ipcRenderer.invoke('lock', 'state'),
    unlock: () => ipcRenderer.invoke('lock', 'unlock'),
    lockNow: () => ipcRenderer.invoke('lock', 'lockNow'),
    onChange: (callback: (locked: boolean) => void) => {
      /** Passes the new value to the page callback. */
      const listener = (_event: unknown, value: boolean) => callback(value)
      ipcRenderer.on('lock:changed', listener)
      return () => ipcRenderer.removeListener('lock:changed', listener)
    }
  },
  encryption: {
    status: () => ipcRenderer.invoke('encryption', 'status'),
    newPhrase: () => ipcRenderer.invoke('encryption', 'newPhrase'),
    enable: (answers) => ipcRenderer.invoke('encryption', 'enable', answers),
    usePhrase: (phrase) => ipcRenderer.invoke('encryption', 'usePhrase', phrase),
    showPhrase: () => ipcRenderer.invoke('encryption', 'showPhrase'),
    disable: () => ipcRenderer.invoke('encryption', 'disable'),
    openPasswords: () => ipcRenderer.invoke('encryption', 'openPasswords')
  },
  repoFolder: {
    add: () => ipcRenderer.invoke('coding:add'),
    forget: (repoId: string) => ipcRenderer.invoke('coding:forget', repoId),
    settings: (repoId: string) => ipcRenderer.invoke('coding:settings', repoId),
    saveSettings: (repoId: string, notes: string, check: string) =>
      ipcRenderer.invoke('coding:save-settings', repoId, notes, check),
    instructions: (repoId: string) => ipcRenderer.invoke('coding:instructions', repoId),
    useInstructions: (repoId: string) => ipcRenderer.invoke('coding:use-instructions', repoId)
  },
  saveWork: {
    propose: (conversationId: string) => ipcRenderer.invoke('coding:save-work-propose', conversationId),
    commit: (conversationId: string, files: string[], message: string) =>
      ipcRenderer.invoke('coding:save-work-commit', conversationId, files, message)
  },
  devices: {
    list: () => ipcRenderer.invoke('devices:list'),
    code: () => ipcRenderer.invoke('devices:code'),
    stop: () => ipcRenderer.invoke('devices:stop'),
    revoke: (id: string) => ipcRenderer.invoke('devices:revoke', id)
  },
  paired: {
    read: () => ipcRenderer.invoke('paired:read'),
    pair: (address: string, code: string) => ipcRenderer.invoke('paired:pair', address, code),
    open: () => ipcRenderer.invoke('paired:open'),
    forget: () => ipcRenderer.invoke('paired:forget')
  },
  deadlines: {
    list: () => ipcRenderer.invoke('deadlines:list'),
    hide: (mark: string, hidden: boolean) => ipcRenderer.invoke('deadlines:hide', mark, hidden),
    remind: (mark: string, before: number) => ipcRenderer.invoke('deadlines:remind', mark, before)
  },
  week: {
    read: (birthdays) => ipcRenderer.invoke('week:read', birthdays)
  },
  meetings: {
    keep: (data: Uint8Array) => ipcRenderer.invoke('meeting:keep', data),
    keepsVoice: () => ipcRenderer.invoke('meeting:keeps-voice'),
    keepVoice: (data: Uint8Array) => ipcRenderer.invoke('meeting:keep-voice', data),
    read: (chatId: string, messageId: string, index: number) =>
      ipcRenderer.invoke('meeting:read', chatId, messageId, index)
  },
  translate: {
    state: () => ipcRenderer.invoke('translate:state'),
    pick: () => ipcRenderer.invoke('translate:pick'),
    start: (language) => ipcRenderer.invoke('translate:start', language),
    stop: () => ipcRenderer.invoke('translate:stop'),
    save: () => ipcRenderer.invoke('translate:save'),
    onState: (listener) => {
      const handler = (_event: unknown, state: TranslateState) => listener(state)
      ipcRenderer.on('translate:state', handler)
      return () => ipcRenderer.removeListener('translate:state', handler)
    }
  },
  pdfPassword: {
    onAsk: (listener) => {
      const handler = (_event: unknown, question: PasswordQuestion) => listener(question)
      ipcRenderer.on('pdf:password', handler)
      return () => ipcRenderer.removeListener('pdf:password', handler)
    },
    answer: (id, password) => ipcRenderer.invoke('pdf:password-answer', id, password)
  },
  bookReview: {
    read: (projectId, name) => ipcRenderer.invoke('review:read', projectId, name),
    prepare: (projectId, name, chapter) => ipcRenderer.invoke('review:prepare', projectId, name, chapter),
    stop: () => ipcRenderer.send('review:stop'),
    onPart: (listener) => {
      const heard = (_event: unknown, part: number, total: number) => listener(part, total)
      ipcRenderer.on('review:part', heard)
      return () => ipcRenderer.removeListener('review:part', heard)
    },
    close: (projectId, name, chapter, how) => ipcRenderer.invoke('review:close', projectId, name, chapter, how)
  },
  whisper:
    process.platform === 'win32'
      ? {
          state: () => ipcRenderer.invoke('whisper:state'),
          install: () => ipcRenderer.invoke('whisper:install'),
          remove: () => ipcRenderer.invoke('whisper:remove')
        }
      : undefined,
  tidy: {
    state: () => ipcRenderer.invoke('tidy:state'),
    pick: (which) => ipcRenderer.invoke('tidy:pick', which),
    read: () => ipcRenderer.invoke('tidy:read'),
    stop: () => ipcRenderer.send('tidy:stop'),
    onPart: (listener) => {
      const heard = (_event: unknown, done: number, total: number) => listener(done, total)
      ipcRenderer.on('tidy:part', heard)
      return () => ipcRenderer.removeListener('tidy:part', heard)
    },
    move: (ids) => ipcRenderer.invoke('tidy:move', ids),
    undo: () => ipcRenderer.invoke('tidy:undo')
  },
  fill: {
    pickWord: () => ipcRenderer.invoke('fill:pick-word'),
    pickSheet: () => ipcRenderer.invoke('fill:pick-sheet'),
    preview: (plan, row) => ipcRenderer.invoke('fill:preview', plan, row),
    create: (plan) => ipcRenderer.invoke('fill:create', plan),
    close: () => ipcRenderer.send('fill:close')
  },
  dossier: {
    read: (projectId: string) => ipcRenderer.invoke('dossier:read', projectId),
    learn: (projectId: string, name: string) => ipcRenderer.invoke('dossier:learn', projectId, name),
    callFacts: (projectId: string) => ipcRenderer.invoke('dossier:call-facts', projectId),
    keepCall: (projectId: string, text: string) => ipcRenderer.invoke('dossier:keep-call', projectId, text)
  },
  ledger: { read: () => ipcRenderer.invoke('ledger:read') },
  diary: {
    read: () => ipcRenderer.invoke('diary:read'),
    add: (text: string, day: string) => ipcRenderer.invoke('diary:add', text, day),
    change: (day: string, text: string) => ipcRenderer.invoke('diary:change', day, text),
    tidy: (text: string) => ipcRenderer.invoke('diary:tidy', text),
    forget: () => ipcRenderer.invoke('diary:forget')
  },
  morning: {
    read: () => ipcRenderer.invoke('morning:read'),
    online: () => ipcRenderer.invoke('morning:online'),
    write: () => ipcRenderer.invoke('morning:write')
  },
  projectDocs: {
    add: (projectId: string) => ipcRenderer.invoke('project-docs:add', projectId),
    addFolder: (projectId: string) => ipcRenderer.invoke('project-docs:add-folder', projectId),
    onProgress: (listener: (done: number, total: number) => void) => {
      const handler = (_event: unknown, done: number, total: number) => listener(done, total)
      ipcRenderer.on('project-docs:progress', handler)
      return () => ipcRenderer.removeListener('project-docs:progress', handler)
    },
    remove: (projectId: string, documentId: string) => ipcRenderer.invoke('project-docs:remove', projectId, documentId),
    setPlace: (projectId: string, documentId: string, place: string) =>
      ipcRenderer.invoke('project-docs:place', projectId, documentId, place),
    search: (projectId: string, query: string) => ipcRenderer.invoke('project-docs:search', projectId, query),
    find: (query: string) => ipcRenderer.invoke('project-docs:find', query),
    read: (projectId: string, name: string) => ipcRenderer.invoke('project-docs:read', projectId, name)
  },
  pickPython: (): Promise<string | null> => ipcRenderer.invoke('dialog:python'),
  importChats: () => ipcRenderer.invoke('chat-import:run'),
  exportMyData: (): Promise<{ ok: boolean; path?: string; canceled?: boolean }> => ipcRenderer.invoke('data:export'),
  cleanTemp: {
    scan: (): Promise<{ files: number; bytes: number }> => ipcRenderer.invoke('temp:scan'),
    clean: (): Promise<{ files: number; bytes: number }> => ipcRenderer.invoke('temp:clean')
  },
  diskSpace: (): Promise<{ free: number | null; low: boolean }> => ipcRenderer.invoke('disk:space'),
  rebuildSearchIndex: (): Promise<boolean> => ipcRenderer.invoke('search:reindex'),
  openExternal: (url: string): Promise<void> => ipcRenderer.invoke('shell:open', url),
  remoteInfo: (): Promise<RemoteInfo> => ipcRenderer.invoke('remote:info'),
  calendarPermission: {
    adHoc: () => ipcRenderer.invoke('calendario:firma'),
    openSettings: () => ipcRenderer.invoke('calendario:privacy')
  },
  guardaPercorsi: (text, already, model, conversationId) =>
    ipcRenderer.invoke('file:guarda', text, already, model, conversationId),
  mcp: {
    list: () => ipcRenderer.invoke('mcp', 'list'),
    add: (name, commandLine) => ipcRenderer.invoke('mcp', 'add', name, commandLine),
    remove: (id) => ipcRenderer.invoke('mcp', 'remove', id),
    setTool: (id, tool, on) => ipcRenderer.invoke('mcp', 'setTool', id, tool, on),
    decide: (askId, choice) => ipcRenderer.invoke('mcp', 'decide', askId, choice),
    importScan: () => ipcRenderer.invoke('mcp', 'importScan'),
    importAdd: (names) => ipcRenderer.invoke('mcp', 'importAdd', names)
  },
  voce: {
    stato: () => ipcRenderer.invoke('voce', 'stato'),
    installa: () => ipcRenderer.invoke('voce', 'installa'),
    togli: () => ipcRenderer.invoke('voce', 'togli'),
    leggi: (pieces, language, options) => ipcRenderer.invoke('voce', 'leggi', pieces, language, options),
    pezzo: (listener) => {
      const heard = (_event: unknown, turn: number, index: number) => listener(turn, index)
      ipcRenderer.on('voce:pezzo', heard)
      return () => ipcRenderer.removeListener('voce:pezzo', heard)
    },
    ferma: () => ipcRenderer.invoke('voce', 'ferma')
  },
  preparazione: {
    stato: (recheck) => ipcRenderer.invoke('preparazione', 'stato', recheck),
    scarica: (name, downloadOnly) => ipcRenderer.invoke('preparazione', 'scarica', name, downloadOnly),
    ferma: () => ipcRenderer.invoke('preparazione', 'ferma'),
    usa: (name) => ipcRenderer.invoke('preparazione', 'usa', name),
    prova: () => ipcRenderer.invoke('preparazione', 'prova'),
    preparaRicerca: () => ipcRenderer.invoke('preparazione', 'preparaRicerca'),
    primaVolta: () => ipcRenderer.invoke('preparazione', 'primaVolta'),
    sceltaFatta: () => ipcRenderer.invoke('preparazione', 'sceltaFatta'),
    trovaServer: () => ipcRenderer.invoke('preparazione', 'trovaServer'),
    modelli: () => ipcRenderer.invoke('preparazione', 'modelli'),
    cercaModelli: (text) => ipcRenderer.invoke('preparazione', 'cercaModelli', text),
    eliminaModello: (name) => ipcRenderer.invoke('preparazione', 'eliminaModello', name),
    provaStrumenti: (name) => ipcRenderer.invoke('preparazione', 'provaStrumenti', name),
    apriOllama: () => ipcRenderer.invoke('preparazione', 'apriOllama')
  }
}

// The cast is needed because `operations` is built from a list of names, so its type is lost.
contextBridge.exposeInMainWorld('lume', { ...operations, ...windowOnly } as unknown as LumeApi)
