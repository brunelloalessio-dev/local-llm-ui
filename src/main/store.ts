import { app, safeStorage } from 'electron'
import { linguaValida } from '../shared/lingue/index'
import { copyFileSync, existsSync, mkdirSync, readdirSync, readFileSync, renameSync, unlinkSync, writeFileSync } from 'fs'
import { join } from 'path'
import { compattaPagine, conservaChat, confrontaChat } from '../shared/archivio'
import { leggiCopia } from '../shared/copia'
import { leggiNoteDaFile, mancaQualcheFile, percorsoQuaderno, scriviQuaderni } from './quaderniFile'
import { documentiDi } from '../shared/allegati'
import { eRiassunto } from '../shared/riassunto'
import { inProva, pythonDiPartenza } from './percorsi'
import { nomeDiPython } from '../shared/python'
import { normalizzaQuaderni, notaQuaderno, quadernoBase } from '../shared/quaderni'
import { ORA_VALIDA, type EsitoDigest } from '../shared/digest'
import {
  automazioneDalDigest,
  daSalvare,
  ID_DIGEST,
  MAX_AUTOMAZIONI,
  normalizzaAutomazione,
  normalizzaAutomazioni,
  oraDelDigest,
  type Automazione
} from '../shared/automazioni'
import {
  DEFAULT_MODEL,
  LIMITS,
  type ArchivioFile,
  type Conversation,
  type PersistedState,
  type Settings
} from '../shared/types'

function filePath(): string {
  return join(app.getPath('userData'), 'dati.json')
}

/** Tiene un eseguibile che esiste e si chiama python o python3. Altrimenti resta il percorso di prima. */
function pythonAccettato(candidato: string, ripiego: string): string {
  const scelto = candidato.trim()
  const precedente = ripiego.trim()
  if (nomeDiPython(scelto) && existsSync(scelto)) return scelto
  if (nomeDiPython(precedente) && existsSync(precedente)) return precedente
  if (nomeDiPython(scelto)) return scelto
  if (nomeDiPython(precedente)) return precedente
  return pythonDiPartenza()
}

export function defaultSettings(): Settings {
  return {
    ollamaUrl: 'http://127.0.0.1:11434',
    defaultModel: DEFAULT_MODEL,
    numCtx: 16384,
    temperature: 0.4,
    pythonPath: pythonDiPartenza(),
    maxResults: 5,
    think: false,
    apriAllAvvio: false,
    soloMac: false,
    richiediCodice: false,
    provider: 'ollama',
    openaiBaseUrl: '',
    apiKey: '',
    retentionDays: 30,
    digestOra: '',
    nota: '',
    quaderni: [{ id: 'personale', nome: 'Personale', nota: '' }],
    quadernoId: 'personale',
    lingua: 'auto'
  }
}

/**
 * Solo chi installa da zero parte da «per sempre», e la finestra glielo chiede. I dati già
 * esistenti senza il campo restano ai 30 giorni di `defaultSettings`: niente cambia da solo.
 */
function datiNuovi(): PersistedState {
  return { settings: { ...defaultSettings(), retentionDays: 0 }, conversations: [], activeId: null, daScegliere: true }
}

