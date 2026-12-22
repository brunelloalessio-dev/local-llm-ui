// The example chat, shown while there is no model yet: ready-made answers, drawn like the real ones.
export const example = {
  title: 'Esempio · non si salva',
  invite: 'Guarda un esempio',
  inviteText: 'Mentre aspetti: quattro risposte già pronte, per vedere cosa potrai chiedere.',
  close: 'Chiudi',
  back: 'Indietro',
  next: 'Avanti',
  /** @param n The question shown. @param of How many there are. */
  place: (n: number, of: number) => `Domanda ${n} di ${of}`,
  /** Each scene: the question, the words of the answer, the block Fioca draws, and what to try on it. */
  scenes: [
    {
      question: 'Quanto ho speso di bollette quest’anno?',
      answer: 'In tutto **1.084 €**. I mesi più cari sono quelli del riscaldamento: gennaio e febbraio.',
      block:
        '```grafico\n{"tipo":"barre","titolo":"Bollette, in euro","dati":[{"nome":"Gen","valore":312},{"nome":"Feb","valore":286},{"nome":"Mar","valore":194},{"nome":"Apr","valore":121},{"nome":"Mag","valore":88},{"nome":"Giu","valore":83}]}\n```',
      tip: 'Passa sulle barre, o toccale: dicono il valore.'
    },
    {
      question: 'Mettimi in tabella le spese della gita',
      answer: 'Ecco le voci, con quante persone pagano ciascuna:',
      block:
        '| Voce | Importo | Persone |\n| --- | --- | --- |\n| Treno | 58,40 € | 2 |\n| Pranzo | 41,00 € | 2 |\n| Museo | 24,00 € | 2 |\n| Gelato | 9,50 € | 2 |',
      tip: 'Tocca un’intestazione per ordinare, o «Foglio» per fare i conti: prova =SOMMA(B2:B5).'
    },
    {
      question: 'Come si risolve un’equazione di secondo grado?',
      answer: 'Con questa formula. Se quello che sta sotto la radice è negativo, non ci sono soluzioni reali.',
      block: '$$x = \\frac{-b \\pm \\sqrt{b^2 - 4ac}}{2a}$$',
      tip: 'Le formule si vedono scritte come su un libro.'
    },
    {
      question: 'Fammi un QR per il Wi-Fi degli ospiti',
      answer: 'Chi lo inquadra con la fotocamera entra nella rete senza scrivere la password.',
      block: '```qr\n{"wifi":{"nome":"Ospiti","password":"benvenuti"}}\n```',
      tip: 'È un codice vero, di una rete inventata.'
    }
  ]
}
