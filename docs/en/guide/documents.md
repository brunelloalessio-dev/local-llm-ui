# Documents, PDFs and study

[Guide](../guide.md) › Documents, PDFs and study. [In italiano](../../guida/documenti.md)

**On this page:** [Attaching](#attaching) · [Files and folders on the computer](documents.md#files-and-folders-on-the-computer) · [Tidy the Downloads](#tidy-the-downloads) · [Translating, comparing, revising](#translating-comparing-revising) · [Working on PDFs](#working-on-pdfs) · [Study](#study)

## Attaching

The **+** attaches a **Photo** or a **Document**: up to four photos and up to four documents per message. On a computer you can paste photos into the box and drag a file onto the chat; on the phone you take the photo or pick it.

**Photograph a window…** (only on the computer) shows the open windows: you press one, and a single picture of it goes in the message, which already begins with “In this window, where do I click to …”; the model looks at it and explains the steps, it never clicks. It needs a model that sees pictures, and when the model is online the sheet says so first.

The first time, macOS asks for the permission: **System Settings › Privacy & Security › Screen Recording**, then quit and reopen Fioca. On Windows nothing is needed. On the Mac there is also **Da iPhone** (from iPhone, photo or scan): a small window opens, right click, “Import from iPhone or iPad” (Continuity Camera: iPhone nearby, same Apple account).

Next to an attached photo the **pencil** opens it large to mark it: **Circle** and **Arrow** tell the model where to look, **Cover** blackens a private part, which is no longer in the photo that is sent. The arrow takes the last mark back, **Done** puts the marked photo in place of the other.

After a question such as «where do I click to…» on a photographed window, under the answer there is **Done, what now?** (what now?): it photographs that window again, once, and asks for the next step; **I’m done** ends the guide. In the small quick window the camera takes the window you were looking at (**Another**, Another, goes to the next one), and opened again half way through a guide it is as you left it.

- The model looks at a **photo** in that message. It stays visible in the chat, but the model does not see it again in later messages.

### Photograph a paper

The camera button, beside the **+**, is for the papers that arrive. On the phone it opens the camera; in the computer's window you pick photos already taken (up to 4). Fioca says what the paper is.

- For a **letter** or a **bill** it writes what it says, the amount, by when and what to do. The date sits next to the piece of photo it comes from: check it and correct it. Below are **Remind me**, **Put in the project** and **Reply**. With a server on Windows the card says that a calendar file was opened, and the phone says so before the click.
- Of a **pagoPA notice** (an Italian payment notice) it also reads the QR code, only if the computer is a Mac: the amount is the exact one of the code, and below it are the **notice code**, to copy in your bank’s app, and the tax code of the office. Fioca pays nothing. If the code and the paper say two different amounts, as can happen with instalments, it shows them in amber and you choose; with several codes it uses only the one with the amount read on the paper. The amount can change after printing: the one you see when you pay is the right one.
- A **receipt** opens the [receipt and warranty card](home.md#receipts-and-warranties), a **business card** the [contact card](home.md#saving-a-contact).
- A **table**, printed or handwritten, becomes a card; with **Open as sheet** you correct it. It also works by attaching the photo and asking “Turn this photo into a table”. Numbers are read twice: those that do not match are amber until you correct them or press **It is right**.

Nothing is saved or added without your click. Amount and date are read twice, on receipts too: if the two readings differ the number is amber, and you tap the right one.

Limits: it needs a model that stays on this computer. For fines and official acts Fioca says what is written, it gives no legal advice. For reminders turn on **Propose events and reminders** in Settings; from the phone **Remind me** needs the access code. On Windows there is no crop: the top of the photo is shown instead.

### Help me, but don’t tell me

Photograph an exercise with the camera button, or attach the photo and write “help me but don’t tell me”. It also works for an exercise written in the message, one with numbers: “Help me but don’t tell me: 3x + 5 = 20”. The card gives one hint at a time (**Another hint**); you write your result and **Check** says whether it is right, **Tell me the result** shows it. For equations, systems and calculations Fioca works out the result itself and throws away hints that give it away; when only the model found it, the card says so.

### What can I cook with this

Photograph the open fridge: you get up to three recipes with what is seen. What is not in the photo is said and can go in the shopping list with a click. Salt, pepper, oil and water are taken for granted.

### Translate what I see

Photograph a menu or a sign in another language: the translation is under each line. A number in the translation that is not on the sign is marked “number to check”.

These three work from the phone too, and only with a model that stays on the computer and sees pictures; otherwise it is an ordinary photo of the chat.

### Check the contract

Under an attached contract, beside **Deadlines**, there is **Check the contract**: length, renewal, cancelling, penalties and other costs, each with the contract's own sentence and its page. A tap opens the document there. What is missing is marked “not there”; words Fioca cannot find in the document are flagged. If the document is too long and only part of it was read, it says so. For a contract among the documents of a project, in a chat of that project write “Controlla il contratto” (check the contract) and its name. It is not legal advice.

### What is read

A **document** is a PDF, a Word (`.docx`) or Excel (`.xlsx`) file, or a text file, up to 20 MB: 150,000 characters are read and, of a PDF, the first 120 pages. Among the [documents of a project](projects.md#project-documents) the limits are higher: a PDF goes up to 600 pages.

From a Word file come also headers and footers, the notes (with «[nota 1]» where they are), the comments with who wrote them and the words they are about, text boxes and the numbers of charts; from an Excel file also the hidden sheets (marked as such), the comments of cells and the charts, and a merged cell repeats its value on each row. The old `.doc` and `.xls` are read in the computer's window (not from the phone: there, save it as `.docx` or `.xlsx`).

In a PDF each page that was read is marked `[pagina N]`: if an answer cites a page, that number comes from there. In the computer's window, if the PDF is still where it was, the citation becomes a «p. 2» chip and a click opens the PDF at that page. On the phone it stays plain text. This is not yet tested with a real model, nor with several PDFs in the same chat.

Its text stays in the chat's context, so you can ask more questions. A scanned PDF, with no text in it, is attached as photos of its pages instead (up to 4, with a model that sees images). With an Excel or CSV file Fioca does the sums: for “how much did I spend on diesel?” the model picks the column and the rows, and sum, count, average, minimum or maximum are exact; above the answer it says which column was computed, with the rows counted and left out.

With a single document and an empty box a button may appear, **Add up**, **Deadlines** or **What do I do?**, which sends the question. An Italian **e-invoice** (XML, also `.p7m`) is written out in a few lines: supplier, customer, lines, taxable amount, VAT, total and due date. The signature is not checked.

A **saved e-mail** (`.eml`) is written out with sender, recipients, date, subject and text; for an HTML-only message the text is kept, and the e-mail's own attachments are not read.

- If it does not fit whole (about 39,000 characters with the default context) the box says **read in parts**: the model takes notes on each part and answers from them. It takes longer, and in later messages it remembers the notes, not the text.
- **Looking at what you attached:** click a photo to open it full window (pinch, Ctrl and wheel, double click, drag); click a document to turn the pages of a PDF, or to read the text Fioca took from it. **Show in folder** opens where the file is. Fioca only remembers where it was: move it and the text is what remains. It works for files attached from the computer's window; from the phone you see photos and text, and the pages of a PDF attached from that phone while the Fioca page stays open.
- **Finding words in the open document:** ⌘F (Ctrl+F on Windows) or the lens, on the phone too. Capitals and accents do not matter. Enter goes to the next match, Shift+Enter to the one before, Esc closes the search and leaves the document open. Pages that are only a picture are searched in the text Fioca read, without colour.
- **PDFs with a password:** Fioca asks for it when you attach the file, when you open its pages again and when you add it to a project. It uses it to open the file and forgets it: it does not end up in the chats, on the disk or in what the model reads. From the phone the PDF is opened on the phone and the password stays there. Projects cannot read a locked scan: attach it to the chat.

### Asking about a sentence

Open a PDF or a book attached to a message, select a sentence and write your question in the field at the bottom: the viewer closes and the question goes into the chat with the sentence, the file name and the page (or the chapter), so the answer can cite it. With an empty field it asks to explain it. For a page that is only a picture Fioca says there is no text to select. Project documents do not have this.

### Highlighting a PDF

Open an attached PDF and select a sentence: beside **Ask about this…** there are three colours (yellow, green, pink) and **Note**. A click on a mark opens its note or removes it. At the top, **Save a copy** writes a new PDF with the marks, which other programs (Preview, Acrobat) show too and can remove; the original is not touched. Notes the PDF already had are shown as well.

The marks stay while Fioca is open, also when you close the document: **if you quit Fioca without saving a copy, they are lost**. From the phone it works only for a PDF attached from that phone, while the page stays open, and the copy is downloaded.

Limits: you cannot mark a PDF with a password, pages that are only a picture (there is nothing to select) or the documents of a project (Fioca keeps only their text).

To have the document read to you there is [**Listen**](voice.md#listening-to-a-document).

### Copy without personal data

In an opened document (an attachment or a project document), **Copy without personal data** covers IBANs, tax codes, e-mail addresses and telephone numbers and shows what it covered. **Save Word…** makes a new Word file with the text only, without the layout; the original is not touched. **Names and addresses stay**, and something may slip through: reread it before sending it. It works on Windows too.

### Text from a photo (Mac)

On the thumbnail of an attached photo the **Aa** button reads the text with Apple's recognition, on the computer, and writes it in the message under what is already there. If the chat's model cannot see pictures (for example `qwen2.5-coder`), Fioca does it by itself: it reads the text of the photos and gives it to the model in their place; the photos stay in the chat. A photo without writing arrives as “no readable text”, and the model says so.

### Scanned PDFs (Mac)

A PDF made only of pictures is read by Fioca with Apple's text recognition, on the computer: it comes in as a text document (up to 30 pages) and works with a model that cannot see images. On the phone and on Windows the pages still go in as photos.

## Files and folders on the computer

In the app window, on the computer, you can also write in your message the path of a file or folder (or a `file://` address). Before sending, Fioca asks permission and shows what it is about to open: **Allow**, **Send without reading** or **Cancel**.

- It reads the contents of a file as if you had attached it: PDFs, Word (`.docx` and the old `.doc`), Excel (`.xlsx` and the old `.xls`), text (code too) and photos.
- Of a folder it reads the files in that folder: text, PDF, Word (`.docx`, `.doc`) and Excel (`.xlsx`, `.xls`), up to 20 files and 150,000 characters. Folders inside, and files of other kinds, stay names. If the text does not fit the context, it is read in parts, like a long document.
- The model cannot open anything on its own, and you cannot ask for this from the phone.
- If that chat's model is online, the permission box says that the contents will leave the computer.
- What it reads is saved in the chat, like an attachment.

To copy a path: on Mac, ⌥⌘C in the Finder; on Windows, right-click and **Copy as path**. You can also just drag the file onto the chat.

### Tidy the Downloads

In **More** in the sidebar, **Tidy the Downloads** puts a folder in order. Choose the folder to tidy and, if you like, where the files go (at first the same one). With **Read the files** the model on this computer reads the beginning of each one and proposes a clear name and a folder: those already there, or Home, Car, Bank and taxes and others.

In the list each file has its tick; those Fioca is not sure of have none. Old installers (more than two weeks) and second copies are grouped and go in “To throw away”, inside the folder tidied. **Move N files** moves them. Nothing is ever deleted or written over, and **Undo the last time** puts everything back, also after closing Fioca.

Limits: only in the computer's window (Mac and Windows), not from the phone. Photos, videos and scans stay where they are. Up to 300 files at a time; forty take a few minutes. A file changed after it was read stays where it is. A file changed after it was moved is not put back by the undo, and Fioca says so. The home folder, the whole disk and the system folders cannot be chosen.

## Translating, comparing, revising

### Translating a whole document

**+ › Translate a document…**, pick a Word file or a PDF and the language. Fioca translates a group of paragraphs at a time with the everyday model; you can close the sheet, and the answers of the chat come first. **Stop** stops, and the same file picked again goes on from there, even after closing Fioca (for two weeks). A Word file stays as it was, with titles, lists, tables and pictures: only the words change (bold on a word inside a sentence is lost).

From a PDF Fioca rebuilds titles, lists and tables in a Word file. At the end it checks that no paragraph is missing and that numbers, dates and names are the same, and shows the ones to look at. The original is not touched. Only from the computer's window, Mac and Windows, and with a model that stays here: from the phone the file would not be on the computer. Ten pages take about three minutes with Gemma 4 26B.

### Filling in a Word template

**+ › Fill in a Word template…**, pick a Word file with fields in brackets, like `[Name]` or `{{Name}}`, and an Excel or CSV with the names of the columns in the first row: each row is a letter. Fioca pairs fields and columns by name, without the model, and only when it is sure: for example `[First name]` and `[Surname]` do not both take a “Name and surname” column. A field without a column is in amber: you choose a column or **The same text for all**.

Fioca says which rows are incomplete: there the field stays written in the letter, or tick **Skip the incomplete rows**. **See the first** shows the text. **Create N letters** writes a Word file for each row in the folder you pick, or with **One Word file, a letter on each page** a single file (not offered when the template has fields in the header or in notes, or a different first page). Style, tables and pictures stay; dates and amounts come out as you see them in the sheet. Nothing is ever written over.

Limits: only from the computer's window (Mac and Windows), up to 1,000 rows; the first visible sheet with rows is used. Hidden or filtered rows get no letter, and Fioca says how many there are.

### Comparing two documents

Attach two files and tap **Compare**: the removed and added sentences show beside the chat, with arrows to move from change to change. No model is used, so it is instant and exact. The first attachment is the “before”.

### What changed between two texts

With two Word files, PDFs or texts attached (say, two versions of a contract), ask “what changed?”: Fioca finds the sentences that entered, left or changed and shows a before/after table, without the model doing the comparison. Two Excel or CSV files work the same way, cell by cell.

- **Revising a text.** Attach or paste a text (a few sentences at least) and ask to fix it or rewrite it. A card appears under the answer; **Open the revision** shows the text beside the chat with the differences word by word. ✓ accepts a change, ✗ rejects it, ↺ puts it back on hold; **Accept all** and **Reject all** cover all of them. The text at the bottom has only the accepted changes: **Copy the text** or **Save as Word** (from the computer). It works on the phone too, where the panel covers the chat.

## Working on PDFs

### Joining, splitting, filling in

With one or more PDFs attached, ask «join them into one», «keep pages 1-3 and 5», «turn the second page», «divide it in two» or «fill in the form: my name is…». The pages appear small under the answer: tap one to turn it or take it out. For a form there are its fields, to correct before saving. You write the new PDF yourself with **Save PDF…**, wherever you like (when dividing, you choose the folder); the attached one never changes.

It works from the window on the computer, as long as the attached file is still where it was. A PDF with a password does not open, and the copy of a signed PDF loses its digital signature; if you join or divide a PDF with a form, in the new one the answers can be read but no longer changed. The card says so.

### Signing

With a PDF attached ask «I want to sign it», then **Add the signature**. Draw it on the white sheet keeping the mouse or the trackpad pressed, or take it **From a photo** of a white sheet. It lands at the bottom of the last page: drag it where it goes, pull the dot to change its size, move between pages with the arrows and **Add it here too** when more pages need it. With **Keep it for next time** it stays on this computer, locked and out of the copies; to have it forgotten, **Draw it again** and untick the box. It is a drawing, not a digital signature: where the law wants one, it is not enough.

- **Photos to PDF and page numbers:** send the photos of a document and ask «make a PDF of them»: every photo becomes an A4 page, and they can be joined to the attached PDFs. On every PDF card the menu **No numbers** adds page numbers, in the middle or on the right.

## Study

### Study cards

With a document attached, ask to review it or for a quiz. Under the answer come questions and answers, one at a time: **Show the answer**, then **I knew it** or **Review again**. At the end it says how many you knew, and **Review** goes over the missed ones only. The missed ones are remembered: from the chat’s menu, **Study cards** opens the deck again and **Review the missed ones** only those, even another day.

They stay in the chat, so they stay in the copies too. **Quiz me:** under each question you can write your answer; **Correct** shows the card's answer with the words that were missing («Missing: 1648») or says everything essential was there. Fioca compares them word by word, without the model: it works from the phone and offline too.

- **Today’s cards:** in **More** in the sidebar, on the phone too, for those who have study cards. One deck with the cards of all the chats: first those due today, then up to 10 never seen, with **I knew it** and **Review again**.
- **Quiz me aloud:** in **Today’s cards**. Fioca reads the question, listens and says what was missing; then say “I knew it” or “review again”, or tap the button. It works with the model off too. Only in the Mac's window: not on Windows or the phone. It is also in the card under an answer, for that deck alone.
- **When they come back:** every card you answer, under the reply too, has its day, worked out by the FSRS method: further each time you know it, tomorrow when you do not. Cards already being reviewed keep their day. In the chat menu, **Due for review today · N** opens only today’s. Temporary chats do not count; a deleted chat takes its cards away.
- **The day of the exam:** in **Today’s cards**, write the date for the cards of a chat. The ones never seen are shared over the days left, on the eve they all come back, and a line says whether you are up to date. After the exam everything is as before.
- **ePub books:** an `.epub` book without protection is attached like a document or put among the documents of a project, and is read by chapters. The answer cites the chapter, and a click on “ch. 3” opens it, from the phone too. An attached book goes up to 150,000 characters; among the documents of a project up to a million, which is nearly any novel whole. Protected books (DRM) do not open, and Fioca says so.
- **Reviewing a book:** among the [documents of a project](projects.md#project-documents), an ePub book or a PDF with a table of contents has the **Review** button. It shows today's chapter: up to ten lines (a click opens the book where it says so), the map of the chapter and up to five cards. **N cards from today** puts them in **Today’s cards**, through a chat of the project that the phone sees too; **Skip** goes on, even before the chapter is prepared. It is one chapter a day: use the arrows and **Go on to the next now** to move on by hand. Every line and every card is looked for in the chapter, words and numbers: what is not found is dropped. The chapter is prepared when you open it, in some tens of seconds.
  Limits: only in the computer's window (Mac and Windows) and with a model that stays on it. A PDF without a table of contents, or added before this version, has no button (add it again). A very long chapter is read only in part, and the card says so.
- **Presentations:** attach a document, or name the subject, and ask «make me 6 slides». The card shows them in small, the first one as the cover: tap one to correct its title and points (one per line), or press **Remove this one**. **Save .pptx** writes the file, on a white background, to open and finish in PowerPoint or Keynote; it has no pictures or themes.