function clampSettings(input: Partial<Settings> | undefined): Settings {
  const base = defaultSettings()
  const src = input || {}
  const numCtx = Number(src.numCtx ?? base.numCtx)
  const temperature = Number(src.temperature ?? base.temperature)
  const maxResults = Number(src.maxResults ?? base.maxResults)
  const retentionDays = Number(src.retentionDays ?? base.retentionDays)
  return {
    ollamaUrl: String(src.ollamaUrl || base.ollamaUrl).replace(/\/+$/, ''),
    defaultModel: String(src.defaultModel || base.defaultModel),
    numCtx: Number.isFinite(numCtx)
      ? Math.min(LIMITS.numCtxMax, Math.max(LIMITS.numCtxMin, Math.round(numCtx)))
      : base.numCtx,
    temperature: Number.isFinite(temperature) ? Math.min(2, Math.max(0, temperature)) : base.temperature,
    pythonPath: pythonAccettato(String(src.pythonPath || base.pythonPath), base.pythonPath),
    maxResults: Number.isFinite(maxResults)
      ? Math.min(LIMITS.maxResultsCap, Math.max(1, Math.round(maxResults)))
      : base.maxResults,
    think: Boolean(src.think),
    apriAllAvvio: Boolean(src.apriAllAvvio),
    soloMac: Boolean(src.soloMac),
    richiediCodice: Boolean(src.richiediCodice),
    provider: src.provider === 'openai' ? 'openai' : 'ollama',
    openaiBaseUrl: String(src.openaiBaseUrl || '').replace(/\/+$/, ''),
    apiKey: String(src.apiKey || '').trim(),
    retentionDays: Number.isFinite(retentionDays)
      ? Math.min(365, Math.max(0, Math.round(retentionDays)))
      : base.retentionDays,
    digestOra: ORA_VALIDA.test(String(src.digestOra || '')) ? String(src.digestOra) : '',
    lingua: linguaValida(src.lingua) ? src.lingua : base.lingua,
    ...normalizzaQuaderni({ quaderni: src.quaderni, quadernoId: src.quadernoId, nota: src.nota })
  }
}

let data: PersistedState = {
  settings: {
    ollamaUrl: 'http://127.0.0.1:11434',
    defaultModel: DEFAULT_MODEL,
    numCtx: 16384,
    temperature: 0.4,
    pythonPath: '',
    maxResults: 5,
    think: false,
    apriAllAvvio: false,
    soloMac: false,
    richiediCodice: false,
    provider: 'ollama',
    openaiBaseUrl: '',
    apiKey: '',
    retentionDays: 30,
    digestOra: '',
    nota: '',
    quaderni: [{ id: 'personale', nome: 'Personale', nota: '' }],
    quadernoId: 'personale',
    lingua: 'auto'
  },
  conversations: [],
  activeId: null
}

const COPIE_TENUTE = 7
const NOME_COPIA = /^dati-\d{4}-\d{2}-\d{2}\.json$/
let ultimaCopia = ''

function cartellaCopie(): string {
  return join(app.getPath('userData'), 'backup')
}

function giorno(quando = new Date()): string {
  const due = (n: number) => String(n).padStart(2, '0')
  return `${quando.getFullYear()}-${due(quando.getMonth() + 1)}-${due(quando.getDate())}`
}

function copie(): string[] {
  try {
    return readdirSync(cartellaCopie()).filter((nome) => NOME_COPIA.test(nome)).sort()
  } catch {
    return []
  }
}

/** Una copia al giorno di dati.json, com'era prima delle modifiche di oggi. Restano le ultime sette. */
function copiaDelGiorno(): void {
  const oggi = `${filePath()}:${giorno()}`
  if (ultimaCopia === oggi) return
  try {
    if (!existsSync(filePath())) return
    const destinazione = join(cartellaCopie(), `dati-${giorno()}.json`)
    if (!existsSync(destinazione)) {
      mkdirSync(cartellaCopie(), { recursive: true })
      copyFileSync(filePath(), destinazione)
      for (const vecchia of copie().slice(0, -COPIE_TENUTE)) unlinkSync(join(cartellaCopie(), vecchia))
    }
    ultimaCopia = oggi
  } catch (error) {
    console.error('Copia del giorno non riuscita:', error instanceof Error ? error.message : error)
  }
}

/** La copia leggibile più recente, se dati.json si è rovinato. */
function ultimaCopiaBuona(): PersistedState | null {
  for (const nome of copie().reverse()) {
    const letta = leggi(join(cartellaCopie(), nome))
    if (letta) return letta
  }
  return null
}

/** Chiave salvata che questa copia non riesce ad aprire: si conserva com'è. */
let chiaveIlleggibile = ''

