import { useEffect, useState } from 'react'
import { Monitor } from 'lucide-react'
import { normalizePeers, peerLink, type Peer } from '../../../../shared/peers'
import { useLanguage } from '../../language'

/**
 * In the sidebar of a phone or another browser: one link for each other computer with Fioca at home.
 * A tap opens that computer's own page (a normal navigation, nothing goes through this one). Nothing
 * in the computer's window or when the list is empty. No props.
 *
 * @returns the links, or nothing
 */
export function PeerLinks() {
  const words = useLanguage().testi.peers.menu
  const [peers, setPeers] = useState<Peer[]>([])
  const remote = window.lume.kind === 'remote'

  useEffect(() => {
    if (!remote) return
    void window.lume.getState().then((state) => setPeers(normalizePeers(state.settings.peers)))
  }, [remote])

  if (!remote || !peers.length) return null
  return (
    <nav aria-label={words.title} className="space-y-1">
      {peers.map((peer) => (
        <a
          key={peer.address}
          href={peerLink(peer, window.location.port)}
          title={peer.address}
          className="flex w-full items-center gap-2 rounded-lg px-2 py-1.5 text-left text-sm text-white/70 hover:bg-white/10"
        >
          <Monitor size={15} strokeWidth={1.75} aria-hidden="true" />
          {words.open(peer.name)}
        </a>
      ))}
    </nav>
  )
}
