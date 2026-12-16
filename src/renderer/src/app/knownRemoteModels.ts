// The models the server last said run elsewhere (Ollama Cloud), kept on this device. Until the first status
// of a launch arrives, the line under the message box uses them: an Ollama at home with a cloud model whose
// name has no «cloud» would otherwise say «at home» for a moment.
const KEY = 'lume-remote-models'

/**
 * The remote models of the last status seen on this device.
 *
 * @returns their names; empty when nothing readable was saved
 */
export function lastRemoteModels(): string[] {
  try {
    const saved = JSON.parse(localStorage.getItem(KEY) || '[]') as unknown
    return Array.isArray(saved) ? saved.filter((name): name is string => typeof name === 'string') : []
  } catch {
    return []
  }
}

/**
 * Remembers the remote models of a status that came from a server that answered.
 *
 * @param remote - the names, from `OllamaStatus.remoti`
 */
export function rememberRemoteModels(remote: string[]): void {
  try {
    localStorage.setItem(KEY, JSON.stringify(remote.slice(0, 200)))
  } catch {
    // A full or closed storage only brings the short wrong line back.
  }
}
