// The «Health» block of the Data tab: one look at how Fioca is doing.
export const health = {
  title: 'Fioca health',
  note: 'One screen to see why something is wrong. Only numbers and switches: no chat text.',
  show: 'Show',
  report: 'Copy and report a problem',
  copy: 'Copy as text',
  copied: 'Copied.',
  version: 'Version',
  system: 'System',
  model: 'Model',
  modelOn: 'Answering',
  modelOff: 'Not answering',
  memory: 'Model memory',
  loaded: 'Loaded',
  none: 'None',
  chats: 'Chats',
  space: 'Data size',
  lastError: 'Last error',
  noError: 'None since Fioca opened',
  on: 'On',
  off: 'Off',
  switches: {
    telegram: 'Telegram bot',
    calendar: 'Calendar',
    reminders: 'Reminders',
    code: 'Python programs',
    files: 'File changes',
    mcp: 'External tools',
    homeNetwork: 'Home network'
  },
  /** @param platform The system name. */
  systemName: (platform: string) => (platform === 'darwin' ? 'Mac' : platform === 'win32' ? 'Windows' : 'Linux')
}
