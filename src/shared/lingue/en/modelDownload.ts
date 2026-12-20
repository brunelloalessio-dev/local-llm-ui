// «Download a model», from the model menu of the message box: the sheet with the suggested models.
import type { Testi } from '../it'

export const modelDownload: Testi['modelDownload'] = {
  menu: 'Download a model…',
  title: 'Download a model',
  subtitle: 'They stay on this computer and answer without internet too.',
  suggested: 'Suggested for this computer',
  download: 'Download',
  stop: 'Stop',
  uses: {
    small: 'Small and fast, for computers with little memory.',
    light: 'Light, good with tools.',
    balanced: 'Balanced between speed and skill.',
    code: 'For reading and writing code.',
    daily: 'Skilled and fast: Fioca’s everyday model.',
    best: 'The most skilled, but slower and heavier.'
  },
  mlx: 'MLX version, faster on this Mac.',
  free: (size) => `Free disk space: ${size}.`,
  allThere: 'You already have every model of the list.',
  otherLabel: 'Or the name of another Ollama model',
  otherPlaceholder: 'for example llama3.2:3b',
  estimate: (size, fit) => `From the name: about ${size}${fit ? ` · ${fit}` : ''} (an estimate).`,
  hubLabel: 'Search Hugging Face',
  hubPlaceholder: 'for example qwen3',
  hubNote: 'The search goes to huggingface.co: the text you type leaves this computer.',
  hubBusy: 'Searching…',
  hubNone: 'No results.',
  hubOffline: 'Cannot reach Hugging Face. The suggested list stays below.',
  hubSizeUnknown: 'size unknown',
  badName: 'The name is not valid: only letters, numbers and . : / -',
  progress: (name, percent) => `Downloading “${name}” · ${percent}%`,
  starting: (name) => `Starting to download “${name}”…`,
  done: (name) => `“${name}” is ready: you find it in the model menu.`,
  useHere: 'Use it in this chat',
  busy: (name) => `Already downloading “${name}”: wait for it to finish.`
}