function decifra(cifrata: unknown): string {
  if (typeof cifrata !== 'string' || !cifrata) return ''
  try {
    return safeStorage.decryptString(Buffer.from(cifrata, 'base64'))
  } catch {
    chiaveIlleggibile = cifrata
    return ''
  }
}

/** La chiave del server non resta in chiaro in dati.json: la cifra il Portachiavi. */
function perIlDisco(): unknown {
  const { apiKey } = data.settings
  if (apiKey) {
    chiaveIlleggibile = ''
    if (!safeStorage.isEncryptionAvailable()) return data
    const apiKeyCifrata = safeStorage.encryptString(apiKey).toString('base64')
    return { ...data, settings: { ...data.settings, apiKey: '', apiKeyCifrata } }
  }
  if (!chiaveIlleggibile) return data
  return { ...data, settings: { ...data.settings, apiKeyCifrata: chiaveIlleggibile } }
}

function persist(): void {
  copiaDelGiorno()
  const dir = app.getPath('userData')
  mkdirSync(dir, { recursive: true })
  const target = filePath()
  const tmp = target + '.tmp'
  writeFileSync(tmp, JSON.stringify(perIlDisco(), null, 2), 'utf8')
  sostituisci(tmp, target)
}

/** Su Windows un antivirus può tenere aperto il file per un attimo: si riprova. */
function sostituisci(da: string, a: string): void {
  for (let giro = 1; ; giro += 1) {
    try {
      renameSync(da, a)
      return
    } catch (error) {
      const codice = (error as NodeJS.ErrnoException).code || ''
      if (process.platform !== 'win32' || giro >= 6 || !['EPERM', 'EACCES', 'EBUSY'].includes(codice)) throw error
      Atomics.wait(new Int32Array(new SharedArrayBuffer(4)), 0, 0, 40 * giro)
    }
  }
}

function leggi(percorso: string): PersistedState | null {
  try {
    const parsed = JSON.parse(readFileSync(percorso, 'utf8')) as Partial<PersistedState>
    const salvate = parsed.settings as (Settings & { apiKeyCifrata?: string }) | undefined
    return {
      settings: clampSettings({ ...salvate, apiKey: salvate?.apiKey || decifra(salvate?.apiKeyCifrata) }),
      conversations: Array.isArray(parsed.conversations) ? parsed.conversations : [],
      activeId: parsed.activeId ?? null,
      // Il campo che manca resta mancante: è il segno che il passaggio dal digest è da fare.
      automazioni: parsed.automazioni === undefined ? undefined : normalizzaAutomazioni(parsed.automazioni),
      digest: parsed.digest,
      ...(parsed.daScegliere === true ? { daScegliere: true } : {})
    }
  } catch {
    return null
  }
}

export function loadStore(): PersistedState {
  const target = filePath()
  if (!existsSync(target)) {
    const precedente = join(app.getPath('appData'), 'Grok Locale', 'dati.json')
    const daPrima = !inProva() && existsSync(precedente)
    const importato = daPrima ? leggi(precedente) : null
    // Con la vecchia app o delle copie lì accanto Fioca c'era già, anche se dati.json non c'è.
    const daZero = !daPrima && copie().length === 0
    data = importato ?? (daZero ? datiNuovi() : { settings: defaultSettings(), conversations: [], activeId: null })
    allineaQuaderni()
    sistemaArchivio()
    sistemaAutomazioni()
    persist()
    return data
  }
  const letto = leggi(target)
  if (letto) {
    copiaDelGiorno()
    data = letto
    const note = allineaQuaderni()
    const automazioni = sistemaAutomazioni()
    // La pulizia va fatta prima di decidere se salvare: dentro l'`||` una nota cambiata la saltava.
    const archivio = sistemaArchivio()
    if (note || archivio || automazioni) persist()
  } else {
    const broken = target.replace(/\.json$/, `.corrotto-${Date.now()}.json`)
    try {
      renameSync(target, broken)
    } catch {
      /* se non si rinomina, si sovrascrive comunque con uno stato pulito */
    }
    data = ultimaCopiaBuona() ?? { settings: defaultSettings(), conversations: [], activeId: null }
    allineaQuaderni()
    sistemaAutomazioni()
    persist()
  }
  return data
}

