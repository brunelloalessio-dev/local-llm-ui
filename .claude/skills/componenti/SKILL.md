---
name: componenti
description: Cosa c'è già di pronto in Fioca e quando prendere un pacchetto open source. Da leggere prima di scrivere un componente, un hook o una funzione non banale, e prima di aggiungere una dipendenza.
---

# Prima di scrivere un pezzo

In quest'ordine, fermandosi al primo sì:

1. **C'è già nel progetto?** Guarda la tabella qui sotto, poi `components/common/`, `app/` e `src/shared/`.
2. **Lo fa una libreria già installata?** `package.json`: i pacchetti Radix, `pdfjs-dist`, `highlight.js`, `react-markdown`, `mermaid`, `qrcode-generator`, `lucide-react`, `quickjs-emscripten-core` (JavaScript isolato, nel processo principale), `xlsx` di SheetJS 0.20.3 (dal suo sito, non da npm) e `word-extractor` (vecchi `.xls` e `.doc`, solo in `main/oldOfficeWorker.ts`), `diff` (parole cambiate), Tiptap (`core`, `react`, `pm`, `starter-kit`, `extension-list`: solo parti gratuite, caricato alla prima apertura di un testo). E il browser o Electron stessi (`Intl`, `<details>`, API di sistema).
3. **C'è un pacchetto fatto apposta?** Si cerca in rete, non a memoria: licenza MIT, BSD, ISC o Apache, ultimo rilascio, peso con le dipendenze. Si **propone** in due righe con il parere («lo uso» / «meglio scriverlo») e si aspetta il sì.
4. **Si scrive**, piccolo, e se servirà ad altri va in `common/` o `shared/`.

## Cosa c'è già

| Serve | Usa |
| --- | --- |
| Finestra, foglio, velo modale | `common/Modal.tsx` (Radix Dialog); il foglio pronto è `common/Sheet.tsx` |
| Tooltip | `common/Hint.tsx` (Radix Tooltip), scorciatoie con `common/shortcutKeys.ts` |
| Un giorno da scegliere | `common/DayCalendar.tsx` (react-day-picker); giorno di un evento con le ore: `chat/EventWhen.tsx` |
| Righe da riordinare trascinando | `common/SortableList.tsx`, `SortableRow.tsx`, `Grip.tsx` (dnd-kit); l'ordine si salva con `riordina` (`shared/reorder.ts`) |
| Menu a tendina | `common/Select.tsx`; menu di azioni con `@radix-ui/react-dropdown-menu` |
| Tasti, campi | classi `btn`, `btn-icon`, `.field` |
| Icone | `lucide-react` |
| Testo da fuori | `shared/validate.ts`, limiti in `shared/limits.ts` |
| Confronto di testi | `shared/lineDiff.ts` |
| Foglio modificabile da righe di celle | `openSheet` in `components/sheet/sheetStore.ts` (react-data-grid); da un allegato `shared/sheetOpen.ts` |
| Un testo da scrivere, con titoli ed elenchi | `openWriting` in `components/writing/writingStore.ts`; il formato è `shared/writing.ts`, le modifiche da decidere `shared/writingDiff.ts` |
| Un Word con titoli ed elenchi veri | `shared/office/writingDocx.ts`; il PDF `shared/writingPrint.ts` |
| Più azioni con un clic solo, ognuna con la sua spunta | `chat/BundleCard.tsx` e `main/bundleDecision.ts` |
| Salvare mentre si scrive, in ordine | `keptSaver` in `components/sheet/keptSaver.ts` |
| Chiudere un foglio dal basso con l'uscita animata | `useLeaveSheet` in `common/leaveSheet.ts` |
| Word ed Excel letti a testo | `shared/office/` (`.docx`, `.xlsx`, grafici); vecchi `.doc` e `.xls` con `main/oldOffice.ts`, in un thread a parte |
| Un lavoro pesante che non deve bloccare | un `Worker` con `?modulePath` e limiti di tempo e memoria, come `main/javascriptRunner.ts` e `main/oldOffice.ts` |
| Un PDF da creare o cambiare (pagine, moduli) | `@cantoo/pdf-lib`, solo nel thread di `main/pdfRunner.ts`; per disegnarlo `pdfjs-dist` (`chat/PdfThumb.tsx`, `viewer/PdfPages.tsx`) |
| Zoom di un'immagine | `viewer/ZoomStage.tsx` |
| Cercare parole in un testo aperto | `common/FindBar.tsx` con `common/findField.ts`; nel visualizzatore `DocumentFind` e `SearchedText` |
| Un PDF che può avere la password | `openPickedPdf` in `pdfPassword.ts` (pagina), `askPdfPassword` in `main/pdfPassword.ts` |
| Cambiare le parole di un Word tenendo tutto il resto | `shared/office/docxTranslate.ts`; titoli e tabelle di un PDF `shared/pdfLayout.ts` |
| Testi in due lingue | `useLanguage()` |

Chi aggiunge un pezzo comune aggiorna questa tabella.


## Quando si tocca una parte scritta a mano

Se si sta correggendo per la seconda volta un comportamento che un pacchetto fa già (fuoco, trascinamento, ripetizioni di calendario…), lo si dice e si propone la sostituzione, invece di aggiungere un'altra toppa.
