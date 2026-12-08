import type { Testi } from '../it'

export const computer: Testi['computer'] = {
  menu: {
    updates: 'Check for updates…',
    quit: 'Quit Fioca',
    about: 'About Fioca',
    hide: 'Hide Fioca',
    hideOthers: 'Hide others',
    showAll: 'Show all',
    edit: 'Edit',
    undo: 'Undo',
    redo: 'Redo',
    cut: 'Cut',
    copy: 'Copy',
    paste: 'Paste',
    selectAll: 'Select all',
    view: 'View',
    zoomIn: 'Bigger text',
    zoomOut: 'Smaller text',
    zoomReset: 'Normal size',
    chat: 'Chat',
    newChat: 'New chat',
    settings: 'Settings',
    window: 'Window',
    minimize: 'Minimise',
    zoom: 'Zoom',
    close: 'Close'
  },
  tray: { running: 'Fioca is on', open: 'Open Fioca', quit: 'Quit' },
  save: {
    reply: 'Export the answer',
    replyFile: 'answer',
    copy: 'Save the copy',
    pythonTitle: 'Choose the kit’s Python',
    pythonMessage: (usual: string) => `Select the Python used for search, usually ${usual}.`
  },
  files: {
    several: 'Let Fioca look at these files?',
    folder: 'Let Fioca look inside this folder?',
    one: 'Let Fioca read this file?',
    onlyNames: 'Of a folder it only sees the names of the files.',
    goesOut: (where: string) => `The model is on ${where}: the content will leave this computer.`,
    allow: 'Allow',
    sendWithout: 'Send without reading',
    cancel: 'Cancel'
  },
  update: {
    onlyInstalled: 'Checking for updates works in the installed app.',
    checkFailed: 'I cannot check for updates.',
    upToDate: (version: string) => `Fioca ${version} is up to date.`,
    ready: (version: string) => `Version ${version} is ready`,
    readyDetail: 'Fioca downloads the update, closes and reopens. Your chats stay on this computer.',
    install: 'Install and reopen',
    later: 'Later',
    downloadFailed: 'The download did not work.',
    swapFailed: 'I cannot replace the app on my own.',
    swapDetail: (reason: string) => `${reason} I am opening the disk: drag Fioca into Applications.`,
    githubAnswered: (status: number) => `GitHub answered ${status}`,
    downloadStatus: (status: number) => `The download did not work (${status})`,
    wrongFile: 'The downloaded file does not match the release.',
    noDisk: 'I cannot open the disk of the update.',
    noVolume: 'The disk of the update has no volume.'
  }
}