function sistemaArchivio(): boolean {
  let changed = false
  for (const conversation of data.conversations) {
    if (compattaPagine(conversation.transcript)) changed = true
  }
  for (const conversation of data.conversations) {
    const id = conversation.quadernoId
    if (!id || !data.settings.quaderni.some((quaderno) => quaderno.id === id)) {
      conversation.quadernoId = quadernoBase(data.settings.quaderni).id
      changed = true
    }
  }
  const fissate = data.conversations.filter((conversation) => conversation.fissata).sort(confrontaChat)
  for (const extra of fissate.slice(2)) {
    extra.fissata = false
    changed = true
  }
  const prima = data.conversations.length
  const attivo = data.activeId
  const tenuto = conservaChat(data.conversations, data.activeId, data.settings.retentionDays)
  data.conversations = tenuto.conversations
  data.activeId = tenuto.activeId
  if (data.conversations.length !== prima || data.activeId !== attivo) changed = true
  return changed
}

function digestNuovo(ora: string, ultimo?: EsitoDigest): Automazione {
  const conFonti = Boolean(quadernoBase(data.settings.quaderni).fonti?.trim())
  return automazioneDalDigest(ora, ultimo, conFonti)
}

/** L'unico punto che le cambia, così `digestOra` dice sempre com'è il digest. Non scrive su disco. */
function mettiAutomazioni(automazioni: Automazione[]): void {
  data.automazioni = automazioni
  data.settings = { ...data.settings, digestOra: oraDelDigest(automazioni) }
}

/**
 * Il passaggio dal digest del mattino si fa una volta sola, quando il campo non c'è:
 * un elenco vuoto resta vuoto. Torna true se c'è qualcosa da salvare.
 */
function sistemaAutomazioni(): boolean {
  const { digestOra } = data.settings
  const daPassare = data.automazioni === undefined
  mettiAutomazioni(data.automazioni ?? [digestNuovo(digestOra, data.digest)])
  return daPassare || data.settings.digestOra !== digestOra
}

export function getState(): PersistedState {
  return data
}

/** Le domande del primo avvio: solo su dati nati adesso, e finché non c'è niente da perdere. */
export function primaVolta(): boolean {
  // Una chat scritta intanto dal telefono: restano le scelte di partenza, senza più chiedere.
  if (data.daScegliere && data.conversations.some((chat) => chat.messages.length > 0)) sceltaFatta()
  return data.daScegliere === true
}

export function sceltaFatta(): void {
  if (!data.daScegliere) return
  delete data.daScegliere
  persist()
}

export function getSettings(): Settings {
  return data.settings
}

export function updateSettings(partial: Partial<Settings>, adesso = new Date()): Settings {
  if (partial.quaderni === undefined) allineaQuaderni()
  const corretto =
    partial.pythonPath === undefined
      ? partial
      : { ...partial, pythonPath: pythonAccettato(partial.pythonPath, data.settings.pythonPath) }
  const next: Settings = { ...data.settings, ...corretto }
  if (typeof partial.nota === 'string' && partial.quaderni === undefined) {
    const id = partial.quadernoId || data.settings.quadernoId
    next.quaderni = next.quaderni.map((quaderno) => (quaderno.id === id ? { ...quaderno, nota: partial.nota as string } : quaderno))
  }
  const digestPrima = data.settings.digestOra
  data.settings = clampSettings(next)
  // Le Impostazioni rimandano tutti i campi: solo un valore diverso tocca l'automazione.
  if (data.settings.digestOra !== digestPrima) cambiaDigest(data.settings.digestOra, adesso)
  for (const conversation of data.conversations) {
    // Le chat di un progetto eliminato restano, fuori dalle cartelle.
    if (!conversation.quadernoId || !data.settings.quaderni.some((quaderno) => quaderno.id === conversation.quadernoId)) {
      conversation.quadernoId = quadernoBase(data.settings.quaderni).id
    }
  }
  try {
    scriviQuaderni(data.settings.quaderni)
  } catch {
    /* la nota resta in dati.json anche se il file non si scrive */
  }
  persist()
  return data.settings
}

