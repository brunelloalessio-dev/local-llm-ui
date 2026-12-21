# Guide to Fioca

To install it: [Installation](installation.md). To choose a model: [Which model](models.md).

Here «the computer» means the one Fioca is installed on, Mac or Windows.

- [A word about language](#a-word-about-language)
- [The first time](#the-first-time)
- [The model](#the-model)
- [Writing](#writing)
- [Asking well with a small model](#asking-well-with-a-small-model)
- [Attachments](#attachments)
- [Answers](#answers)
- [Context](#context)
- [The digest](#the-digest)
- [My instructions](#my-instructions)
- [Lists to tick](#lists-to-tick)
- [Automations](#automations)
- [The Calendar](#the-calendar)
- [The plan](#the-plan)
- [Long searches, diagrams and memory](#long-searches-diagrams-and-memory)
- [Texts to revise, changes to files and programs](#texts-to-revise-changes-to-files-and-programs)
- [Coding: working on a repo](#coding-working-on-a-repo)
- [External tools](#external-tools)
- [Web and what is read on the computer](#web-and-what-is-read-on-the-computer)
- [History and projects](#history-and-projects)
- [Where your data is](#where-your-data-is)
- [Asking from other apps, on the computer](#asking-from-other-apps-on-the-computer)
- [The model's tools and web search](#the-models-tools-and-web-search)
- [Photos, ratings and sharing](#photos-ratings-and-sharing)
- [Writing to Fioca from Telegram](#writing-to-fioca-from-telegram)
- [From other devices](#from-other-devices)
- [Who made it, and the license](#who-made-it-and-the-license)
- [Updates](#updates)
- [Common problems](#common-problems)

## A word about language

Fioca is being translated. First run, the chat, the sidebar, Settings, the connection screens, automations, projects, notifications, menus, dialogs and the messages of the computer already appear in English if your device is not set to Italian. In this guide, buttons and menus are written with their Italian name in bold, followed by the English meaning (which, for the parts already translated, is what you see on screen).

It is not only the screens:

- Fioca asks the model to answer in the language of your message. Its instructions are written in Italian, and how reliably models follow this has not been tested: if an answer comes in Italian, ask for your language in the message or in **Come rispondere** (How to answer) in the settings.
- With Fioca in Italian, web search asks for Italian results first and tries worldwide if it finds nothing; in English it searches worldwide.
- Reading aloud follows the language of Fioca, Italian or English. Dictation listens in the language of the message box, Italian or English.
- The ready-made digest asks for news from Italy and the world.

## The first time

On a brand new installation you first see **Perché Fioca** (Why Fioca: the name, in short; **Why?** opens the rest), then two questions, one per screen: **Quanto restano le chat?** (How long are chats kept?, already selected: forever) and **Chi può entrare?** (Who can get in?, already selected: anyone on your Wi-Fi). The choice has a filled dot and also moves with the arrow keys. You can change both later in the settings.

First run, the chat, the sidebar, Settings, the connection screens, automations and projects appear in Italian or English, following the device language; menus, dialogs and notifications follow the computer’s. In **Impostazioni** (Settings) › **Generali** (General), **Lingua · Language** fixes it for everyone. With **Automatic**, what the computer writes (errors, activity lines, the steps above an answer) follows the language of the computer, on the phone too. The model answers in the language of your message, whatever the language of Fioca. Web search and **Leggi** (Read aloud) follow the language of Fioca: in English they search worldwide and read in English.

Then **Prepariamo Fioca** (Let's set up Fioca) opens: it checks Ollama, the model, web search and your phone, and has buttons to fix them ([how it works](installation.md#the-setup-checklist)). If something is wrong, **Perché non funziona?** (Why doesn’t it work?) appears at the top, listing only that: the model, the port, the home network, the Calendar, Reminders or Python. Once closed it does not come back by itself: you open it again from **Impostazioni** (Settings) › **Controlla che sia tutto a posto** (Check that everything is fine). Downloading and installing can only be done on the computer, not from the phone.

In **Impostazioni** (Settings) the switches save at once (if saving fails they go back and a line says so); text fields wait for **Salva** (Save).

**Prime prove** (First tries), at the bottom of the left bar, are six things to try: a question, a news item from the web, a photo, a PDF, something to remember, Fioca on your phone. **Prova** (Try) writes the request in the message box; the tick appears when the answer arrives.

At the top of Settings there is a search field: type a word and only the settings that contain it stay, from every tab; each tab groups its settings under short titles. In Settings › General › **Aspetto di questo dispositivo** (Look of this device) there are **Misura del testo** (Text size: Small, Normal, Large), **Tema** (Theme: Dark, Light, Paper, High contrast, Like the system), **Movimento** (Movement: Like the system, or Less, which turns animations off), **Carattere** (Typeface: Normal, or Easy to read: plainer letters with more space between letters and words, useful with dyslexia) and **Suono a risposta finita** (Sound when a reply is done, off to start with). They are kept per device: the phone can have bigger text than the Mac. Small is not offered on the phone, because Safari would zoom into the fields.

## The model

Out of the box, Fioca talks to Ollama at `http://127.0.0.1:11434` and uses `gemma4:26b-a4b-it-qat` with a context of 16384 tokens. That is meant for a computer with 24 GB of memory: with less, choose a [smaller model](models.md).

The dot at the bottom left says whether Ollama is running and whether the model is loaded in memory: **Ollama attivo** (Ollama running), **Modello non caricato** (Model not loaded), **Ollama non attivo** (Ollama is not running). If it is not loaded, the first answer can take a minute. **Libera la memoria** (Free memory) takes the model out of memory when you are done: it stays installed. In Settings › Model, **Quanto resta acceso** (How long it stays loaded) unloads it after 5 minutes of silence, after 30 (as it already did) or keeps it until you use **Libera la memoria** (Free memory). With an Ollama Cloud model nothing is said about memory, because it is not loaded on the computer. At the top of Settings › Model, **Model memory** says which models are in memory and how much they take of the computer's memory, with the same button.

You can choose the other models installed in Ollama, including Ollama Cloud models after `ollama signin` (the key stays in Ollama). The model you pick under the message box applies to that chat and becomes the model for new chats, automations included. An automation can have a model of its own (**Modello** field in its sheet): for example the digest on a bigger one. Switching model at every run costs a few seconds and the memory it needs.

The line under the message box always says where the chat goes: **Resta su questo computer** (Stays on this computer; on the phone **Resta sul computer di casa**, Stays on your home computer) or **Va online:** (Goes online) and where, for example with an Ollama Cloud model. If the server is another computer at home (an address like `192.168.…` or a name ending in `.local`) it says **Resta nella rete di casa:** (Stays on your home network) and which one. The **context** figure can be clicked: a small sheet says how much the instructions and tools take, how much the chat takes and how much room is left, and where Fioca starts offering to summarise. Web searches leave the computer anyway: on the phone the line says so when **Web** is on.

In Settings → Model there is the list of Ollama's models on this computer, with the space they take and what is left on the disk: **Use** picks one for new chats, **Delete** removes it after a confirmation (not the one in use, and only from the computer). A chat made with a deleted model has to be continued with another one. Next to the size a word says whether it fits in the computer's memory (or the video card's, if Fioca can read it): **Entra** (fits) up to 60%, **Al limite** (tight) up to 80%, **Troppo grande** (too big) above. It is only a hint: nothing is blocked. To **download a new model**, at the bottom of the model menu under the box there is **Scarica un modello…** (Download a model…, only in the computer's window, with Ollama): it opens a list of models that suit Fioca, the one suggested for this computer first, with its weight, the same word on how it fits and a line on what it is good at, plus a **Search Hugging Face** field (GGUF results with a guessed weight: the text you type leaves the computer, and the window says so) and a field for the name of any other Ollama model, under which «about N GB» appears when the name says its size. On a Mac with an Apple chip, a model Ollama also has for its MLX engine appears twice, with «MLX version, faster on this Mac»: the MLX one comes first only when it fits easily in memory, otherwise right after (on a 24 GB Mac `gemma4:26b-mlx`, 18 GB, turned out slower than the usual one). **Scarica** (Download) shows the progress (with **Ferma**, Stop); at the end the model is in the menu and **Usalo in questa chat** (Use it in this chat) puts it in the open chat. The model of new chats does not change. **Prova** (Try, only from the computer) asks the model twelve fixed questions and says how often it picks the right tool and how many seconds it takes: it loads the model, and takes a couple of minutes. The outcome stays, with its day, in **Settings › Data › How the models are doing**, and the model's row says when it was tried. As soon as you write something in the box, if the chat's model is not in memory, Fioca starts loading it: a small candle under the box says «Loading…», and the first answer comes sooner. If the chat's model is not in memory yet and the computer has little free memory, a line above the box says so before you send: closing a few apps helps.

In the settings you can switch **Server del modello** (Model server) to a server in the OpenAI format (`/v1`). If LM Studio or Jan are already open on the computer, Fioca finds them by itself: choose **Formato OpenAI** (OpenAI format) and tap “Use…” (with Jan, turn its local server on first and leave it without a key). In both, set the context of the model to at least 16,000: [how to](models.md#with-lm-studio-or-jan). For LM Studio it is usually `http://127.0.0.1:1234/v1`, with no key. OpenAI and OpenRouter need a key: it stays on the computer, encrypted by the system, and the phone never sees it. If the address is not your computer, your chats leave it and the line under the message box says so. With an OpenAI-format server the dot only says whether it answers, and you see the reasoning only if the server sends it.

## Writing

- **Enter** sends, **Shift+Enter** starts a new line. The square stop button, or **Esc**, stops the answer: what is already written stays, and **Continua** (Continue) under the answer takes it up from there. The same if Fioca closes or freezes while writing, or the computer switches off: the answer is saved every 15 seconds and, when Fioca opens again, under what was already written there is «Fioca closed while it was writing.» with **Continua**.
- ⌘K (Ctrl+K on Windows and in the browser) opens a box to jump to a chat, even by a word written inside it, or to a command: New chat, Settings, Automations, Lists, Collection, First tries. Under **Le tue cose** (Your things) it also finds the entries of the lists, the documents of the projects (by name), the meetings, the text of the instructions and what is in the Collection. Arrows to choose, Enter to open, Esc to close. Hovering a button that has only an icon shows what it does, with its shortcut if it has one.
- In the app window, ⌘F (Ctrl+F on Windows) searches the chat, the **Vista** (View) menu makes the text bigger, and the window reopens where you left it. On Windows press **Alt** to show the menu.
- In the message box, the **up arrow** (with the cursor at the start) brings back the messages you already sent in that chat, one at a time; the **down arrow** goes forward again, ending on what you were writing.
- **A draft per chat:** what you are writing stays in its chat even if you open another one, and a small pencil marks it in the sidebar. It stays on that device.
- **?**, outside the message box, shows the list of keyboard shortcuts (also in ⌘K, as «Keyboard shortcuts»).
- At the top right are search, the pen and the **⋯** menu (share the chat, temporary chat, Coding, what stays on the computer; on the phone search too). The pen starts a new chat (⌘N on Mac, Ctrl+N on Windows). The previous conversation rises as sparks into the candle, which then follows your mouse or finger and brightens as you type. If your system is set to reduce motion, everything stays still.
- **Web** is on for new chats. The model searches for facts and news, not to rewrite or explain. While it works, next to the candle you read what it is doing and the sites it reads appear one by one. When the answer is done a single line stays above it, for example **Ragionato 12 s · Ho letto 3 pagine** (Thought for 12 s · I read 3 pages), which you can open; the sources are underneath. At most 8 rounds.
- **Ragiona** (Think) adds a step of reasoning before the answer. It is slower.
- On the phone Web, Reasoning and Plan are behind a single button next to the model: it shows the icons of those switched on.
- For sums the model has a calculator, even with **Web** off. Above the answer appears **Ho fatto i conti** (I did the sums): open it to read the numbers it used, which is the thing to check. This needs a model that can use tools.
- Besides sums (square roots and logarithms too), the model has tools the program runs exactly: **unit conversion** (lengths, weights, temperatures, bytes…; not money), **dates** (differences, deadlines, working days, Italian holidays with Easter) **time zones and hours worked**, **numbers in letters** and **word and character counts**, **loan payments and compound interest**, and **checks of JSON, CSV, tables, IBANs, VAT numbers and Italian tax codes** (whether they are well written, not whether they exist; it also reads the date of birth from a tax code). Also: a **date said in words** («next Tuesday at 3», «in three weeks») becomes an exact date; **statistics** over a list (average, median, deviation, mode, percentile); on Excel and CSV sheets, **totals by group** («by category», or by month when the column holds dates); **equations, linear systems, derivatives, simplifying and areas** (the «risolvi» tool: exactly up to the second degree, by numbers beyond, and it says so); **phone numbers** checked and written with their prefix. They show as steps above the answer, with the result inside.
- The kind of answer and the model are chosen in the capsule under the message box. **Chat** is ordinary questions and answers. **Digest** (news round-up), **Recap** (summary of a period) and **Analisi** (comparison of sources) produce a report; they follow the instructions in `Documents/llm-locale/prompt_sistema.md` in your home folder, if that file exists, otherwise the ones inside the app.
- The microphone, next to **Ragiona**, takes dictation in the language of the message box (Italian or English). **On a Mac with macOS 26 or newer**, in Fioca's own window it uses Apple's speech recognition, entirely on the computer; macOS asks for the microphone the first time, and the speech model for the language must be installed (System Settings › Keyboard › Dictation: Fioca does not download it). Where that is missing, the browser's recognition is tried, and your voice may leave the computer. In the window on Windows, or without Apple's, use your system's dictation: Windows key + H, or System Settings › Keyboard › Dictation on a Mac. **From the phone** the button says «not enabled yet»: it needs an https address; for now use the keyboard's microphone.

The model always receives today's date and the time of each message, in the time zone of the computer Fioca is installed on.

## Asking well with a small model

A model running on your computer is smaller than the online ones: it does better with narrow requests.

- **One thing at a time.** «Summarise this text», then «now make it three points for an email» works better than one message with four requests.
- **Say what the answer should look like.** «In five lines», «as a list», «as a table with three columns»: the model should not have to guess.
- **Put the text in the message, or attach it.** It does not know your files or your work until you give them.
- **An example beats an explanation.** Write one line the way you want it and ask «do the same for these».
- **For sums, dates and units, let the tools do it:** ask «how many working days between the 3rd and the 28th?» and read the step above the answer.
- **If the answer drifts, correct it and try again** with a short message («shorter», «in English»), or use **Retry with…**.
- **Quick commands.** Type **/** in the message: under your saved instructions the commands **/new**, **/web**, **/think**, **/plan**, **/summarise-chat** and **/model** (with a model name) appear. They act on the chat and never go to the model; an instruction of yours with the same name wins.
- **Not sure where to start?** Type **/esempi** (or **/examples**) in the message: a list of well-made requests opens, and a click puts the text in the box, with the parts in brackets for you to change.
- **A request you repeat often** becomes a procedure (menu **More › This chat › Save as a procedure**, or **My instructions**).

## Attachments

The **+** attaches a **Foto** (photo) or a **Documento** (document): up to four photos and up to four documents per message. On a computer you can paste photos into the box and drag a file onto the chat; on the phone you take the photo or pick it. **Fotografa una finestra…** (Photograph a window, only on the computer) shows the open windows: you press one, and a single picture of it goes in the message, which already begins with “In this window, where do I click to …”; the model looks at it and explains the steps, it never clicks. It needs a model that sees pictures, and when the model is online the sheet says so first. The first time, macOS asks for the permission: **System Settings › Privacy & Security › Screen Recording**, then quit and reopen Fioca. On Windows nothing is needed. On the Mac there is also **Da iPhone** (from iPhone, photo or scan): a small window opens, right click, “Import from iPhone or iPad” (Continuity Camera: iPhone nearby, same Apple account). Next to an attached photo the **pencil** opens it large to mark it: **Cerchio** (Circle) and **Freccia** (Arrow) tell the model where to look, **Copri** (Cover) blackens a private part, which is no longer in the photo that is sent. The arrow takes the last mark back, **Fatto** (Done) puts the marked photo in place of the other. After a question such as «where do I click to…» on a photographed window, under the answer there is **Fatto, e adesso?** (Done, what now?): it photographs that window again, once, and asks for the next step; **Ho finito** (I'm done) ends the guide. In the small quick window the camera takes the window you were looking at (**Un'altra**, Another, goes to the next one), and opened again half way through a guide it is as you left it.

- The model looks at a **photo** in that message. It stays visible in the chat, but the model does not see it again in later messages.
- A **document** is a PDF, a Word (`.docx`) or Excel (`.xlsx`) file, or a text file, up to 20 MB: 150,000 characters are read and, of a PDF, the first 120 pages. From a Word file come also headers and footers, the notes (with «[nota 1]» where they are), the comments with who wrote them and the words they are about, text boxes and the numbers of charts; from an Excel file also the hidden sheets (marked as such), the comments of cells and the charts, and a merged cell repeats its value on each row. The old `.doc` and `.xls` are read in the computer's window (not from the phone: there, save it as `.docx` or `.xlsx`). In a PDF each page that was read is marked `[pagina N]`: if an answer cites a page, that number comes from there. In the computer's window, if the PDF is still where it was, the citation becomes a «p. 2» chip and a click opens the PDF at that page (it is the last PDF attached before the answer). On the phone it stays plain text. This is not yet tested with a real model, nor with several PDFs in the same chat. Its text stays in the chat's context, so you can ask more questions. A scanned PDF, with no text in it, is attached as photos of its pages instead (up to 4, with a model that sees images). With an Excel or CSV file Fioca does the sums: for “how much did I spend on diesel?” the model picks the column and the rows, and sum, count, average, minimum or maximum are exact; above the answer it says which column was computed, with the rows counted and left out. With a single document and an empty box a button may appear, **Add up**, **Deadlines** or **What do I do?**, which sends the question. An Italian **e-invoice** (XML, also `.p7m`) is written out in a few lines: supplier, customer, lines, taxable amount, VAT, total and due date. The signature is not checked. A **saved e-mail** (`.eml`) is written out with sender, recipients, date, subject and text; for an HTML-only message the text is kept, and the e-mail's own attachments are not read.
- **Looking at what you attached:** click a photo to open it full window (pinch, Ctrl and wheel, double click, drag); click a document to turn the pages of a PDF, or to read the text Fioca took from it. **Show in folder** opens where the file is. Fioca only remembers where it was: move it and the text is what remains. It works for files attached from the computer's window; from the phone you see photos and text.
- After dictating, **Tidy up** appears under the box: the everyday model removes hesitations and adds punctuation, and you see the text before and after. The box changes only with “Use the tidied text”.
- A **voice memo** (`.m4a`, `.mp3`, `.wav`…) is attached like a document: on the Mac, with macOS 26 and the Italian speech recognition installed (System Settings › Keyboard › Dictation), Fioca writes down its words on the computer, with no internet, and offers “Summarize this recording…” in the message. On Windows it needs whisper.cpp: put `whisper-cli.exe` and a `ggml-….bin` model in the `whisper` folder of Fioca’s data. Fioca hands it the sound as `.wav`, the only format it reads (up to 30 MB per file). An automation watching a folder also transcribes new memos (on the Mac).
- Of **Word** it reads text, lists and tables; not headers, footnotes, comments or pictures. Of **Excel** the visible sheets, with the formula results saved in the file (Fioca does not recalculate); dates written as 2026-03-15; no charts or hidden sheets. Old `.doc` and `.xls` files, and files with a password, cannot be read.
- **Recipes:** ask for a recipe and a card appears. **−** and **+** change the number of people and the amounts are worked out again (eggs and spoons in halves and quarters); cooking times and the size of the tin are up to you. A time written in a step («18 minutes») is a button that starts a timer: it appears at the end of the chat, rings with the page closed too, and can be cancelled. **Metti in lista** (Add to the list) adds the ingredients, with their amounts, to the **Spesa** (Shopping) list.
- **Presentations:** attach a document, or name the subject, and ask «make me 6 slides». The card shows them in small, the first one as the cover: tap one to correct its title and points (one per line), or press **Remove this one**. **Save .pptx** writes the file, on a white background, to open and finish in PowerPoint or Keynote; it has no pictures or themes.
- **Replying to a mail:** paste the text of a mail, or attach the `.eml` file and press **Rispondi** (Reply). On the card you correct recipient, subject and text; **Apri in Mail** (Open in Mail; on Windows «in the mail program») opens your mail program with the draft, **Copia** (Copy) takes the text. Fioca never sends anything: you do. If the text is too long to go by itself, it is already copied: paste it. From the phone the mail of the phone opens.
- **Saving a contact:** send the photo of a business card, or a text with someone's details, and ask «save this contact». On the card you correct the fields (a photo can be misread): under the number it says whether it can exist and how it is written with its prefix. **Scarica contatto** (Download contact) saves a `.vcf` file that the address book of the phone and of the computer opens. It works from the phone too.
- **Signing a PDF:** with a PDF attached ask «I want to sign it», then **Add the signature**. Draw it on the white sheet keeping the mouse or the trackpad pressed, or take it **From a photo** of a white sheet. It lands at the bottom of the last page: drag it where it goes, pull the dot to change its size, move between pages with the arrows and **Add it here too** when more pages need it. With **Keep it for next time** it stays on this computer, locked and out of the copies; to have it forgotten, **Draw it again** and untick the box. It is a drawing, not a digital signature: where the law wants one, it is not enough.
- **Photos to PDF and page numbers:** send the photos of a document and ask «make a PDF of them»: every photo becomes an A4 page, and they can be joined to the attached PDFs. On every PDF card the menu **No numbers** adds page numbers, in the middle or on the right.
- **PDF card:** with one or more PDFs attached, ask «join them into one», «keep pages 1-3 and 5», «turn the second page», «divide it in two» or «fill in the form: my name is…». The pages appear small under the answer: tap one to turn it or take it out. For a form there are its fields, to correct before saving. You write the new PDF yourself with **Save PDF…**, wherever you like (when dividing, you choose the folder); the attached one never changes. It works from the window on the computer, as long as the attached file is still where it was. A PDF with a password does not open, and the copy of a signed PDF loses its digital signature; if you join or divide a PDF with a form, in the new one the answers can be read but no longer changed. The card says so.
- **Study cards:** with a document attached, ask to review it or for a quiz. Under the answer come questions and answers, one at a time: **Show the answer**, then **I knew it** or **Review again**. At the end it says how many you knew, and **Review** goes over the missed ones only. The missed ones are remembered: from the chat’s menu, **Study cards** opens the deck again and **Review the missed ones** only those, even another day. They stay in the chat, so they stay in the copies too. **Quiz me:** under each question you can write your answer; **Correct** shows the card's answer with the words that were missing («Missing: 1648») or says everything essential was there. Fioca compares them word by word, without the model: it works from the phone and offline too.
- If it does not fit whole (about 39,000 characters with the default context) the box says **lo leggo a parti** (read in parts): the model takes notes on each part and answers from them. It takes longer, and in later messages it remembers the notes, not the text.

### Files and folders on the computer

In the app window, on the computer, you can also write in your message the path of a file or folder (or a `file://` address). Before sending, Fioca asks permission and shows what it is about to open: **Consenti** (Allow), **Invia senza leggere** (Send without reading) or **Annulla** (Cancel).

- It reads the contents of a file as if you had attached it: PDFs, Word (`.docx` and the old `.doc`), Excel (`.xlsx` and the old `.xls`), text (code too) and photos.
- Of a folder it reads the files in that folder: text, PDF, Word (`.docx`, `.doc`) and Excel (`.xlsx`, `.xls`), up to 20 files and 150,000 characters. Folders inside, and files of other kinds, stay names. If the text does not fit the context, it is read in parts, like a long document.
- The model cannot open anything on its own, and you cannot ask for this from the phone.
- If that chat's model is online, the permission box says that the contents will leave the computer.
- What it reads is saved in the chat, like an attachment.

To copy a path: on Mac, ⌥⌘C in the Finder; on Windows, right-click and **Copy as path**. You can also just drag the file onto the chat.

## Answers

A **table** sorts when you tap a column's name: once ascending, twice descending, three times back as it was; numbers, euros, percentages and dates sort by value. From six rows up the lens next to **CSV** opens **Filtra** (Filter): the rows that contain every word you type stay, with how many they are. **Copia** and **CSV** take the rows as you see them. **Foglio** (Sheet) opens the table full screen as a spreadsheet: double click (or type) on a cell to change it, Enter to keep it; the formulas are **SOMMA**/SUM, **MEDIA**/AVERAGE, **MIN**, **MAX**, **CONTA**/COUNT, **ARROTONDA**/ROUND, **SE**/IF (`=IF(C2>50,"dear","ok")`), **SOMMA.SE**/SUMIF and **CONTA.SE**/COUNTIF (`=SUMIF(B2:B9,"Home",C2:C9)`, also with `">50"` and `"*light*"`), **CERCA.VERT**/VLOOKUP (with `FALSE` at the end it wants the exact value), **OGGI**/TODAY, **GIORNI**/DAYS, **DATA.DIFF**/DATEDIF (with `"Y"`, `"M"` or `"D"`) and sums with cells (`=C2*1.22`, or `=B2-A2` for the days between two dates), and the **fx** bar shows the formula of the chosen cell. Below there is an empty row for totals. Tap the letter of a column to sort the table (totals stay at the bottom), to add or remove a column; the number of a row to add or remove it: formulas follow by themselves. ⌘Z (Ctrl+Z on Windows) or the arrow on top takes a change back. **Scarica .xlsx** (Download .xlsx) saves the sheet with its formulas, which Excel computes again. Changes stay there, and the chat is not changed; to keep them press **Tieni** (Keep), see **Collection**. The same from the **Scarica** menu of the expenses table, with **Apri come foglio** (Open as sheet). An **attached** Excel or CSV opens the same way: tap the file in the message, then **Apri come foglio** (with several sheets, a menu lists them); the formulas of the file arrive as results, and of a long sheet the first 499 rows open. Between the values of a formula both `;` and the comma work: `=SOMMA(A1;2)` and `=SUM(A1,2)`. Its **Copia** (Copy) button at the top: pasted into Excel, Numbers or Google Sheets it fills the cells. A cell the sheet would calculate as a formula (for example one starting with `=`) arrives with an apostrophe in front, so it stays text.

Under every answer there is **Copia** (Copy), (on the last one) **Rifai** (Redo) and **Riscrivi** (Rewrite), and an **Altro** (More) menu. In **Altro** the frequent things are in sight (**Leggi**, Read aloud; the bookmark; **Ricontrolla**, Check again) and the rest is in three groups: **Condividi ed esporta** (Share and export: the answer as .md, .pdf or .docx; the whole chat as .md, .html, .pdf or .docx; the Word file has plain headings, lists and code; PDF and Word only from the computer), **Vota la risposta** (Rate the answer) and **Questa chat** (This chat: what was decided, continue from here, **Dirama**, Branch). In the menu of a chat in the list, **Aggiungi qui una chat** (Add a chat here) puts another one at the end of it and sends it to the Bin. Above a table, **CSV** saves it as a file. The buttons are all alike; on an old answer, on the computer, they appear when the pointer is over it (on a phone they are always shown). The last answer also has:

- **Rifai**, which writes another one and keeps the two before it: the arrows move between them, with the name of the model that wrote each. The arrow next to Rifai redoes it with another model (the chat then keeps it). The model remembers the latest one.
- **Riscrivi** (Rewrite): **Più corta** (Shorter), **Più lunga** (Longer), **Più semplice** (Simpler) and **Traduci** (Translate: Italian, English, Spanish, French, German) redo the last answer without you having to ask. The chat shows no request of yours; the earlier answer stays among the versions, so you can go back. Under a translation, **Accanto all’originale** (Beside the original) shows the two versions side by side, paragraph by paragraph.
- **Leggi** (Read aloud, which turns into **Stop**), on the last answer only. With the system's voice; on the computer, if you downloaded **Natural voice for «Read aloud»** in Settings › General (Piper, about 300 MB, once), with a more natural voice, still without the internet. **Remove** deletes it.
- **Confronta** (the two-column icon next to the version arrows): puts an earlier version and the one in the chat side by side; **Keep this one** puts the earlier one in the chat and the one that was there takes its place, so you can go back. If the two texts have the same number of paragraphs (a translation, say), the paragraphs line up row by row; on a phone the two columns stack.
- **Metti un segnalibro** (Add a bookmark), in **Altro**: typing «bookmarks» in ⌘K lists them all, from every chat, and any other word also searches their text. On the computer, if the open chat has some, a star with their number in the top bar lists them and takes you to the message.
- **Apri a lato** (Open to the side), in the menu (⋯) of a chat in the list, by dragging it to the right edge of the chat, or with ⌘-click (Ctrl-click on Windows): it puts that chat in a panel on the right of the open one, with its messages and its own box. It is a real chat: what you write stays. The **+** attaches photos and documents there too. The panel stays while you open other chats in the middle; **⤢** brings it to the middle, **×** closes the panel and the chat stays in the list. The computer answers one chat at a time, so one waits for the other; under the box it says where the questions go and, when the two chats use different models, which one answers. Cards to press (an event, a PDF) are used by opening the chat in the middle. It needs a window at least 900 px wide: it is not on the phone.
- **Chiedi a margine** (Ask on the side), in **Altro › Questa chat**: a quick question about that answer, which the model has in front of it. On a wide window it sits in a panel on the right, on a narrow one and on the phone in a sheet from the bottom; the chat stays open and unchanged. The side answer shows the searches, the sources and the cards that ask for permission (Calendar, documents, external programs). **Chiudi** (Close, or a touch outside the sheet) throws it all away; **Tieni** (Keep) turns it into a real chat, titled by the question, and opens it: at the top there is **Apri la chat originale** (Open the original chat).
- On the phone, sheets that rise from the bottom also close when pulled down by the handle at the top.
- **Dirama** (Branch), in **Altro** under every answer: copies the chat up to that answer into a new chat, and the original stays as it is.
- **Continua da qui con un riassunto** (Continue from here with a summary), in **Altro** (from the third answer on): the model summarises the chat up to that answer and a new chat opens that starts from the summary, for a chat that has grown long. At the top there is a card with the name of the earlier chat, **Apri la chat originale** (Open the original chat) and the summary. The original does not change. With an online model it is not possible if the chat holds readings from the Calendar, a repository or external programs.
- **Ricontrolla** (Check again), in **Altro**: the model reads the answer again, fixes what it finds and ends with a «Check:» line.
- **Cosa ho deciso finora** (What I decided so far), in **Altro**: a side panel gathers the decisions, the things to do and the facts of the chat. The first time it writes them on its own; **Aggiorna** (Update) writes them again, **Copia** (Copy) copies them.
- After a **thumbs down** on the last answer you can say **what was wrong** (wrong, made up, too long, no tools): the reasons are counted in Settings › Data, **How the models are doing**.

If an answer stops on an error, a card under it says what happened and **what you can do**, with the right buttons: try again, open the settings, pick another model or continue from where it stopped. If the same model fails twice in a row, there is also **Try again with** a smaller model among those installed (one already in memory first): it redoes the answer with it, and the chat keeps it. The choice also looks at the kind of request: it leaves out the models that lately failed often on that kind, and with a photo or with the web it prefers the ones that, according to Ollama, see pictures or use tools.
Under an answer there can be up to three follow-ups you can tap, which arrive a moment after the text.

Your last message has **Modifica** (Edit): it goes back into the box and, when you send it again, the answer is replaced.

Select a passage in an answer and three buttons appear: **Rifai** (Redo), **Traduci** (Translate: with Fioca in English, English into Italian and any other language into English) and **Chiedi su questo** (Ask about this). **Rifai** rewrites only that passage inside the answer: it fades while the model writes, then the new passage stays underlined in amber and **Annulla** (Undo: puts the earlier answer back, which is kept among the versions anyway) and **Va bene** (Keep) appear above the box. If the passage cannot be found in the answer (inside a table, or repeated word for word), it comes as a new message. At the top right, the share icon shares the whole chat and the magnifying glass searches inside it.

Images that the model quotes from the web appear as links: they are not downloaded by themselves.

**Reading mode.** On a long answer, **Altro › Modalità lettura** (More › Reading mode) opens it on the whole screen, with bigger text and, if it has headings, an index to jump between them. **Chiudi** (Close) or Esc closes it.

**Comparing two documents.** Attach two files and tap **Confronta** (Compare): the removed and added sentences show beside the chat, with arrows to move from change to change. No model is used, so it is instant and exact. The first attachment is the “before”.

**Questions with buttons.** When a fact is missing and the possible answers are few (a unit, a language, which of several things), the model can ask with a **Question** card under the answer, with two to four choices: a tap, or keys 1 to 4 on the computer, sends it as your message and the answer starts again from there. You can also write your own answer. Afterwards the card says «You chose: …». In automations the model picks the most sensible one and says so; on Telegram it lists the choices in the text. The model does not always use it: sometimes it asks in the text.

**What changed between two texts.** With two Word files, PDFs or texts attached (say, two versions of a contract), ask “what changed?”: Fioca finds the sentences that entered, left or changed and shows a before/after table, without the model doing the comparison. Two Excel or CSV files work the same way, cell by cell.

**Talk to Fioca.** The button with the waves next to the microphone, **Voce e riunioni** (Voice and meetings, on the computer only), has **Parla con Fioca** (Talk to Fioca, where dictation works): it opens a screen with a candle that follows your voice. You speak, and when you stay quiet for a couple of seconds Fioca sends what you said, waits for the answer, reads it aloud and goes back to listening, without touching anything. **Ferma** (Stop) or Esc closes it all. **In sottofondo** (In the background) puts Fioca aside and leaves a small ball with the same candle above your other windows: drag it where you like, the window button brings Fioca back, the square stops it. The ball does not work on a phone. The candle follows the microphone while you speak; while Fioca answers it follows the rhythm of the words, not the real sound. With less movement chosen the candle stays still and breathes slowly. For a more natural voice there is Piper (see **Leggi**, Read aloud).

**Personal data and online models.** With a model that does not stay on the computer (Ollama Cloud, a server away from home), IBANs, tax codes, e-mail addresses and phone numbers go out as placeholders (`[IBAN_1]`, `[EMAIL_1]`…): the online model never sees them and the real values come back in the answer. Photos cannot be hidden. With a model that stays here nothing changes.

**Conversions.** “Convert 30 degrees” with no scale: Fioca gives the Celsius, Fahrenheit and kelvin readings instead of guessing.

**Figures to check.** Under an answer about a document (attached, or searched among the project documents) a line “Not found in the document:” lists the numbers and dates that are neither there nor in what you wrote. It compares writing, not facts: a total the model worked out is listed too, except the sum or the difference of two numbers the document holds. With a photo in the chat the line does not appear.

The computer writes one answer at a time. The one in progress can be seen, and stopped, from every device.

## Context

The «context» is the model's working memory. On a computer screen, under the message box, **contesto N%** shows how much of it the chat takes. From 70% a warning appears with **Compatta** (Compact): the model summarises the conversation, a piece at a time if it is long, and from then on uses the summary. The messages stay visible and, with a model that stays on the computer, when a detail is missing from the summary the model looks them up again (above the answer, «Ho cercato nelle chat», I searched the chats). With an OpenAI-format server there is no percentage, because the limit is not known; the warning appears only for very long chats.

**Summary by itself.** With **Riassumi da sola le chat lunghe** (Summarise long chats by itself) on (Settings › Model, on to start with), when a chat passes 70% Fioca does not wait for your Compact: after the answer, while you read, it summarises the old part and keeps the latest two exchanges word for word. If you write before it is done, it drops it and answers. Not with an online model, nor in automations. If the same model fails twice in a row in a chat, a notice above the box suggests Compact, a new chat or a smaller model.

## The digest

For a digest on the spot, choose **Digest** in the capsule under the message box and write what you are interested in.

In the settings or under **Automazioni** (Automations), **Digest del mattino** (Morning digest) has it prepared by itself at the time you choose. It is off to begin with. If you switch it on, or change the time, after today's time has passed, it starts tomorrow. Fioca must be open; if the computer was asleep, it starts on waking, within eight hours. If it fails it tries twice more. When it is ready a notification opens the chat (no notification if you are already looking at Fioca). You also find it among your chats. So that it also starts after a restart, switch on **Apri Fioca all'accensione** (Open Fioca at startup) in the settings.

The morning digest uses the sources listed in the settings, those for chats outside projects. For news it looks at newspaper articles, which carry a date.

## My instructions

Ready texts you use often, saved once. Open them from **Le mie istruzioni** (My instructions) in the left bar: **Nuovo testo pronto** (New ready text) asks for a name and the text, **Usa** (Use) puts it in the message, **Modifica** (Edit) changes or deletes it. Typing **/** at the start of the message shows the list above the box: filter by typing, arrows and Enter choose, Esc closes. In ⌘K, typing a word of the name shows them as “Ready text: name” (“Testo pronto: name”). You can save and use them from the phone too. At most 100. The downloaded copy does not include them.

**Requests with blanks.** If the text has blanks in braces, like `Write to {client} about the invoice for {month}`, using it opens a small form with a field for each: **Send** goes once they are all filled, with the values in place. With a procedure, the values reach the model in the message, one line each. The values travel only in the message.

**Procedures.** A procedure is an instruction that is not pasted: Fioca *follows* it to answer the message you write next. **Nuova procedura** (New procedure) asks for a name, a line about what it is for, and the steps, one per line. Pick it from the **/** list (it carries a “procedura” tag) or with **Usa**: “Procedure: name” appears above the box, with a cross to remove it. The steps go to the model with your message; the chat keeps your own text, with the procedure’s name under it. **Esporta** (Export) saves it as a Markdown file with a header (`name`, `description`), like a `SKILL.md`; **Importa un file** (Import a file) reads one. Only the text is read: scripts in a skill folder are never opened or run.

If the steps are **numbered** (`1.`, `2.`…), they become the **plan** above the answer and are ticked as Fioca works, without the model having to write it; with the **Plan** button on, the usual way stays: the plan first, then your «Go». A procedure can also be linked to a **project** (“Starting procedure” field: it applies to the first message of every chat in the project, unless you pick another) and to an **automation** (“Procedure” field: the request follows it at every run). Both fields only appear if you have at least one procedure. With **Keeps a notebook** a procedure remembers something from one use to the next: the model rewrites it at the end, and you read and change it in the form.

**The model picks by itself.** When you pick nothing, the model sees the name and the “what it is for” line of your procedures (up to 20) and, when the request clearly matches one, opens it and follows it (if the message holds every word of the procedure's name, Fioca reminds it at the end): “Following the procedure “name”” appears above the answer, and numbered steps become the plan. Procedures without the line are not shown to it: they are only used when you pick them. This does not apply to automations, which follow their own.

## Translator for two

From the **⋯** menu at the top (or from ⌘K) **Traduttore a due** (Translator for two) opens the screen split in two halves, one for each person. Choose the language of each; whoever speaks writes in their half, and the other reads the translation, large, in their own. On the phone, lying on the table, the far half is upside down for whoever sits in front; on the computer it starts upright, and the arrow in the middle turns it. The languages are Italian, English, French, Spanish, German, Portuguese, Romanian, Albanian, Ukrainian, Arabic and Chinese: how good it is depends on the model. It works only with a model that stays on the computer, and nothing is left when it closes.

## Collection

**Tieni** (Keep), on a table, on a chart (the icon next to the one that copies) or at the top of a sheet, puts it in the **Raccolta** (Collection), which opens from the left bar, on the phone too. On top you choose what to see: everything, only sheets, tables or charts. A kept sheet saves itself while you change it and opens again as it was, formulas included; a table or a chart opens as in the answer. The dots rename it or take it out. It stays even if the chat is deleted, goes into the copies, and is encrypted if you encrypt the chats. There is room for 200 things.

## Lists to tick

Shopping, things to do: **Liste** (Lists), in the left bar, opens your lists. The chips on top choose the list (with how many things are left), the field on top adds, **Nuova lista** (New list) makes another. A tap ticks; ticked things go to the bottom, crossed, and **Togli le spuntate** (Remove the ticked ones) clears them. The grip on the left (on the computer it shows when the pointer is on the row) moves a thing or a list up or down; projects and the two pinned chats, in the bar, are put in order the same way. From the keyboard: space on the grip, arrows, space. They work from the phone too. If you ask «add milk and bread to the shopping», the model proposes a **List «Shopping»** card under the answer: the things go in only with **Add**. The lists stay with the chats: encrypted with them and inside the copies. At most 20 lists of 200 things.

## Automations

These are requests that start by themselves: the news at lunchtime, the week on Monday morning. Open them from **Automazioni** (Automations) in the left bar. Each one is a candle: lit or out.
- **Before an event:** under “When it starts” choose “Before an event” and 5, 15 or 30 minutes. Shortly before each timed event of the Mac’s Calendar, Fioca prepares a five-line card (what it is about, what you said before in your chats and project documents). It needs the Calendar switch on and a model that stays on the computer; web search is off. The event’s title and place go in the message. Guests are not read, for now.

- Six come **ready-made**, with a dashed outline. Besides the two below there are **Weekly digest** (Sundays at 18:00, the news of the last seven days), **News I care about** (weekdays at 8:00, notifies only when there is something new), **This week’s offers** (Saturdays at 9:00) and **Watch a page** (its candle opens the sheet, where you paste the address). If a project has [documents](#history-and-projects), there is also **Month-end closing** (the last working day at 9:00, no web): it searches the project documents for this month’s and next month’s deadlines, payments and renewals and puts them in a table with what, amount, due date, document and page. Fioca writes the table itself, even when the model does not start; if there is room in memory the model adds a comment with what to do. It reads dates such as “15 December 2026”, “1st January 2027”, “15/12/26” and those of an Excel sheet, shows up to 30 rows and says how many are left out. An amount appears when “euro” or “€” is written next to it, or when the Excel column is headed “Importo”, “Totale”, “Amount” and the like; otherwise the column says “missing”. If a document gives an end date and a notice period, the table also has the **last day to cancel** (only when the document has just one of each). For deadlines that matter, check the documents too. If Fioca may propose events, a card under the table ticks the deadlines from today on and adds them to **Reminders** or the **Calendar** (on Windows only the Calendar, by opening a file). Its candle opens the sheet, where you pick the project. The first two: **Notizie a pranzo** (News at lunchtime: every day at 12:30, searches the web) and **La mia settimana** (My week: Mondays at 7:00, no web: it reads the Mac’s Calendar and reminders and sums up your week. If it cannot read them, for example with the Calendar off, it says so and asks about your appointments. One you have already saved keeps its old request). With Fioca in English they are called **Lunchtime news** and **My week**, and their requests are in English; one you have already saved keeps the language it was saved in. Tap the candle to switch one on as it is, or the rest of the line to change it first. If you delete it, it comes back among the ready-made ones.
- **Once a month:** under the days, **Ogni mese** (Every month) instead of the weekdays; the menu picks day 1…31 (in shorter months, the last day), the last day of the month, or the first or last working day (Saturday and Sunday are skipped, bank holidays are not).
- **Away for a while:** at the top of the list, **Pause until…** stops them all until the day you pick. Then they start again by themselves and what was skipped is not made up for; **Resume now** turns them back on at once. From the phone it needs the access code.
- **Accendine una nuova** (Light a new one) asks for a name, the request, a time, the days, the kind of answer, a project (if you have any) and whether to search the web. At most 20. If an automation keeps the model busy for more than 45 minutes (for example with many audio files) it is stopped, and what was already written stays.
- **Folder to watch** (only from the computer's window): at every run the automation reads the new files of that folder, for example “every Monday sum up the new files”. Choosing the folder is the permission; **Remove** takes it away. A phone sees the folder but cannot change it. It reads one level, only text, PDF, Word and Excel files; files already read are not read again, and with nothing new no chat is made. It does not run with a model that is not kept on this computer.
- **Notify me: Only if it changes**: the notification comes only if the answer differs from the last run's (capitals and spaces do not count); the chat is still written, and the first run always notifies. Changing the request starts the comparison again.
- You can also ask for one by writing in the chat, for example “every morning at 8 give me the news”: a card appears under the answer with time, days and request. **Crea** (Create) switches it on, **Cambia** (Change) opens it in Automations to adjust, **No** drops it. Nothing is created without your yes. Chats written by an automation never propose one.
- At the bottom of an automation’s sheet there is its **History**: the latest runs with time, duration and whether they worked, and **Open** to reread the chat of that time. One missed because the computer was off or asleep (past the eight hours in which it starts late by itself) is written there, with **Falla ora** (Run it now) when it is the latest.
- Tap the candle to switch it on or off; tap the rest to change it, delete it or try it straight away with **Prova ora** (Try now).
- **Notebook:** every automation has a notebook of its own, at the bottom of its sheet. At the end of a run the model may rewrite it with what it needs next time (what it has already seen, what to wait for); on every run it reads it back as data. You read and change it; **Undo** (Torna a prima) puts the previous version back. It stays on the computer.
- From the second time it says only what changed since the previous answer. If nothing changed, it says so in one sentence. The first time it writes the whole answer.
- The morning digest is one of them, already in the list.
- They run only with the computer on and Fioca open, with the same rules as the digest: if the computer was asleep, within eight hours. One switched on after today's time has passed waits for the next time. With Ollama, two minutes before Fioca loads the model, so the answer starts on time.
- From the phone you can look at them and try them. To create or change them from there, the **access code** must be on; without it, the ready-made ones are not shown.
- The downloaded copy of your data does not include them.

## The Calendar

Only on the Mac acting as server (macOS 14 or newer). In **Impostazioni** (Settings) › **Strumenti** (Tools), **Calendario** (Calendar) starts off. Once on, the model can read your appointments when you ask («what do I have tomorrow?», «what do I have next week?», «when am I free?»): this week and the next one run from Monday to Sunday. Fioca calculates the free gaps, between 8:00 and 20:00: a gap under 30 minutes is left out, and an all-day event takes the whole day. If that period has more than 60 events, the gaps are not calculated and the model reads a shorter period again. A card, **Read from the Calendar · N events**, appears above the answer and opens to show the list. If that period has more than 60, the card keeps the nearest ones. The Mac asks for permission the first time; you can take it back in System Settings › Privacy & Security › Calendars. If you ask for something that comes back (“every Monday”), the card of the event or reminder has a **Ripeti** (Repeat) menu (every day, week, month, year) that you can change before **Aggiungi** (Add).

**Adding an appointment:** under Calendar, **Proponi eventi** (Propose events) starts off. Once on, if you write “remind me of the dentist Thursday at 9:30” the model does not write to the Calendar: it shows a card with the day, time and title, and the event goes in only when you press **Add** (**Not now** closes it). If the day or the time is wrong, the menu with the date opens a calendar: tap the day, change **From** and **to**, or tick **All day**. It goes into the Mac’s default calendar, or the one you pick from the menu with its colour dot when you have more than one. If you already have an appointment at that time, the card says so in yellow (only with Calendar on; it stays on the card, the model does not read it). The **Alert** menu (15 minutes, an hour or the day before; the model picks it if you say “alert me the day before”) puts a Calendar alert in the event. If you ask for more than one (“dentist and gym”), up to 5 share the same card, one row each and all ticked: untick the ones you do not want, a row’s arrow opens its date and its **Ripeti** (Repeat), and **Avviso** (Alert) and calendar apply to all; **Aggiungi i 2** (Add 2) adds the ticked ones. The same goes for several reminders. It never changes or deletes existing events. Proposing reads nothing, so it also works with Web on or an online model.

**Reminders:** the same switch (now **Proponi eventi e promemoria**) covers “remind me to call Marco tomorrow at 3”. The card has an empty circle instead of the day; with **Add** the reminder goes into the Mac’s Reminders app, in the default list or the one picked from the menu, with an alert at the time given (it also shows on an iPhone using iCloud). The Mac asks for a second permission, Reminders. Fioca does not change or delete the ones already there.

**Reading reminders:** with the **Leggi i promemoria** switch (off to begin with, only on the computer) you can ask “do I have reminders today?”, “what is late?” or “what do I have this week?”. The Mac asks for the Reminders permission the first time. Fioca only reads: it does not tick off or change anything. It does not work with an online model; with web search on it asks first (see below).

- With an online model (for example Ollama Cloud) the Calendar is not read, because the appointments would leave the computer: Settings shows a yellow note.
- With **Web** on, before reading the Calendar or reminders the answer stops and asks: [Web and what is read on the computer](#web-and-what-is-read-on-the-computer). If you switch a chat to an online model, the readings already made are not sent to it.
- Invitations are written by others too: the model reads them as data, not orders.
- If you installed Fioca from the website, the Mac may ask for the permission again after each update: Settings shows a yellow note with an **Open System Settings** button.
- The question cannot be answered from the phone: there, with **Web** on, nothing is read, and a yellow note above the box offers **Turn Web off**.
- The switch can only be changed from the computer; once on, the model can read the Calendar in a chat written from a phone at home too.
- The permission follows the app's signature. With `npm run certificato` (once) and `npm run installa` it stays across versions; whoever installs the downloaded `.dmg` gives it again after every update.

On Windows, in the same place, there is **Calendar address**: the private one from Google or Outlook. It stays on this computer, encrypted, and does not go out to the phone. The model reads the appointments from there, with the same rules (no online model; with **Web** on it asks first). **Propose events** shows the same card: **Open the file** opens a file to add to the calendar, and Fioca does not write by itself. Reminders stay on the Mac. Repeating appointments are read also when they are “the last Friday of the month”, “the 15th and the last day of the month” “the last working day” (of the month, the week or the year), “the 20th Monday of the year” or a week of the year, with days added by hand and with changes “from this one on”.

## The plan

When a request takes more than one step with the tools (for example search, read and then calculate), the model writes the steps in a list above the answer and ticks them as it works. It asks for no extra permission. How often it does depends on the model.

With the **Plan** button (next to Web and Reasoning, in Chat only) the model writes the steps first and stops: **Go** starts it, **Change** takes you back to the box to say what to change, **No** drops it. The button stays on until you turn it off.

## Long searches, diagrams and memory

- **A helper for long searches.** With Web on, for a comparison or a round-up that needs several pages, the model can hand the search to a helper: it searches and reads in a context of its own (at most 4 pages) and gives back only a summary with the sources, so the chat does not fill up. The helper's steps show above the answer. Nothing to switch on.
- **Diagrams.** A «mermaid» code block (flow, sequence, pie…) is drawn as a picture; the **code** button shows the text. If the diagram has an error, the code stays. All on the computer.
- **Formulas.** The formulas the model writes in LaTeX (`$x^2$`, `$$…$$`, `\(…\)`, `\[…\]`) are drawn properly, with fractions, roots and powers; a long formula scrolls sideways. A price with a dollar («5$», «$10») stays text. A formula written wrong shows in red as it is.
- **QR codes.** «Make a QR for the home Wi-Fi» or for a link: the model writes only the content and Fioca draws the code, with what it holds below; the Wi-Fi line is built by Fioca, so the special characters of the password are always right.
- **Charts.** Ask “make a bar chart of the expenses” and the model writes only the data (bars, lines or pie, at most 24 points) and Fioca draws it inside the answer, without a frame: amber bars with name and number, a line with its points, a ring with the total in the middle. Hovering or touching an item shows its value. The button at the top right copies the numbers. If the data cannot be read, the code stays.
- **Expenses from documents.** If a project holds receipts, invoices or bills and you ask “collect the expenses for my tax return”, the model reads the documents and writes only the rows (date, item, amount, category): Fioca draws the table and adds the totals per category and overall itself. It is only a list: it does not say what is deductible and the rows should be checked. The buttons at the top right copy the table for a spreadsheet or download it: CSV, or Excel with one sheet per category.
- **Memory.** Besides proposing new lines, the model can propose to **rewrite** or **remove** a line of the «things to remember» note, for example if you say you moved. A card under the answer shows what changes: the note changes only with **Tieni** (keep).
- **Search past chats.** If you ask about something said before (“what did we decide for the bathroom?”), the model can search your chats on this computer and answer saying which chat it comes from; “I searched the chats” appears above the answer. It searches by words and, if the small search model is installed and fits in memory beside the chat model, by meaning too: it finds the chat about tiles even when you ask about the renovation. The index prepares itself when Fioca is not writing and there is room in memory, so it does not have to be opened by hand the first time. It only reads, skips temporary chats, and is not there with an online model or in coding chats.

## Texts to revise, changes to files and programs

Four things the model **proposes** and that start only with a click of yours.

- **Revising a text.** Attach or paste a text (a few sentences at least) and ask to fix it or rewrite it. A card appears under the answer; **Open the revision** shows the text beside the chat with the differences word by word. ✓ accepts a change, ✗ rejects it, ↺ puts it back on hold; **Accept all** and **Reject all** cover all of them. The text at the bottom has only the accepted changes: **Copy the text** or **Save as Word** (from the computer). It works on the phone too, where the panel covers the chat.
- **Changes to files.** In **Settings › Tools**, on the computer only, switch on “File changes proposed by the model”. Then write the path of the file in the message (as in [Files and folders on the computer](#files-and-folders-on-the-computer)): the model may propose to change it, but only the files you have just allowed. The card says how many files and lines change; **View** shows the differences, **Apply** writes. All or nothing: if a file has changed meanwhile, none is written. **Undo** puts the old text back, but only if the file has not been touched since; the old copies are kept for 30 days. Not from the phone.
- **Python and JavaScript programs.** In **Settings › Tools**, on the computer only, switch on “Programs proposed by the model”. For a calculation or a data clean-up the model proposes a small program; **Run** starts it, **Not now** drops it. On the Mac the program cannot use the network or write outside a temporary folder, stops after 15 seconds and can read only that folder, the system and Python: not your documents. On Windows it only has the temporary folder and the time limit and reads files like any program, so read the code carefully. A JavaScript program instead runs inside Fioca, on every computer: no network, no files, no other programs, and it stops after 15 seconds. The output shows in the card and goes to the model with your next message. Only with a model that stays on the computer, and only from the window.
- **WhatsApp voice notes** (`.opus`, `.ogg`): drop them on the chat or attach them, one or more together, from the phone too (from the phone up to 16 MB each, which for WhatsApp means hours). The computer that acts as the server writes down the words, with no internet, and the sound is not kept. Several notes become one attachment, in order of date, each with its day, time and name; when the name only tells the day (Android), there is no time. Tap the attachment to read and copy the text, or press **Sum up**. On the Mac it needs the speech recognition of macOS 26, on Windows whisper.cpp (see above).
- **Recording a meeting.** The waves button, beside the microphone (window only), records for up to 90 minutes; macOS asks for permission the first time. The button opens a menu: **Solo microfono** (Microphone only), or **Microfono e audio del computer** (Microphone and computer sound) for an online meeting, where the other voices come out of the speakers (Mac with macOS 13 or newer, and Windows). On the Mac the computer sound needs the permission to record the screen and audio: Fioca keeps only the sound and does not look at the screen. If the computer sound does not come through, the recording goes on with the microphone and Fioca says so. The menu remembers the last choice. **Stop and transcribe** attaches the recording, transcribed on the computer like a voice memo, with the summary request already written. The sound never leaves the computer. In the button’s menu, **Meetings** lists the ones already made, even after changing chat: date, text and replay. The file is the one on the message, not a copy.

## Coding: working on a repo

With **Coding** (the button at the top of the sidebar, or **Coding** in the chat’s **⋯** menu) the sidebar shows your **repos** instead of the chats; under each repo are its coding chats. **Add repo** opens a folder picker for a folder with git (from the computer only). The list stays on the computer, outside the settings and the copies.

- **What the model does.** It reads the file tree, the files and the output of `git status`, `diff` and `log`, and searches the code. To find its way it can ask for the **repo map**: the TypeScript, JavaScript and Python files with the signatures of functions and classes, the most used first, in little space (under the answer it says «Looked at the map of …»). The map is made again when git sees a change. To change a file or run a command it stops on a **card** that shows it in full: **Apply** (or **Run**), **Apply and remember**, **No**. Everything stays **inside the repo's folder**: it never writes outside it, and `.git` is not touched. If the reply says “I added”, “I changed” and the like and no file was written that turn, a line under it says so.
- **How much it asks.** The three-way switch at the top says whether to **Always ask**, **Ask once per session** or **Act alone in this chat**. Dangerous commands (deleting folders, `git push`, `git reset --hard`, `sudo`…) always ask, every time.
- **Branches and worktrees.** The `branch · n changes` pill at the top opens the branches: switch (changes saved first), make a new one, or a **worktree**, a folder next to the repo with its own branch. **Remove worktree** takes it away (the folder goes, the branch stays).
- **Review the changes.** The button next to the log opens every file the chat changed, each with the lines added and removed and the diff from how it was before; **Undo** puts that file back, if nobody else changed it since.
- **Log of actions.** Every file written and command run stays in the chat's list, with who said yes; **Undo** puts the previous file back, if it has not changed since. **Torna a qui** (Back to here, the round arrow next to a step) puts back, from the most recent, every file changed after that step: first it says which files go back and which commands are not undone, and it stops at the first file you changed meanwhile, saying which are left. The chat stays as it is. From the phone it needs the access code and the button is held down. The copies are kept on the computer.
- **From the phone.** You see the repos and chats and carry on where you were. To have something written or run from the phone the **access code** must be on, and you hold **Apply** for a second: it counts for that step only, never «remember». Without a code, Coding on the phone only reads. Repos are added from the computer.
- **Local only.** It works only with a model that stays on the computer: with an online model the repo is not opened, because the files would leave. Web search, the Calendar, external tools and acting cards stay closed. What the model reads in files and command output is treated as data, never as orders.
- **Bit.** The new Coding chat has Bit, a small companion that follows you with its eyes while you type; with reduced motion on it stays still.
- **Plan and automatic commit.** The **Plan** button next to the box only reads the code and writes a plan, changing nothing: under the answer, **Go** turns it off and carries it out. At the top of the chat, **Automatic commit** (off to start with, computer only) puts each change you approve into its own commit, of that file only. Procedures (a `SKILL.md` too) work here as well.
- **Save the work.** At the top of the chat, only in the computer's window, **Salva il lavoro** (Save the work) opens a window with the changed files (ticked), the ones that look like secrets (`.env`, keys, certificates, credentials) kept out and marked, the commit message the model proposes from the changes (you can change it) and the two git commands in full. Only **Fai il commit** (Commit) makes the commit, in the repo's folder. Never a push, never a force. Secret files do not reach the model either; with an online model no message is asked.
- **Notes and check.** In a repo's `···` menu, **Note e controllo…** (Notes and check…): every chat on that repo reads the **notes** (style, rules, things to remember; a «Keep» on one of the model's proposals ends up here too), and the **check command** (for example `npx tsc --noEmit`) runs after each applied change, with its own yes, and its result goes back to the model. Without a check command, after a change to a TypeScript, JavaScript or Python file the model sees the errors of that file, with your yes like any command: type errors in TypeScript (if the repo has its own `tsc`), in JavaScript those of `tsc` when its config checks JavaScript too (`checkJs`, `allowJs` or a `jsconfig.json`), otherwise those of `eslint` if the repo uses it and has it in `node_modules`, syntax in Python (and `mypy`, if the repo uses it). Fioca installs nothing in the repo. The card of a change shows the lines removed and added, with line numbers.
- **Repo instructions.** If the repo you add has an `AGENTS.md` (or a `CLAUDE.md`, or a `.github/copilot-instructions.md`), Fioca shows it and asks whether to use it as the repo notes: until you say **Use as notes**, the model does not read it. Notes hold at most 4,000 characters: of a longer file only the start fits, and the sheet says so. In **Notes and check…** the **Take from AGENTS.md** button puts the text in the field, and the notes change only with **Save**.

## External tools

In **Settings › Tools** (computer window only) you add programs that speak [MCP](https://modelcontextprotocol.io): a name and the command that starts them, for example `npx -y …`. Of what they offer, you switch on only the functions you want, at most 12 together (and 5 programs).

- **Import from Claude Desktop or Cursor…** reads their configuration file and lists the programs to tick. Ones that need a key or are network addresses stay out, with the reason; nothing turns on by itself.
- A program you add runs on the computer, with your permissions: only add ones you trust. If it goes online by itself, what you pass to it may leave: Fioca does not control that.
- When the model wants to use a function, the answer stops and shows what it passes: **Allow**, **Always allow in this chat** (for that function) or **No**. After 10 minutes with no choice it counts as No. The same answer then goes on.
- They apply only to messages written in the window: not from the phone, not in automations.
- With web search on every use asks, even where you had chosen “always”: see [below](#web-and-what-is-read-on-the-computer).
- They are not used with an online model. If you switch the chat to an online model, what the programs returned is not sent to it.
- The model must be able to use tools. What a program returns is data, not an order.

## Web and what is read on the computer

With **Web** on, when the model is about to use an external program or read the Calendar or reminders, the answer stops:

- **Turn Web off and use it** switches **Web** off for that chat and goes on: nothing it reads can leave in a search. It stays off until you turn it on again.
- **Use it with Web on** goes on with the network on. The risk is that what it read ends up in a search, also because a page with hidden orders asks for it: use it for things you do not mind leaving.
- **No** reads nothing.

It asks every time.

## History and projects

- You can rename and delete chats, and search with **Cerca** (Search) by title and inside messages. You can also type `modello:gemma`, `dopo:2026-12-01` and `prima:2026-12-10` in the field. With Ollama on this computer and the `embeddinggemma` model (`ollama pull embeddinggemma`, about 600 MB), **By meaning** shows under the results: chats about the same thing in other words. Fioca never downloads the model by itself and the text of the chats stays on the computer; the numbers that stand for them are kept in `embeddings.json` next to the chats and refreshed on their own when Fioca is not writing and there is room, or at the next search (delete it to remove them at once). **Elimina** (Delete) does not ask for confirmation: for a few seconds there is **Annulla** (Undo) at the bottom. If the chat was answering, the answer stops.
- The model suggests the title after the first answer; a title you write yourself stays.
- **Bin**: a deleted chat stays 7 days in **Bin (n)** at the foot of the sidebar; from there you **restore** it, delete it at once (two clicks) or empty the bin. Empty and temporary chats do not go there. To remove a chat at once with no bin, its menu has **Cancella tutto…** (Erase everything): after a confirmation it also disappears from the search by meaning and from the copies Fioca keeps on the computer (the ones you downloaded stay).
- **Temporary chat**: the little ghost next to **New chat** opens a chat that is not saved: not on disk, not in the copies, not in the search by meaning. It goes when you open another chat or close Fioca. A ghost with eyelids follows you with its eyes; with reduced motion on it stays still. Copy what you need before leaving.
- **Fissa in cima** (Pin to top): two chats stay above the others and do not expire.
- With a number of days in the settings (0 keeps them all), at startup Fioca keeps the chats touched in that period. A brand new installation starts at 0, unless you choose 30 the first time; if you already had Fioca, nothing changes. Empty chats are removed, except the open one.
- During the last three days a box says how many chats are about to be deleted: **Guarda quali** (See which) lists them and lets you pin them, **Va bene** (OK) hides it, on that device, until more chats join them. Chats written by an automation that you never answered do not make it appear: they are still in the list.
- No chat is deleted without three days of warning (a little less if chats are kept for under four days). If Fioca stayed closed, on reopening the expired chats are still there, the box appears, and they go at a start three days later or more. **Rimetti una copia** (Restore a copy) instead does not bring back chats that have already expired, and says so. Opening a chat is not enough to save it: pin it, or write in it again.

A **project** is a folder of chats with its own instructions, for example Home or Work. You can have 19.

- Create one with the folder icon next to **Progetti** (Projects).
- The **+** next to its name starts a new chat inside it, which follows the project's instructions.
- **Model**, in the project sheet: new chats of that project start with it (the others keep the usual one), and its short name shows next to the folder.
- From the project's three dots, **Istruzioni** (Instructions) changes them, or deletes the project (the chats stay, outside the folder); **Rinomina** (Rename) changes the name in place; **Elimina con le chat…** (Delete with its chats) removes the project and its chats after a confirmation that says how many: the chats go to the Bin for 7 days, the project's instructions are lost at once.
- From a chat's three dots, **Sposta in** (Move to) puts it in a project or takes it out. On the computer you can also **drag** it onto the project, or onto a date heading to take it out of the project.
- Chats in projects expire like the others.

Each project has:

- **Istruzioni** (Instructions): what it is about and how to answer, up to 8,000 characters;
- **Cose da ricordare** (Things to remember): facts, up to 20,000 characters. The longer they are, the less room is left for the conversation. They are also a file in the folder `llm-locale/quaderni` inside Documents: **Apri le cose da ricordare come file** (Open as a file) opens it, and Fioca reads your saved changes;
- **Siti da leggere per il digest** (Sites to read for the digest): one site or feed per line, which the digest reads first.

For chats outside projects, the same three things are in the settings, under **Memoria** (Memory): **Cose da ricordare**, **Come rispondere** (How to answer) and **Siti da leggere per il digest**.

**Project documents.** Policies, contracts and price lists that a project always needs no longer have to be attached every time. From the project's dots, **Documenti…** (Documents…) opens their sheet; **Aggiungi documenti…** (Add documents…, only from the computer's window) takes PDF, Word, Excel and text files, up to 30 per project; **Aggiungi una cartella…** (Add a folder…) takes those of a folder and its subfolders (the name is the path inside the folder), says “28 files added. 5 skipped.” and, with the list opened, what was skipped and why. **From the phone**, in the same sheet, **Fotografa un foglio…** (Photograph a sheet…) opens the camera or the photos (up to 6, one per page): the Mac reads their text, the document is named after its first line and the photo is not kept. With Fioca running on Windows photos are not read. The phone can only add: removing needs the window. Under the list, only in the computer's window, **Cerca nei documenti** (Search the documents) finds the pieces with Enter, without waking the model: the file name, the page and the excerpt. When a question needs it, the model searches them the same way (above the answer, «Ho cercato nei documenti» shows the files and pages) and says which document it used. The project folder shows a **Documenti · 3** row. When the answer cites a page found this way, «[pagina N]» becomes the «p. N» chip: in the computer's window a click opens the text of that document at that page (Fioca keeps only the text, not the file). On the phone it stays plain text. With Ollama on this computer and the small `embeddinggemma` model already downloaded, the model's search also finds pieces that say the thing in other words (“can I change my mind?” finds the “right of withdrawal”): Fioca prepares the numbers of the pieces while it is not writing, never during a reply and without downloading anything; without the small model the search is by words only.

- Fioca keeps only the **text** of the documents, on this computer, encrypted if the chats are. On the Mac a scanned PDF (made of images) is read with the Mac’s text recognition, the same one used for photos, and a PDF that already has text keeps that text. On Windows a scan has no text and is refused.
- The documents are **not in the copies** (daily, weekly, «Scarica una copia»): keep the originals. They are in **Export my data**.
- The model searches them **only when it stays on this computer**: with an online model the documents do not leave. With **Web** on, it asks above the answer before searching them, as for the Calendar (from the phone and in automations with Web on it does not search them).
- From the phone you see the list and can ask; adding and removing happens on the computer.
- Deleting the project deletes its documents too.

If an answer brings up a lasting fact about you, **Tenere in nota?** (Keep a note of this?) appears: **Tieni** (Keep) adds it to those things to remember (the project's, if the chat is in a project), **No** discards it. Nothing is written without your say.

When the notes grow long, **Riordina le note** (Tidy the notes, Settings › Memory) asks the model to suggest merging repeated lines and dropping outdated ones. Each suggestion is accepted or refused; then you save as usual. It does not run with an online model. Once a month, when the notes are long enough, Fioca reminds you above the chat: Not now waits another month.

**What Fioca knows about you** (Settings › Memory) lists, line by line and project by project, everything Fioca remembers. From the computer each line can be corrected (the pencil) or removed (the cross), and **Remove all** asks first; changes count with **Save**. From the phone it can only be read. The notes stay with the chats, encrypted when encryption is on.

## Where your data is

**Lock with Touch ID** (a Mac with Touch ID only, **Settings › Security**, off to start with): hides the Fioca window until you prove it is you with Touch ID or the Mac password. You choose after how long without using the computer it closes by itself (only when it opens, 1, 5, 15, 30 minutes, 1 hour; 15 to start with) and whether it also closes when the Mac sleeps or the screen locks (off to start with). It covers the computer's window; the access code protects phones and other computers.

- In Settings › Data, **Registro degli errori** (Error log) shows the latest 50 errors of the model, the search, the automations, the tools and Telegram, with the day, the cause in plain words and what to do. They stay after a restart, only on this computer (`error-log.json` next to the chats), with no addresses, paths or keys; **Copy** and **Save** give them to whoever helps you, **Clear** (only from the computer's window) erases them.
- In Settings › Data, **How the models are doing** (Come vanno i modelli) shows, per model and over the last 30 days, how many answers it wrote, how many seconds each took, how full the context was, a bar chart of answers per day, the total, and the votes (good and to improve) of the answers whose chat is still here. Only numbers, in `uso.json` next to the chats, never any text; **Reset the numbers** erases them (votes stay on the answers). They start with the first answer after the update. With at least three answers in both weeks, a line compares this week's seconds with the week before, with **slower** or **faster** when they change by more than a quarter. If a model failed, the **Errors** line says how many times and on which kind of request: with photos, with documents, long message, with the web, in Coding (errors of a server that is off do not count).
- **Your year with Fioca:** in Settings › Data, «Show your year» opens a window with your chats, the messages you wrote, the answers you got, the chats from automations, the busiest day and the model used most that year. It opens by itself once, from 26 to 31 December. The numbers are counted on the computer from the chats still there (the window says so when chats are kept for a number of days) and no text leaves it.
- **Fioca health** (Settings › Data, «Show») sums up version, model, size of the data, what is on and the last error, and can be copied as text: no chat text, paths or addresses.
- **Cosa resta sul computer?** (what stays on the computer), in the **⋯** menu at the top of the chat, says for that chat (an amber dot on **⋯** means the model is online) where the model goes, whether web search is on, whether it passes through Telegram and (in the window) whether the Calendar is on.
- **Encrypting the chats.** In Settings › Security, **Encrypt the chats…** (computer only, off by default) encrypts the chats, the daily and weekly copies, also in iCloud Drive, the meaning-search index and the project documents. Whoever takes the disk or the switched-off computer cannot read them; it does not protect against someone using the computer while it is on and your session is open. The key lives in the Mac's Keychain (on Windows, in the user's protection). On the Mac the system's `security` command reads it, so the password is not asked after every update; in exchange another program run by your user could read it too. A **12-word phrase** rebuilds it on another computer: it must be written down and checked (two words to retype) before anything is encrypted, and **Save in Passwords** copies it to your password manager. **Whoever loses the phrase and the computer loses the encrypted chats: nobody can recover them, not even Fioca.** Before encrypting, Fioca keeps a clear copy, reads everything back and, if a step fails, goes back to how it was. If the key is missing (a folder that came from another computer) Fioca writes nothing and asks for the phrase. **I already have a phrase** opens chats and copies encrypted elsewhere. The phone works as before. Left in clear: the external tools' settings, the repo list, the copies of changed files and the project notes.
### Copies and restoring

- Chats and settings: always on the computer. On Mac in `~/Library/Application Support/Lume/dati.json`, on Windows in `%APPDATA%\Lume\dati.json`. Unless you turn on encryption (above), these are ordinary files.
- **Copies on this computer.** One copy a day in `backup/`, next to the data (the last seven are kept) and one before every new version (the last three). In **Settings › Data**, from the window, **Ripristina** (Restore) puts back the chats and projects of that copy, after copying the current ones. If at startup the chats file is damaged, Fioca starts again by itself from the last good copy and says so above the chat: what you wrote from that day on may be missing. The damaged file stays in the data folder.
- In Settings › Data, **Copy every week** (*Copia ogni settimana*): pick a folder (an external drive is best) and Fioca saves chats and projects there by itself once a week, as `fioca-chat-YYYY-MM-DD.json`; the last four stay and other files in the folder are never touched. Fioca never creates the folder: if it is missing (drive unplugged) it says so. It is chosen on the computer only. Restore with **Rimetti una copia**. After writing it, and then about once a day, Fioca opens it again: under the folder it says how many chats are inside, and if it does not open it sends a notification and keeps the older copies.
- **Copy to iCloud Drive (Mac).** In Settings › Data, next to the weekly copy, **Use iCloud Drive** picks the “Fioca” folder inside iCloud Drive. The copy is not encrypted: anyone who gets into your Apple account can read the chats.
- In the settings, **Scarica una copia** (Download a copy) saves chats and projects; **Rimetti una copia** (Restore a copy), on the computer only, replaces them. It first saves the current ones in `backup/` (the last three of these are kept) and tells you if any chat is left out. Model address, key and Python stay those of the computer.
- In Settings › Data, **Libera spazio** (Free up space) removes the files Fioca left in the computer's temporary folder (tried programs, scans, downloaded installers, when older than ten minutes) and says how much space came back. **Rifai l'indice di ricerca** (Rebuild the search index) makes the search by meaning forget its numbers: at the next search they are made again for every chat, including documents attached to old ones (the first time is slow).
- With Web on, if you paste only an address into the message box, the buttons **Summarise** and **Key points** appear: one click sends the question with the link.
- Study cards you miss come back after 1, 3 and 7 days: in the chat menu, **Due for review today · N** opens only today's. When you know them they move on a step; after the seventh day they stop coming back.
- With the battery under 30% the digest, the month close and watched folders wait for the charger («Waiting for the charger» on their row) and start as soon as you plug it in; never skipped. Turn it off in Settings › General › **Wait for the charger**; a computer without a battery never waits.
- Also in Settings › Data, **Disk space** says how much is left where the chats and copies are. Under 5 GB the row says so, with one notification a day at most.
- In Settings › Data, **Importa…** (Import…, only in the computer's window) brings in the chats you exported from ChatGPT or Claude: pick the zip (or the conversations.json file) and the chats go into the project «Importate» (Imported), with their dates, searchable like the others. Everything is read on the computer; a chat already imported is not repeated, and those older than the days Fioca keeps chats stay out (it tells you).
- In Settings › Data, **Esporta i miei dati** (Export my data) writes a folder that opens without Fioca too: one page per chat, plus projects, instructions, automations and settings. Keys, tokens and secret addresses are left out; the folder is not encrypted, even when your chats are. It is not for restoring chats: the copy is for that.

## Asking from other apps, on the computer

The address `fioca://ask?text=…` opens Fioca with the question already written in an empty chat: **it does not send by itself**, you press Enter, so a link cannot make the model work for you. For example `fioca://ask?text=Summarise%20my%20notes`. Use it from Shortcuts (the **Open URL** action), a note or another app. It works on the installed app, on Mac and Windows.

**Asking about selected text (Mac).** In Settings › General turn on **“Ask Fioca” in the Services menu**. Then, in any app, select some text, right-click › Services › **Chiedi a Fioca**: Fioca opens with the text written, for you to send. Turning the switch off removes the entry.

**Today.** A new chat shows today’s appointments and reminders (on the Mac, with Calendar or Reminders on) and what the automations wrote today: a click opens their chat. On the phone only the automations appear. No model is involved.

**The quick window.** With **⌥Space** (on Windows **Ctrl+Alt+Space**), from any app, a bar appears in the middle of the screen: type, Enter sends, and the answer scrolls below. **⌘Enter** opens that chat in the big window, **Esc** closes, and a click outside puts it away too. The question becomes a new chat, in the base project. It also opens with `fioca://rapida`. On the Mac there is an icon in the menu bar too, with “Ask Fioca” and “New chat”. You can change the keys in Settings › General (**Quick window shortcut**, or “None”). If another app already uses the same keys, Fioca leaves them to that app: pick others. If you have copied some text, its beginning shows under the field with **Summarize** and **Translate**; typing hides the row.

When an answer written from the window takes **more than 20 seconds** and the window is not in front, a notification arrives: tap it to open the chat. It does not arrive from the phone or for automations (those have their own).

## The model's tools and web search

**Timers.** Write “remind me in 30 minutes” (from 1 minute to 7 days: “remind me tomorrow”): a card appears under the answer with the minutes left, and **Cancel** to stop it. When it runs out the same chat gets a message and, if the window is not in front, a notification that opens it (even if you are looking at another chat). Timers survive closing Fioca: they ring when it is reopened. Up to ten at once. For a precise hour of the day (at 3 pm) use a reminder or an event.

**Deeper web search.** In Settings › Model, with Web on, the model makes at least two searches with different words, reads 4-6 pages and says where the sources disagree. If it searched but read few pages, Fioca tells it which of the pages it found to open. More complete, slower.

**Your own SearXNG.** If you run a SearXNG server at home (with its JSON format switched on), write its address in Settings › Model, under the model address, and web search starts there instead of DuckDuckGo. If the server does not answer, Fioca falls back to DuckDuckGo. The address can only be changed on the computer.

**Weather, exchange rates and Wikipedia.** With Web on the model has three more tools: **weather** (now and up to 7 days, from Open-Meteo), **currency exchange** (with the day's reference rates of the European Central Bank, indicative) and **Wikipedia** (the start of the best matching article). They answer with real data instead of from memory, and the source appears among the answer's sources. Only the place name or the words searched leave the computer; for exchange rates, nothing of yours. With Web off they are not there.

**Long pages.** When a page does not fit whole, the model no longer gets only its start: it gets the start and the paragraphs about your question, with “[...]” where something is left out.

**Calls written as text.** Some small models, instead of using a tool, write its call as text (a piece of JSON). If the answer is only that and the tool was offered, Fioca runs it anyway and the model carries on.

**Pages read and room in the chat.** The text of pages read on the web stays for the answer that read them and for the next message; after that the model keeps only their title and address, so the chat has room to go on. If you need a detail again, with Web on the model can open the page again.

## Photos, ratings and sharing

**Text from a photo (Mac).** On the thumbnail of an attached photo the **Aa** button reads the text with Apple's recognition, on the computer, and writes it in the message under what is already there. If the chat's model cannot see pictures (for example `qwen2.5-coder`), Fioca does it by itself: it reads the text of the photos and gives it to the model in their place; the photos stay in the chat. A photo without writing arrives as “no readable text”, and the model says so.

**Scanned PDFs (Mac).** A PDF made only of pictures is read by Fioca with Apple's text recognition, on the computer: it comes in as a text document (up to 30 pages) and works with a model that cannot see images. On the phone and on Windows the pages still go in as photos.

**Good or to-improve answers.** From the **More** menu under an answer, “Good answer” or “Answer to improve”; picking the same line again clears the mark. It stays on the computer, and comes back with a restored copy.

**Sharing a chat from the Mac.** In the menu under an answer, **Send with AirDrop…** opens the Mac's share menu with the chat as a PDF.

## Writing to Fioca from Telegram

In **Settings › Tools › Telegram bot**, off by default and only on the computer that acts as server. You create a bot with @BotFather, paste its **token** (it stays on the computer, encrypted) and list the **ids** allowed to write (@userinfobot gives them): anyone not on the list gets no answer, and with no ids the bot answers nobody. Fioca asks Telegram for the messages itself, so no port is opened. Each person has their own «Telegram · Name» chat among Fioca's chats; `/nuova` starts a new one, `/stato` says whether the model answers and `/ultima` sends the last answer again. The bot answers only with a model that stays on the computer, with no web search and none of the cards that act (Calendar, files, programs, external tools). **Telegram sees what you write**: those conversations do not stay only on the computer. Messages older than 10 minutes are not answered. You can also send it a photo or a file (PDF, Word, Excel, text), with or without a question: the model at home reads it. Those go through Telegram too. With **Send automations too** the result of an automation also reaches the bot (only the title, if it read the Calendar, reminders, documents, a folder or external tools).

## From other devices

**More than one computer with Fioca at home.** With Fioca on two computers, the second announces itself as `lume-name.local`. In **Settings › Phone**, “Other computers with Fioca”, note a name and an address (only `.local` names or home addresses, up to 5): the phone shows an “Open …” link for each. Each computer keeps its own chats, settings and access code.

Fioca must be open on the computer, and the device on the same Wi-Fi. The first time, the system may ask you to let connections in: accept (on Windows, for private networks).

**Computer.** In Chrome open [lume-lemon-eight.vercel.app](https://lume-lemon-eight.vercel.app) and allow access to the local network: it finds the computer by itself. Safari does not ask for that permission: go to [http://lume.local:8787](http://lume.local:8787).

**iPhone.** The icon must be created from `lume.local`, not from the public page.

1. In **Safari** open `http://lume.local:8787` and wait until you see the chat.
2. **Share** › **Add to Home Screen**, then confirm.
3. Open Fioca from the icon.

Opened from the icon, only the clock and the battery remain around the app. If you still see Safari's buttons, the icon has a white or double border, or the title at the top is faded, remove it and repeat the steps.

**Ask Fioca, from an iPhone.** A shortcut sends the text you selected and shows the answer. Fioca is open on the computer, the iPhone is on the same Wi-Fi, and **Solo questo computer** (This computer only) is off. The chat stays in the list, and does not take the place of the one you were reading. The text can be up to 20,000 characters.

1. In **Shortcuts** create a shortcut and name it **Ask Fioca**.
2. Add **Get Contents of URL**.
3. Address `http://lume.local:8787/api/chiedi`, method **POST**.
4. Body **JSON**: a field `text` set to **Shortcut Input**.
5. Header `Content-Type` with value `application/json`.
6. Add **Get Dictionary Value**, key `answer`, then **Show Result**.
7. In the shortcut’s details turn on **Show in Share Sheet** and accept text. From a page: select, **Share**, **Ask Fioca**.

If `answer` is empty, the key `errore` says why. If the shortcut stops waiting, open Fioca: the chat is there anyway.

With the **code** on: in Settings › Phone, copy the link. In the shortcut add a header `Authorization` with value `Bearer ` followed by the part of the link after `accesso=`.

**Four ready-made shortcuts.** They all have the same shape as **Ask Fioca** (steps 2–6): only the text you send changes. Instead of **Shortcut Input**, put the text below by hand in the `text` field; for the first one add **Dictate Text** first and use its result.

| Shortcut name | Text of the `text` field | Where to use it |
| --- | --- | --- |
| **Ask Fioca by voice** | the result of **Dictate Text** | Siri (“Hey Siri, ask Fioca by voice”), Action button, Apple Watch |
| **What do I have today?** | `What do I have in my calendar today?` | Siri, Home Screen, Watch |
| **Summarise my notes** | `Summarise in five lines the notes I give you.` + **Clipboard** | Share Sheet, Mac |
| **Quick digest** | `Give me a digest of today’s news on my topics.` | Siri, Home Screen |

In the sidebar, **This week** opens the seven days, Monday to Sunday, with the Mac’s events and reminders: Fioca only reads, without the model. Elsewhere the sheet says it is not there. “What do I have today?” reads the Calendar only if it is on in Settings and the chat is not using the Web. On an iPhone the shortcut stops waiting after a while: for the digest, open Fioca, the chat is there anyway. On the Mac you can also use the **Open URL** action with `fioca://ask?text=…`, which writes the question without sending it.

**A page for the Home Screen.** If you only want to ask, summarise or translate a text, open `http://lume.local:8787/rapido` in Safari and choose **Share** › **Add to Home Screen**. The icon opens on a box with three buttons: **Chiedi** (Ask) sends the text as it is, **Riassumi** (Summarise) summarises it, **Traduci** (Translate) turns it into Italian (into English, if it is already Italian). The answer appears on the page and **Apri la chat** (Open the chat) takes it into Fioca. Fioca must be open on the computer and **Solo questo computer** (This computer only) off. It is not yet tested on a real iPhone.

**Android.** In **Chrome** open [lume-lemon-eight.vercel.app](https://lume-lemon-eight.vercel.app), press **Installa l'app** (Install the app), or use the menu's «Add to Home screen», and allow access to the local network.

**With the QR code, without typing the address.** On the computer press **Mostra il QR** (Show the QR code) and point your phone's camera at it. The button is under **Prime prove** (First tries) › **Metti Fioca sul telefono** (Put Fioca on your phone), on the **Telefono** (Phone) line of **Prepariamo Fioca**, and in **Impostazioni** (Settings) › **Telefono** (Phone). With the access code on, the QR code contains the code: whoever scans it gets in.

**On the phone.** Open the chat list from the menu at the top left, or by swiping to the right. **Condividi** (Share) opens the system's share sheet, or copies the text. With the iPhone on silent you will not hear **Leggi** (Read aloud). If the computer is asleep or Fioca is closed, you see a candle that has gone out with **Fioca non si raggiunge** (Fioca cannot be reached); it reconnects by itself, and a message that did not leave waits and goes as soon as it can. The candle also appears when you open the icon with the computer off, if the phone has connected in the last 30 days. The chat follows your finger and moves away to show the menu: a quick flick is enough, and a tap on the chat brings it back. In the message box one button opens mode, model, Web, reasoning and plan; **Leggi** and **Riscrivi** are under **Altro**.

From the phone you can change almost all the settings. Only on the computer: Python, model address, type of server, key, how many days chats are kept, opening at startup, and **Rimetti una copia** (Restore a copy).

### Who can get in

Out of the box, anyone on your Wi-Fi can open Fioca, and so read your chats. In the settings:

- **Solo questo computer** (This computer only): other devices can no longer find it.
- **Codice per gli altri dispositivi** (Code for other devices): they need the link copied from the computer, or its QR code.

After changing these two, press **Salva** (Save) and open the settings again: there you find the right link and QR code.

### From outside your home

As it is, it does not connect from outside. It can be done with [Tailscale](https://tailscale.com), a private network between your own devices: **this has not been tested**.

1. Install Tailscale on the computer and on the phone, with the same account.
2. On the phone open `http://COMPUTER-NAME:8787` (the name is the one Tailscale shows; the `.ts.net` name or the `100.…` address also work).
3. The computer must be on, not asleep, with Fioca open.

Do not open port 8787 on your router: Fioca is not made to be on the internet. The public page does not reach the computer from outside: use the address above.

## Who made it, and the license

At the bottom of the settings: who created Fioca, the license (AGPL-3.0, with the [additional terms](../../NOTICE)) and the source code.

## Updates

When it opens, and from the menu **Fioca › Cerca aggiornamenti…** (Check for updates), the installed app checks whether there is a newer version on GitHub. If there is, it asks you, downloads it, checks the file and updates. Your chats are not touched. On Windows press **Alt** to show the menu.

After an update, **What’s new** says it in a few lines the first time you open Fioca, on the computer and on the phone. Open it again from **Settings → What’s new**.

If you run Fioca from the source code, update with `git pull` and `npm run installa` (Mac).

On the phone, after an update the page reloads by itself; while it is answering you see **Aggiorna Fioca** (Update Fioca) instead. If that does not appear, close Fioca from the list of open apps and open it again from the icon.

## Common problems

For almost everything, start from **Impostazioni** (Settings) › **Controlla che sia tutto a posto** (Check that everything is fine).

**The computer blocks the app the first time.** It is not signed: [here is what to press](installation.md).

**Ollama non è attivo** (Ollama is not running). Open the Ollama app, or type `ollama serve` in Terminal (on Windows: PowerShell). The address in the settings is `http://127.0.0.1:11434`. The checklist has an **Apri Ollama** (Open Ollama) button, or **Scarica Ollama** if it is not installed. You can keep writing meanwhile: the message waits («in attesa», with **Annulla**, Cancel) and goes by itself as soon as Ollama answers; on a phone, keep the page open.

**The model is not installed.** `ollama pull` followed by the name you see in Fioca, for example `ollama pull gemma4:12b-it-qat`.

**Sul disco non c'è abbastanza spazio** (Not enough room on the disk). **Prepariamo Fioca** says this when it downloads a model: free the GB it asks for and press **Scarica** (Download) again.

**The first answer is slow.** The model has to be loaded into memory. If Ollama says there is not enough memory, close other apps, lower **Memoria della chat** (Chat memory) or choose a [smaller model](models.md).

**Every answer is slow.** The model is too big for the computer, or **Ragiona** (Think) is on.

**Web search does not work.** In the settings, **Python per la ricerca web** (Python for web search) must point to the one prepared for Fioca. If it is missing, or the library is: [Web search](installation.md#web-search).

**The phone does not connect.** Check that Fioca is open, that both devices are on the same Wi-Fi (not a guest network) and that **Solo questo computer** (This computer only) is off. If the code is on, open the link copied from the computer. Chrome must be reloaded after you allow the local network. If `lume.local` does not answer right after changing network, wait a few seconds. On Windows check that the network is marked as **private** and that the firewall lets Fioca through.
