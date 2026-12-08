export async function condividiTesto(text: string): Promise<'ok' | 'annullato' | 'copiato'> {
  if (typeof navigator.share === 'function') {
    try {
      await navigator.share({ title: 'Fioca', text })
      return 'ok'
    } catch (error) {
      if (error instanceof DOMException && error.name === 'AbortError') return 'annullato'
    }
  }
  return copiaTesto(text) ? 'copiato' : 'annullato'
}

export function copiaTesto(text: string): boolean {
  if (window.isSecureContext && navigator.clipboard?.writeText) {
    void navigator.clipboard.writeText(text).catch(() => undefined)
    return true
  }
  const area = document.createElement('textarea')
  area.value = text
  area.setAttribute('readonly', '')
  area.style.position = 'fixed'
  area.style.top = '0'
  area.style.opacity = '0'
  document.body.appendChild(area)
  area.focus()
  area.select()
  area.setSelectionRange(0, area.value.length)
  let ok = false
  try {
    ok = document.execCommand('copy')
  } catch {
    ok = false
  }
  area.remove()
  return ok
}
