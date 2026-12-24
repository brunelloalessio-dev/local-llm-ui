// The English texts. The type makes sure no entry of the Italian model is missing.
import type { Testi } from './it'
import { activity } from './en/activity'
import { tools } from './en/tools'
import { automations } from './en/automations'
import { reminders } from './en/reminders'
import { calendar } from './en/calendar'
import { code } from './en/code'
import { compare } from './en/compare'
import { reading } from './en/reading'
import { coding } from './en/coding'
import { patch } from './en/patch'
import { pdf } from './en/pdf'
import { reorder } from './en/reorder'
import { revision } from './en/revision'
import { example } from './en/example'
import { study } from './en/study'
import { contact } from './en/contact'
import { face } from './en/face'
import { kept } from './en/kept'
import { letter } from './en/letter'
import { mail } from './en/mail'
import { bookReview } from './en/bookReview'
import { birthdays } from './en/birthdays'
import { tidy } from './en/tidy'
import { whisper } from './en/whisper'
import { fill } from './en/fill'
import { listen } from './en/listen'
import { marks } from './en/marks'
import { menu } from './en/menu'
import { devices } from './en/devices'
import { quotes } from './en/quotes'
import { recurring } from './en/recurring'
import { sheetChart } from './en/sheetChart'
import { recipe } from './en/recipe'
import { slides } from './en/slides'
import { lists } from './en/lists'
import { week } from './en/week'
import { voice } from './en/voice'
import { meeting } from './en/meeting'
import { modelDownload } from './en/modelDownload'
import { chat } from './en/chat'
import { checklist } from './en/checklist'
import { computer } from './en/computer'
import { errors } from './en/errors'
import { expiry } from './en/expiry'
import { noteTidy } from './en/noteTidy'
import { restored } from './en/restored'
import { projects } from './en/projects'
import { projectDocuments } from './en/projectDocuments'
import { pdfPassword } from './en/pdfPassword'
import { bills } from './en/bills'
import { translate } from './en/translate'
import { voiceReply } from './en/voiceReply'
import { contract } from './en/contract'
import { diary } from './en/diary'
import { dossier } from './en/dossier'
import { minutes } from './en/minutes'
import { ledger } from './en/ledger'
import { morning } from './en/morning'
import { paper } from './en/paper'
import { warranty } from './en/warranty'
import { quick } from './en/quick'
import { talk } from './en/talk'
import { sent } from './en/sent'
import { telegram } from './en/telegram'
import { health } from './en/health'
import { encryption } from './en/encryption'
import { lock } from './en/lock'
import { reliability } from './en/reliability'
import { dataExport } from './en/dataExport'
import { chatImport } from './en/chatImport'
import { dataCare } from './en/dataCare'
import { peers } from './en/peers'
import { usage } from './en/usage'
import { bundle } from './en/bundle'
import { writing } from './en/writing'
import { year } from './en/year'
import { setup, tries } from './en/setup'
import { access } from './en/access'
import { news } from './en/news'
import { impostazioni } from './en/settings'
import { chiEntra, telefono, qr } from './en/phone'
import { barra } from './en/sidebar'
import { palette } from './en/palette'
import { prompts } from './en/prompts'
import { casella, allegati, dettatura } from './en/composer'

export const en: Testi = {
  nome: 'English',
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
    passo: (numero: number, totale: number) => `${numero} of ${totale}`,
    chiPuoEntrare: 'Who can get in?',
    entraConLink: 'Only people who open the link you give them get in.',
    quantoRestano: 'How long are chats kept?',
    sempre: { titolo: 'Forever', testo: 'They stay until you delete them.' },
    mese: {
      titolo: '30 days',
      testo:
        'Chats untouched for more than 30 days are deleted when Fioca reopens, except the two you can pin to the top.'
    },
    cambiaIdea: 'You can change your mind in Settings.',
    avanti: 'Next',
    inizia: 'Start'
  },
  perche: {
    titolo: 'Why Fioca',
    motto: 'A dim light beats the dark.',
    breve: 'A model on your own computer is weaker than the online ones, but it’s always there, even offline.',
    apri: 'Why?',
    significato:
      '“Fioca” is Italian for faint: like the light of a candle, or a voice you can barely hear. It doesn’t pretend to be more, but it’s free, unlimited, and still on when the network drops.',
    ardente: 'One day, if local models grow strong enough, it might be called Ardente (“burning”).'
  },
  lavoro: {
    pensa: 'Thinking…',
    ragionamento: 'Reasoning',
    /**
     * Line above an answer.
     * @param secondi Time spent reasoning.
     */
    ragionato: (secondi: number) => `Thought for ${secondi} s`,
    /**
     * Speed of the answer, inside the steps.
     * @param parole Words written each second.
     * @param caricamento Seconds the model took to load; 0 when it was already in memory.
     */
    velocita: (parole: number, caricamento: number) =>
      `${parole} ${parole === 1 ? 'word' : 'words'} per second${caricamento ? ` · loaded in ${caricamento} s` : ''}`
  },
  impostazioni,
  telefono,
  qr,
  lingua: {
    automatica: 'Automatic',
    spiegazione: 'Automatic follows the device. The model answers in the language of your message.'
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
