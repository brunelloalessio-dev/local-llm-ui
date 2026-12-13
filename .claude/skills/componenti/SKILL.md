---
name: componenti
description: Cosa c'è già di pronto in Fioca e quando prendere un pacchetto open source. Da leggere prima di scrivere un componente, un hook o una funzione non banale, e prima di aggiungere una dipendenza.
---

# Prima di scrivere un pezzo

In quest'ordine, fermandosi al primo sì:

1. **C'è già nel progetto?** Guarda la tabella qui sotto, poi `components/common/`, `app/` e `src/shared/`.
2. **Lo fa una libreria già installata?** `package.json`: i pacchetti Radix, `pdfjs-dist`, `highlight.js`, `react-markdown`, `mermaid`, `qrcode-generator`, `lucide-react`. E il browser o Electron stessi (`Intl`, `<details>`, API di sistema).
3. **C'è un pacchetto fatto apposta?** Si cerca in rete, non a memoria: licenza MIT, BSD, ISC o Apache, ultimo rilascio, peso con le dipendenze. Si **propone** in due righe con il parere («lo uso» / «meglio scriverlo») e si aspetta il sì.
4. **Si scrive**, piccolo, e se servirà ad altri va in `common/` o `shared/`.

## Cosa c'è già

| Serve | Usa |
| --- | --- |
| Finestra, foglio, velo modale | `common/Modal.tsx` (Radix Dialog); il foglio pronto è `common/Sheet.tsx` |
| Tooltip | `common/Hint.tsx` (Radix Tooltip), scorciatoie con `common/shortcutKeys.ts` |
| Menu a tendina | `common/Select.tsx`; menu di azioni con `@radix-ui/react-dropdown-menu` |
| Tasti, campi | classi `btn`, `btn-icon`, `.field` |
| Icone | `lucide-react` |
| Testo da fuori | `shared/validate.ts`, limiti in `shared/limits.ts` |
| Confronto di testi | `shared/lineDiff.ts` |
| Zoom di un'immagine | `viewer/ZoomStage.tsx` |
| Testi in due lingue | `useLanguage()` |

Chi aggiunge un pezzo comune aggiorna questa tabella.

## Candidati già valutati

L'analisi del 13/12/2026 (pacchetti, pesi, scartati e perché) sta nel piano privato, `piano/25-componenti-open-source.md`: si guarda prima di rifare la ricerca.

## Quando si tocca una parte scritta a mano

Se si sta correggendo per la seconda volta un comportamento che un pacchetto fa già (fuoco, trascinamento, ripetizioni di calendario…), lo si dice e si propone la sostituzione, invece di aggiungere un'altra toppa.
