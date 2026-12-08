import type { TipoTelefono } from '../../../../shared/qr'
import { useLingua } from '../../lingua'

export function SceltaTelefono({ quale, onScelta }: { quale: TipoTelefono; onScelta: (tipo: TipoTelefono) => void }) {
  const { testi } = useLingua()
  return (
    <div className="flex gap-1.5" role="group" aria-label={testi.telefono.quale}>
      {(['iphone', 'android'] as const).map((tipo) => (
        <button
          key={tipo}
          type="button"
          aria-pressed={quale === tipo}
          onClick={() => onScelta(tipo)}
          className={`rounded-full px-3 py-1 text-xs ${quale === tipo ? 'tono' : 'text-white/60 hover:bg-white/10'}`}
        >
          {tipo === 'iphone' ? 'iPhone' : 'Android'}
        </button>
      ))}
    </div>
  )
}