/** `digestOra` accende, sposta o spegne il digest. Da spento l'ora resta quella di prima. */
function cambiaDigest(digestOra: string, adesso: Date): void {
  const prima = getAutomazioni().find((automazione) => automazione.id === ID_DIGEST) ?? digestNuovo('')
  mettiAutomazione({ ...prima, attiva: Boolean(digestOra), ora: digestOra || prima.ora }, adesso)
}

export function getAutomazioni(): Automazione[] {
  return data.automazioni ?? []
}

function mettiAutomazione(value: unknown, adesso: Date): Automazione | null {
  const nuova = normalizzaAutomazione(value)
  const elenco = getAutomazioni()
  const prima = elenco.find((automazione) => automazione.id === nuova?.id)
  const salvata = nuova && (prima || elenco.length < MAX_AUTOMAZIONI) ? daSalvare(nuova, prima, adesso) : null
  // Anche quando non si salva: `digestOra` torna a dire com'è davvero.
  mettiAutomazioni(
    !salvata ? elenco : prima ? elenco.map((item) => (item === prima ? salvata : item)) : [...elenco, salvata]
  )
  return salvata
}

/** Crea o cambia, con l'id già scelto. `null`: manca qualcosa o sono già troppe, e va detto. */
export function salvaAutomazione(value: unknown, adesso = new Date()): Automazione | null {
  const salvata = mettiAutomazione(value, adesso)
  if (salvata) persist()
  return salvata
}

export function eliminaAutomazione(id: string): void {
  mettiAutomazioni(getAutomazioni().filter((item) => item.id !== id))
  persist()
}

export function segnaEsito(id: string, esito: EsitoDigest): void {
  mettiAutomazioni(getAutomazioni().map((item) => (item.id === id ? { ...item, esito } : item)))
  persist()
}

/** Rilegge i file Markdown. Li crea se mancano. */
export function allineaQuaderni(): boolean {
  try {
    const letti = leggiNoteDaFile(data.settings.quaderni)
    const prima = JSON.stringify(data.settings.quaderni)
    const diversi = JSON.stringify(letti) !== prima
    if (diversi) {
      data.settings = clampSettings({ ...data.settings, quaderni: letti })
      scriviQuaderni(data.settings.quaderni)
      persist()
      return true
    }
    if (mancaQualcheFile(data.settings.quaderni)) scriviQuaderni(data.settings.quaderni)
    return false
  } catch {
    return false
  }
}

export function fileQuaderno(id: string): string | null {
  if (!data.settings.quaderni.some((quaderno) => quaderno.id === id)) return null
  allineaQuaderni()
  return percorsoQuaderno(id)
}

export function sortedConversations(): Conversation[] {
  return [...data.conversations].sort(confrontaChat)
}

export function getConversation(id: string): Conversation | null {
  return data.conversations.find((c) => c.id === id) ?? null
}

export function createConversation({ attiva = true, quadernoId = '' } = {}): Conversation {
  const now = Date.now()
  const conversation: Conversation = {
    id: crypto.randomUUID(),
    title: 'Nuova chat',
    mode: 'chat',
    model: data.settings.defaultModel,
    webSearch: true,
    // Senza indicazione vale la scelta salvata: la usano le pagine più vecchie sul telefono.
    quadernoId: data.settings.quaderni.some((quaderno) => quaderno.id === quadernoId) ? quadernoId : data.settings.quadernoId,
    createdAt: now,
    updatedAt: now,
    messages: [],
    transcript: []
  }
  data.conversations.unshift(conversation)
  if (attiva) data.activeId = conversation.id
  persist()
  return conversation
}

