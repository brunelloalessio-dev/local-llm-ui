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

## Testo: cinque livelli

`text-white` (titoli, ciò che si legge) · `text-white/90` (corpo) · `text-white/70` (secondario, icone) · `text-white/60` (note) · `text-white/50` (il più debole: contatori, segnaposto). Sotto il 50% non si va, nemmeno per i segnaposto. Eccezione: `disabled:`.

Misure: `text-micro` 11 px (solo etichette e contatori, mai una frase) · `text-xs` 12 · `text-code` 13 (codice e tabelle) · `text-sm` 14 · `text-ui` 15 (titoli di barra, risposte, campo messaggio) · `text-base` 16 (telefono: sotto i 16 px Safari ingrandisce da solo i campi). Titoli grandi: `text-2xl` e oltre.

Errori: `text-red-300`, un solo tono. Avviso gentile: `text-amber-100/80`. Riuscito: `text-emerald-400`.

## Bordi, raggi, ombre

- Bordi: `border-white/10` (separa) o `border-white/20` (cornice di un controllo). Il fuoco di un campo è `.field:focus`.
- Raggi: `rounded-full` per pulsanti e chip · `rounded-md` e `rounded-lg` righe di menu e piccoli blocchi · `rounded-xl` campi e schede · `rounded-2xl` fogli e riquadri grandi. Misure in pixel solo per le due eccezioni già nel codice (fumetto dell'utente e campo messaggio).
- Ombre: `shadow-xl` per menu e schede sospese, `shadow-2xl` per i fogli; le due ombre luminose ambra (candela, scheda nuova) sono le uniche scritte a mano.

## Pulsanti: una famiglia sola

`btn` più un colore: `btn-solid` (crema, **uno solo per vista**) · `btn-outline` (secondario) · `btn-ghost` (silenzioso). `btn-lg` per l'azione principale di un foglio. `btn-icon` per un'icona tonda. Sul telefono `btn` è alto almeno 36 px e `btn-icon` 44 px: non servono altre regole. La classe `tono` resta per le cose «accese» che non sono pulsanti (interruttori attivi, il tasto di invio). Un pulsante nuovo con un'altra forma è una domanda da fare, non un'altra pillola.

## Livelli (`z-index`)

barra del telefono 20 · menu piccoli (sulla riga o sul campo) 20–30 · fogli e palette 40–50 · schede sopra un foglio e avvisi `z-60`. Un menu dentro un foglio deve stare sopra il foglio: nel dubbio si prova a schermo. Non si inventano numeri.

## Telefono

- Area da toccare almeno 36 px (44 per le icone sole). Testo dei campi 16 px.
- La barra in basso rispetta `env(safe-area-inset-bottom)`; la pagina a schermo intero `html.pwa`.
- Si prova a 390 px di larghezza (skill `prova`) e, se tocchi la barra o il campo messaggio, nell'app vera sull'iPhone o dichiarandolo non provato.

## Movimento

Una sola durata (150–200 ms) e `ease-out` per comparire e sparire; niente rimbalzi. Tutto ciò che si muove sta spento con «riduci movimento» (`prefers-reduced-motion`). Un'animazione nuova è una proposta grafica: prima le bozze.

## Prima di dire «fatto»

1. `npm run guardrails`: nessun avviso nuovo dei valori fuori scala.
2. Guardata a 1000 px e a 390 px, con la copia di prova (skill `prova`).
3. Testo più lungo (inglese, tedesco) senza tagli né sovrapposizioni.
4. Contrasto: nessun testo sotto `white/50`.
