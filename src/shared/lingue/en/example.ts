import type { Testi } from '../it'

export const example: Testi['example'] = {
  title: 'Example · not saved',
  invite: 'See an example',
  inviteText: 'While you wait: four ready-made answers, to see what you will be able to ask.',
  close: 'Close',
  back: 'Back',
  next: 'Next',
  place: (n, of) => `Question ${n} of ${of}`,
  scenes: [
    {
      question: 'How much did I spend on bills this year?',
      answer: '**€1,084** in all. The dearest months are the ones with the heating on: January and February.',
      block:
        '```grafico\n{"tipo":"barre","titolo":"Bills, in euros","dati":[{"nome":"Jan","valore":312},{"nome":"Feb","valore":286},{"nome":"Mar","valore":194},{"nome":"Apr","valore":121},{"nome":"May","valore":88},{"nome":"Jun","valore":83}]}\n```',
      tip: 'Move over the bars, or tap them: they tell their value.'
    },
    {
      question: 'Put what we spent on the trip in a table',
      answer: 'Here are the items, with how many people share each one:',
      block:
        '| Item | Amount | People |\n| --- | --- | --- |\n| Train | €58.40 | 2 |\n| Lunch | €41.00 | 2 |\n| Museum | €24.00 | 2 |\n| Ice cream | €9.50 | 2 |',
      tip: 'Tap a heading to sort, or “Sheet” to do sums: try =SUM(B2:B5).'
    },
    {
      question: 'How do I solve a quadratic equation?',
      answer: 'With this formula. If what is under the root is negative, there are no real solutions.',
      block: '$$x = \\frac{-b \\pm \\sqrt{b^2 - 4ac}}{2a}$$',
      tip: 'Formulas look the way they do in a book.'
    },
    {
      question: 'Make me a QR code for the guest Wi-Fi',
      answer: 'Whoever points their camera at it joins the network without typing the password.',
      block: '```qr\n{"wifi":{"nome":"Guests","password":"welcome"}}\n```',
      tip: 'It is a real code, for a made-up network.'
    }
  ]
}