export function renameConversation(id: string, title: string): Conversation | null {
  const conversation = getConversation(id)
  if (!conversation) return null
  const cleaned = title.replace(/\s+/g, ' ').trim().slice(0, 80)
  conversation.title = cleaned || 'Nuova chat'
  conversation.updatedAt = Date.now()
  persist()
  return conversation
}

export function fissaConversazione(id: string, fissata: boolean): void {
  const conversation = getConversation(id)
  if (!conversation) return
  if (fissata) {
    const altre = data.conversations.filter((item) => item.fissata && item.id !== id)
    if (altre.length >= 2) return
    conversation.fissata = true
  } else {
    conversation.fissata = false
  }
  data.conversations.sort(confrontaChat)
  persist()
}

/** Le chat eliminate da quando Fioca è aperto: servono ad «Annulla» e non stanno su disco. */
const eliminate = new Map<string, Conversation>()

export function deleteConversation(id: string): string | null {
  const tolta = getConversation(id)
  if (tolta) eliminate.set(id, tolta)
  data.conversations = data.conversations.filter((c) => c.id !== id)
  if (data.activeId === id) {
    data.activeId = sortedConversations()[0]?.id ?? null
  }
  persist()
  return data.activeId
}

export function ripristinaConversazione(id: string): void {
  const chat = eliminate.get(id)
  if (!chat || getConversation(id)) return
  eliminate.delete(id)
  // Nel frattempo il progetto può essere sparito, o le due fissate possono essere altre.
  if (!data.settings.quaderni.some((quaderno) => quaderno.id === chat.quadernoId)) {
    chat.quadernoId = quadernoBase(data.settings.quaderni).id
  }
  if (data.conversations.filter((item) => item.fissata).length >= 2) chat.fissata = false
  data.conversations.push(chat)
  data.conversations.sort(confrontaChat)
  persist()
}

export function rewindLastTurn(id: string): {
  text: string
  image: string | null
  documento: Conversation['messages'][number]['documento'] | null
  documenti: NonNullable<Conversation['messages'][number]['documenti']>
} | null {
  const conversation = getConversation(id)
  if (!conversation) return null
  let userIndex = -1
  for (let i = conversation.messages.length - 1; i >= 0; i -= 1) {
    if (conversation.messages[i].role === 'user') {
      userIndex = i
      break
    }
  }
  if (userIndex < 0) return null
  const text = conversation.messages[userIndex].content
  const image = conversation.messages[userIndex].image ?? null
  const documenti = documentiDi(conversation.messages[userIndex])
  const documento = documenti[0] ?? null
  conversation.messages = conversation.messages.slice(0, userIndex)
  // L'ultimo turno di chi scrive, saltando i solleciti. Dopo Compatta può non
  // esserci più: allora il contesto resta com'è, altrimenti si svuoterebbe.
  for (let i = conversation.transcript.length - 1; i >= 0; i -= 1) {
    const message = conversation.transcript[i]
    if (message.role !== 'user' || message.hidden || eRiassunto(message, i)) continue
    conversation.transcript = conversation.transcript.slice(0, i)
    break
  }
  if (conversation.messages.length === 0) {
    conversation.title = 'Nuova chat'
    conversation.transcript = []
  }
  conversation.contestoCompatto = conversation.transcript.some(eRiassunto)
  delete conversation.contestoToken
  saveConversation(conversation)
  return { text, image, documento, documenti }
}

