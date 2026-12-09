import { KNOWN_SERVERS, modelNames, type FoundServer } from '../shared/localServers'

/**
 * Asks one address for its models, giving up fast: a closed port answers at once, a busy one should not
 * hold the settings sheet.
 *
 * @param name - program name
 * @param url - base address ending in /v1
 * @returns the server if it answered with a model list, otherwise null
 */
async function probe(name: string, url: string): Promise<FoundServer | null> {
  try {
    const response = await fetch(`${url}/models`, { signal: AbortSignal.timeout(1500) })
    if (!response.ok) return null
    return { name, url, models: modelNames(await response.json()) }
  } catch {
    return null
  }
}

/**
 * Looks for LM Studio and Jan already running on this computer, on their usual ports.
 * ! Only local addresses are tried and nothing is sent: it is a GET to /v1/models.
 *
 * @returns the servers that answered, possibly none
 */
export async function findLocalServers(): Promise<FoundServer[]> {
  const found = await Promise.all(KNOWN_SERVERS.map((server) => probe(server.name, server.url)))
  return found.filter((server): server is FoundServer => server !== null)
}
