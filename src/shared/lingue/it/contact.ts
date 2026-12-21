// The card of a contact, from a business card or a text.
export const contact = {
  title: 'Contatto',
  name: 'Nome',
  company: 'Azienda',
  role: 'Ruolo',
  phone: 'Telefono',
  email: 'Email',
  address: 'Indirizzo',
  site: 'Sito',
  save: 'Scarica contatto',
  copy: 'Copia',
  copied: 'Copiato',
  hint: 'Controlla prima di salvarlo: da una foto si può leggere male.',
  /** @param number The number written with its prefix. */
  phoneGood: (number: string) => `Numero valido: ${number}`,
  phoneBad: 'Questo numero non può esistere: controllalo.',
  emailBad: 'Questo indirizzo non sembra scritto bene.'
}
