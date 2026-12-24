// The Italian texts. They are the model: every other language must have the same entries.
import { activity } from './it/activity'
import { tools } from './it/tools'
import { automations } from './it/automations'
import { reminders } from './it/reminders'
import { calendar } from './it/calendar'
import { code } from './it/code'
import { compare } from './it/compare'
import { reading } from './it/reading'
import { coding } from './it/coding'
import { patch } from './it/patch'
import { pdf } from './it/pdf'
import { reorder } from './it/reorder'
import { revision } from './it/revision'
import { example } from './it/example'
import { study } from './it/study'
import { contact } from './it/contact'
import { face } from './it/face'
import { kept } from './it/kept'
import { letter } from './it/letter'
import { mail } from './it/mail'
import { bookReview } from './it/bookReview'
import { birthdays } from './it/birthdays'
import { tidy } from './it/tidy'
import { whisper } from './it/whisper'
import { fill } from './it/fill'
import { listen } from './it/listen'
import { marks } from './it/marks'
import { menu } from './it/menu'
import { devices } from './it/devices'
import { quotes } from './it/quotes'
import { recurring } from './it/recurring'
import { sheetChart } from './it/sheetChart'
import { recipe } from './it/recipe'
import { slides } from './it/slides'
import { lists } from './it/lists'
import { week } from './it/week'
import { voice } from './it/voice'
import { meeting } from './it/meeting'
import { modelDownload } from './it/modelDownload'
import { chat } from './it/chat'
import { checklist } from './it/checklist'
import { computer } from './it/computer'
import { errors } from './it/errors'
import { expiry } from './it/expiry'
import { noteTidy } from './it/noteTidy'
import { restored } from './it/restored'
import { projects } from './it/projects'
import { projectDocuments } from './it/projectDocuments'
import { pdfPassword } from './it/pdfPassword'
import { bills } from './it/bills'
import { translate } from './it/translate'
import { voiceReply } from './it/voiceReply'
import { contract } from './it/contract'
import { diary } from './it/diary'
import { dossier } from './it/dossier'
import { minutes } from './it/minutes'
import { ledger } from './it/ledger'
import { morning } from './it/morning'
import { paper } from './it/paper'
import { warranty } from './it/warranty'
import { quick } from './it/quick'
import { talk } from './it/talk'
import { sent } from './it/sent'
import { telegram } from './it/telegram'
import { health } from './it/health'
import { encryption } from './it/encryption'
import { lock } from './it/lock'
import { reliability } from './it/reliability'
import { dataExport } from './it/dataExport'
import { chatImport } from './it/chatImport'
import { dataCare } from './it/dataCare'
import { peers } from './it/peers'
import { usage } from './it/usage'
import { bundle } from './it/bundle'
import { writing } from './it/writing'
import { year } from './it/year'
import { setup, tries } from './it/setup'
import { access } from './it/access'
import { news } from './it/news'
import { impostazioni } from './it/settings'
import { chiEntra, telefono, qr } from './it/phone'
import { barra } from './it/sidebar'
import { palette } from './it/palette'
import { prompts } from './it/prompts'
import { casella, allegati, dettatura } from './it/composer'

export const it = {
  nome: 'Italiano',
  quick,
  talk,
  telegram,
  sent,
  health,
  encryption,
  lock,
  reliability,
  dataExport,
  chatImport,
  dataCare,
  peers,
  code,
  coding,
  compare,
  reading,
  patch,
  pdf,
  reorder,
  revision,
  study,
  example,
  week,
  contact,
  face,
  kept,
  letter,
  mail,
  bookReview,
  birthdays,
  tidy,
  whisper,
  fill,
  listen,
  marks,
  menu,
  devices,
  quotes,
  recurring,
  sheetChart,
  recipe,
  slides,
  lists,
  voice,
  meeting,
  modelDownload,
  usage,
  bundle,
  writing,
  year,
  chiEntra,
  primeScelte: {
    /**
     * Step counter of the first-start questions.
     * @param numero Current step.
     * @param totale How many steps.
     */
    passo: (numero: number, totale: number) => `${numero} di ${totale}`,
    chiPuoEntrare: 'Chi può entrare?',
    entraConLink: 'Entra solo chi apre il link che dai tu.',
    quantoRestano: 'Quanto restano le chat?',
    sempre: { titolo: 'Per sempre', testo: 'Restano finché non le elimini tu.' },
    mese: {
      titolo: '30 giorni',
      testo:
        'Quelle ferme da più di 30 giorni si cancellano quando Fioca si riapre, tranne le due che puoi fissare in cima.'
    },
    cambiaIdea: 'Puoi cambiare idea nelle Impostazioni.',
    avanti: 'Avanti',
    inizia: 'Inizia'
  },
  perche: {
    titolo: 'Perché Fioca',
    motto: 'Una luce fioca è meglio del buio.',
    breve: 'Un modello sul tuo computer è più debole di quelli online, ma c’è sempre, anche senza rete.',
    apri: 'Perché?',
    significato:
      '«Fioca» vuol dire debole (in inglese «dim»): come la luce di una candela, o una voce che si sente appena. Non finge di essere di più, ma non costa niente, non ha limiti e non si spegne se cade la rete.',
    ardente: 'Un giorno, se i modelli locali cresceranno abbastanza, potrà chiamarsi Ardente.'
  },
  lavoro: {
    pensa: 'Ci penso…',
    ragionamento: 'Ragionamento',
    /**
     * Line above an answer.
     * @param secondi Time spent reasoning.
     */
    ragionato: (secondi: number) => `Ragionato ${secondi} s`,
    /**
     * Speed of the answer, inside the steps.
     * @param parole Words written each second.
     * @param caricamento Seconds the model took to load; 0 when it was already in memory.
     */
    velocita: (parole: number, caricamento: number) =>
      `${parole} ${parole === 1 ? 'parola' : 'parole'} al secondo${caricamento ? ` · caricato in ${caricamento} s` : ''}`
  },
  impostazioni,
  telefono,
  qr,
  lingua: {
    automatica: 'Automatica',
    spiegazione: 'Automatica segue il dispositivo. Il modello risponde nella lingua del tuo messaggio.'
  },
  news,
  chat,
  calendar,
  reminders,
  access,
  setup,
  tries,
  barra,
  palette,
  prompts,
  casella,
  allegati,
  dettatura,
  automations,
  projects,
  bills,
  translate,
  voiceReply,
  contract,
  diary,
  dossier,
  minutes,
  ledger,
  morning,
  paper,
  warranty,
  pdfPassword,
  projectDocuments,
  computer,
  errors,
  activity,
  tools,
  checklist,
  expiry,
  noteTidy,
  restored
}

/** Shape of the texts of a language. */
export type Testi = typeof it
