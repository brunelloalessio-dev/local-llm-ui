// Other computers with Fioca at home: the list in Settings and the menu of the phone.
export const peers = {
  settings: {
    title: 'Altri computer con Fioca',
    note: 'Se in casa hai più di un computer con Fioca, il telefono può passare dall’uno all’altro. Ogni computer ha le sue chat e il suo codice d’accesso: qui si segna solo dove trovarlo.',
    nameLabel: 'Etichetta del computer',
    namePlaceholder: 'Mac studio',
    addressLabel: 'Indirizzo del computer',
    addressPlaceholder: 'lume-studio.local',
    add: 'Aggiungi',
    remove: 'Togli',
    badAddress: 'Serve un indirizzo di casa: un nome che finisce con .local oppure un indirizzo come 192.168.1.20.',
    /** @param max Most computers in the list. */
    full: (max: number) => `Al massimo ${max} computer.`,
    saveNote: 'Si salva con «Salva».'
  },
  menu: {
    title: 'Altri computer',
    /** @param name Name of the computer. */
    open: (name: string) => `Apri ${name}`
  }
}
