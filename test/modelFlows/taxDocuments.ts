// Invented documents for the expenses flow: no real person, shop or number. The total is 2,239.76.

/** The text of four invented documents, as they would be pasted in a message. */
export const TAX_DOCUMENTS = `[Documento 1: fattura-medica.pdf]
STUDIO MEDICO ROSSI (nome inventato) - Fattura n. 41 del 12/03/2026
Visita cardiologica ........ € 120,00
Totale pagato ............... € 120,00

[Documento 2: scontrino-farmacia.pdf]
FARMACIA DEL PORTO (nome inventato) - Scontrino del 09/04/2026
Antinfiammatorio ........ € 12,70
Integratore ............. € 22,50
Totale ................... € 35,20

[Documento 3: mutuo-2026.pdf]
BANCA DI ESEMPIO - Riepilogo annuale mutuo 2026
Quota capitale pagata ........ € 5.480,00
Interessi passivi pagati ..... € 1.234,56

[Documento 4: iscrizione.pdf]
UNIVERSITÀ DI ESEMPIO - Ricevuta del 15/09/2026
Tassa di iscrizione anno accademico 2026/27 ........ € 850,00`

/** What the table must add up to, in cents: 120,00 + 35,20 + 1.234,56 + 850,00 (the capital is not an expense). */
export const TAX_TOTAL_CENTS = 223976
