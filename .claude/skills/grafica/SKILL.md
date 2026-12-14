---
name: grafica
description: Le regole grafiche di Fioca (token, scale, pulsanti, contrasto, telefono). Da leggere prima di scrivere o cambiare un componente, un colore, una misura o uno stile, e per rivedere la grafica di una schermata.
---

# Grafica di Fioca

Una cosa che si ripete sta nei **token** (`tailwind.config.cjs`) o in una **classe condivisa** (`src/renderer/src/styles/components.css`), mai scritta a mano nel componente. `npm run guardrails` avvisa (non blocca) dei valori fuori scala nei componenti. Le proposte grafiche nuove (forme, animazioni, schermate) restano da approvare: prima 2 o 3 bozze in chat.

## Sfondi: tre livelli, niente altro

| Classe | Colore | Dove |
| --- | --- | --- |
| `bg-surface` | `#0a0a0a` | pagina, campi di testo |
| `bg-raised` | `#141414` | barra in basso del telefono, schede, blocchi di codice |
| `bg-overlay` | `#1c1c1c` | menu, fogli, fumetti dell'utente |

Sopra, solo `bg-white/5`, `/10` per hover e selezione. Il crema (`bg-cream`, testo scuro `text-cream-ink`) è per l'azione principale e per ciò che è acceso; l'ambra (`accent`) per avvisi gentili e la candela. Mai un `#` scritto in un componente.

## Una misura sola (decisa il 13/12/2026)

Chip, tasti, menu a tendina e campi sono **alti 36 px con testo 14** (`text-sm`): `min-h-9` e le classi `btn` e `.field` lo fanno da sé. I tasti con la sola icona sono `btn-icon` (36 px, 44 sul telefono). Tra campi e tasti vicini `gap-2`. I campi sul telefono restano a 16 px (lo fa `.field`). Fanno eccezione solo le righe di un elenco (chat, progetti, menu) e i segni dentro una frase (✓ ✗ di una revisione).

## Testo pieno (deciso il 13/12/2026)

| Livello | Classe | Dove |
| --- | --- | --- |
| Pieno | `text-white` | chip, tasti, campi, righe, icone, titoli, risposte |
| Spiegazioni | `text-white/70` | la riga sotto una voce, contatori, etichette di gruppo, note |
| Segnaposto | `placeholder:text-white/50` | solo il testo di esempio in un campo vuoto |

Non esistono altri livelli: niente `/50`, `/60`, `/90`. Acceso e spento si distinguono con lo sfondo (`tono`, `bg-white/10`), non sbiadendo il testo. Eccezione: `disabled:`.

Misure: `text-micro` 11 px (solo etichette e contatori, mai una frase) · `text-xs` 12 (spiegazioni) · `text-code` 13 (codice e tabelle) · `text-sm` 14 (controlli e righe) · `text-ui` 15 (titoli di barra, risposte, campo messaggio) · `text-base` 16 (telefono). Titoli grandi: `text-2xl` e oltre.

Errori: `text-red-300`, un solo tono. Avviso gentile: `text-amber-100/80`. Riuscito: `text-emerald-400`.

## Tasti con la sola icona e finestre

- Un tasto senza testo accanto sta in `<Hint text={…}>` (`common/Hint.tsx`), con `keys` se ha una scorciatoia (`common/shortcutKeys.ts`). Ha anche `aria-label`; niente `title` sopra un `Hint`.
- Ogni foglio, finestra o velo modale sta in `<Modal label onClose>` (`common/Modal.tsx`): fuoco chiuso dentro e restituito, Esc, click fuori. Niente `role="dialog"` o `aria-modal` scritti a mano, niente ascolto di Esc proprio. Mentre è aperta, il resto della pagina non si clicca: ciò che deve stare sopra è anch'esso un `Modal`.

## Schede sotto la risposta (decise il 14/12/2026, proposta A «compatte»)

Una scheda che il modello disegna sotto la risposta (evento, schede di studio, e le nuove) usa `answer-card`: larga al massimo `max-w-md`, non una fascia lungo la chat. La prima riga è `card-head`: icona da 14, nome, e a destra quello che conta («1 di 3»). I menu della scheda stanno affiancati in una riga che va a capo, senza etichetta scritta: il nome lo dice l'icona dentro il menu (`icon` in `ChoiceNameContext`) e lo legge lo screen reader. Il testo principale (una domanda) è `text-ui`; tra i blocchi `mt-3`.

## Bordi, raggi, ombre

- Bordi: `border-white/10` (separa) o `border-white/20` (cornice di un controllo). Il fuoco di un campo è `.field:focus`.
- Raggi: `rounded-full` per pulsanti e chip · `rounded-md` e `rounded-lg` righe di menu e piccoli blocchi · `rounded-xl` campi e schede · `rounded-2xl` fogli e riquadri grandi. Misure in pixel solo per le due eccezioni già nel codice (fumetto dell'utente e campo messaggio).
- Ombre: `shadow-xl` per menu e schede sospese, `shadow-2xl` per i fogli; le due ombre luminose ambra (candela, scheda nuova) sono le uniche scritte a mano.

## Pulsanti: una famiglia sola

`btn` più un colore: `btn-solid` (crema, **uno solo per vista**) · `btn-outline` (secondario) · `btn-ghost` (silenzioso). `btn-lg` è solo più largo, per l'azione principale di un foglio. `btn-icon` per un'icona tonda. Sul telefono `btn` è alto almeno 36 px e `btn-icon` 44 px: non servono altre regole. La classe `tono` resta per le cose «accese» che non sono pulsanti (interruttori attivi, il tasto di invio). Un pulsante nuovo con un'altra forma è una domanda da fare, non un'altra pillola.

## Livelli (`z-index`)

barra del telefono 20 · menu piccoli (sulla riga o sul campo) 20–30 · fogli e palette 40–50 · schede sopra un foglio e avvisi `z-60`. Un menu dentro un foglio deve stare sopra il foglio: nel dubbio si prova a schermo. Non si inventano numeri.

## Telefono

- Area da toccare almeno 36 px (44 per le icone sole). Testo dei campi 16 px.
- La barra in basso rispetta `env(safe-area-inset-bottom)`; la pagina a schermo intero `html.pwa`.
- Si prova a 390 px di larghezza (skill `prova`) e, se tocchi la barra o il campo messaggio, nell'app vera sull'iPhone o dichiarandolo non provato.

## Movimento

Una sola durata (150–200 ms) e `ease-out` per comparire e sparire; niente rimbalzi. Tutto ciò che si muove sta spento con «riduci movimento» (`prefers-reduced-motion`). Un'animazione nuova è una proposta grafica: prima le bozze.

## Prima di dire «fatto»

1. `npm run guardrails`: passa (testo sbiadito, chip di altra misura, finestre a mano e icone senza tooltip lo **fermano**, vedi `scripts/designRules.mjs`) e nessun avviso nuovo dei valori fuori scala.
2. Guardata a 1000 px e a 390 px, con la copia di prova (skill `prova`).
3. Testo più lungo (inglese, tedesco) senza tagli né sovrapposizioni.
4. Accanto ai controlli che c'erano già: stessa altezza, stesso testo.

Una regola grafica nuova si scrive qui e, se si può riconoscere da una riga, anche in `scripts/designRules.mjs`.