export function decidiMemoria(conversationId: string, messageId: string, tieni: boolean): void {
  const conversation = getConversation(conversationId)
  const message = conversation?.messages.find((item) => item.id === messageId)
  if (!conversation || !message?.memoria || message.memoria.stato !== 'proposta') return
  if (tieni) {
    allineaQuaderni()
    const id = conversation.quadernoId || data.settings.quadernoId
    const quaderni = data.settings.quaderni.map((quaderno) => {
      if (quaderno.id !== id) return quaderno
      const nuove = message.memoria!.righe.filter((riga) => riga && !quaderno.nota.toLowerCase().includes(riga.toLowerCase()))
      return { ...quaderno, nota: [quaderno.nota.trim(), ...nuove].filter(Boolean).join('\n') }
    })
    updateSettings({ quaderni })
  }
  message.memoria = { ...message.memoria, stato: tieni ? 'tenuta' : 'scartata' }
  saveConversation(conversation)
}

export function setActive(id: string | null): void {
  data.activeId = id
  persist()
}

export function esportaArchivio(): ArchivioFile {
  return {
    lume: 1,
    esportato: Date.now(),
    quaderni: data.settings.quaderni,
    quadernoId: data.settings.quadernoId,
    conversations: data.conversations
  }
}

const PRIMA_DI_RIMETTERE = /^prima-di-rimettere-[\d-]+\.json$/
const PRIMA_TENUTE = 3

/**
 * La copia del giorno è di stamattina: quello fatto dopo andrebbe perso.
 * Si scrive nel formato di «Scarica una copia», così si può rimettere da Fioca.
 */
function copiaPrimaDiRimettere(): void {
  const cartella = cartellaCopie()
  mkdirSync(cartella, { recursive: true })
  const ora = new Date()
  const secondi = [ora.getHours(), ora.getMinutes(), ora.getSeconds()].map((n) => String(n).padStart(2, '0')).join('')
  const nome = `prima-di-rimettere-${giorno(ora)}-${secondi}-${String(ora.getMilliseconds()).padStart(3, '0')}.json`
  writeFileSync(join(cartella, nome), JSON.stringify(esportaArchivio()), 'utf8')
  const vecchie = readdirSync(cartella).filter((file) => PRIMA_DI_RIMETTERE.test(file)).sort()
  for (const vecchia of vecchie.slice(0, -PRIMA_TENUTE)) unlinkSync(join(cartella, vecchia))
}

export function importaArchivio(
  raw: unknown
): { ok: true; scartate: number; scadute: number } | { ok: false; errore: string } {
  const letto = leggiCopia(raw)
  if (!letto.ok) return letto
  try {
    copiaPrimaDiRimettere()
  } catch (error) {
    console.error('Copia prima di rimettere non riuscita:', error instanceof Error ? error.message : error)
    return { ok: false, errore: 'Non riesco a salvare le chat di adesso, quindi non le sostituisco.' }
  }
  data.settings = clampSettings({
    ...data.settings,
    quaderni: letto.file.quaderni,
    quadernoId: letto.file.quadernoId,
    nota: notaQuaderno(
      { quaderni: letto.file.quaderni, quadernoId: letto.file.quadernoId, nota: '' },
      letto.file.quadernoId
    )
  })
  data.conversations = letto.file.conversations
  data.activeId = sortedConversations()[0]?.id ?? null
  // Quelle oltre i giorni di conservazione non tornano: va detto.
  const piene = () => data.conversations.filter((conversation) => conversation.messages.length > 0).length
  const prima = piene()
  sistemaArchivio()
  const scadute = prima - piene()
  try {
    scriviQuaderni(data.settings.quaderni)
  } catch {
    /* la copia è già nello stato: i file si riallineano al prossimo avvio */
  }
  persist()
  return { ok: true, scartate: letto.scartate, scadute }
}

export function saveConversation(conversation: Conversation): void {
  const index = data.conversations.findIndex((c) => c.id === conversation.id)
  conversation.updatedAt = Date.now()
  // Un lavoro finito dopo «Elimina» non deve far ricomparire la chat.
  if (index === -1 && eliminate.has(conversation.id)) return
  if (index === -1) data.conversations.unshift(conversation)
  else data.conversations[index] = conversation
  persist()
}
