# Chats, projects and memory

[Guide](../guide.md) › Chats, projects and memory. [In italiano](../../guida/progetti.md)

**On this page:** [Finding and keeping chats](#finding-and-keeping-chats) · [Projects](#projects) · [Project documents](#project-documents) · [What Fioca remembers](#what-fioca-remembers)

## Finding and keeping chats

- You can rename and delete chats, and search with **Search** by title and inside messages. You can also type `modello:gemma`, `dopo:2026-12-01` and `prima:2026-12-10` in the field. With Ollama on this computer and the `embeddinggemma` model (`ollama pull embeddinggemma`, about 600 MB), **By meaning** shows under the results: chats about the same thing in other words.

  Fioca never downloads the model by itself and the text of the chats stays on the computer; the numbers that stand for them are kept in `embeddings.json` next to the chats and refreshed on their own when Fioca is not writing and there is room, or at the next search (delete it to remove them at once). **Delete** does not ask for confirmation: for a few seconds there is **Cancel** at the bottom. If the chat was answering, the answer stops.
- The model suggests the title after the first answer; a title you write yourself stays.
- **Bin**: a deleted chat stays 7 days in **Bin (n)** at the foot of the sidebar; from there you **restore** it, delete it at once (two clicks) or empty the bin. Empty and temporary chats do not go there. To remove a chat at once with no bin, its menu has **Erase everything…**: after a confirmation it also disappears from the search by meaning and from the copies Fioca keeps on the computer (the ones you downloaded stay).
- **Temporary chat**: the little ghost next to **New chat** opens a chat that is not saved: not on disk, not in the copies, not in the search by meaning. It goes when you open another chat or close Fioca. A ghost with eyelids follows you with its eyes; with reduced motion on it stays still. Copy what you need before leaving.
- **Pin to top**: two chats stay above the others and do not expire.
- With a number of days in the settings (0 keeps them all), at startup Fioca keeps the chats touched in that period. A brand new installation starts at 0, unless you choose 30 the first time; if you already had Fioca, nothing changes. Empty chats are removed, except the open one.
- During the last three days a box says how many chats are about to be deleted: **See which** lists them and lets you pin them, **OK** hides it, on that device, until more chats join them. Chats written by an automation that you never answered do not make it appear: they are still in the list.
- No chat is deleted without three days of warning (a little less if chats are kept for under four days). If Fioca stayed closed, on reopening the expired chats are still there, the box appears, and they go at a start three days later or more. **Restore a copy** instead does not bring back chats that have already expired, and says so. Opening a chat is not enough to save it: pin it, or write in it again.

### Search past chats

If you ask about something said before (“what did we decide for the bathroom?”), the model can search your chats on this computer and answer saying which chat it comes from; “I searched the chats” appears above the answer. It searches by words and, if the small search model is installed and fits in memory beside the chat model, by meaning too: it finds the chat about tiles even when you ask about the renovation.

The index prepares itself when Fioca is not writing and there is room in memory, so it does not have to be opened by hand the first time. It only reads, skips temporary chats, and is not there with an online model or in coding chats.

- In Settings › Data, **Import…** (only in the computer's window) brings in the chats you exported from ChatGPT or Claude: pick the zip (or the conversations.json file) and the chats go into the project «Importate» (Imported), with their dates, searchable like the others. Everything is read on the computer; a chat already imported is not repeated, and those older than the days Fioca keeps chats stay out (it tells you).

## Projects

A **project** is a folder of chats with its own instructions, for example Home or Work. You can have 19.

- Create one with the folder icon next to **Projects**.
- The **+** next to its name starts a new chat inside it, which follows the project's instructions.
- **Model**, in the project sheet: new chats of that project start with it (the others keep the usual one), and its short name shows next to the folder.
- From the project's three dots, **Instructions** changes them, or deletes the project (the chats stay, outside the folder); **Rename** changes the name in place; **Delete with its chats…** removes the project and its chats after a confirmation that says how many: the chats go to the Bin for 7 days, the project's instructions are lost at once.
- From a chat's three dots, **Move to** puts it in a project or takes it out. On the computer you can also **drag** it onto the project, or onto a date heading to take it out of the project.
- Chats in projects expire like the others.

Each project has:

- **Instructions**: what it is about and how to answer, up to 8,000 characters;
- **Things to remember**: facts, up to 20,000 characters. The longer they are, the less room is left for the conversation. They are also a file in the folder `llm-locale/quaderni` inside Documents: **Open the things to remember as a file** opens it, and Fioca reads your saved changes;
- **Sites to read for the digest**: one site or feed per line, which the digest reads first.

For chats outside projects, the same three things are in the settings, under **Memory**: **Things to remember**, **How to answer** and **Sites to read for the digest**.

## Project documents

Policies, contracts and price lists that a project always needs no longer have to be attached every time.

From the project's dots, **Documents…** opens their sheet; **Add documents…** (only from the computer's window) takes PDF, Word, Excel and text files, up to 30 per project; **Add a folder…** takes those of a folder and its subfolders (the name is the path inside the folder), says “28 files added. 5 skipped.” and, with the list opened, what was skipped and why.

**From the phone**, in the same sheet, **Photograph a sheet…** opens the camera or the photos (up to 6, one per page): the Mac reads their text, the document is named after its first line and the photo is not kept. With Fioca running on Windows photos are not read. The phone can only add: removing needs the window.

Under the list, only in the computer's window, **Search the documents** finds the pieces with Enter, without waking the model: the file name, the page and the excerpt. When a question needs it, the model searches them the same way (above the answer, «Ho cercato nei documenti» shows the files and pages) and says which document it used. The project folder shows a **Documenti · 3** row.

**Where the paper is:** with the pin next to a document, write where you keep the original (“blue binder, 12”). It shows in the list and in the dossier, and the search finds it. Only in the computer’s window.

When the answer cites a page found this way, «[pagina N]» becomes the «p. N» chip: in the computer's window a click opens the text of that document at that page (Fioca keeps only the text, not the file). On the phone it stays plain text.

With Ollama on this computer and the small `embeddinggemma` model already downloaded, the model's search also finds pieces that say the thing in other words (“can I change my mind?” finds the “right of withdrawal”): Fioca prepares the numbers of the pieces while it is not writing, never during a reply and without downloading anything; without the small model the search is by words only.

Of a PDF up to 600 pages are read. An ePub book, or a PDF with a table of contents, also has the [**Review**](documents.md#study) button, a chapter a day.

- Fioca keeps only the **text** of the documents, on this computer, encrypted if the chats are. On the Mac a scanned PDF (made of images) is read with the Mac’s text recognition, the same one used for photos, and a PDF that already has text keeps that text. On Windows a scan has no text and is refused.
- The documents are **not in the copies** (daily, weekly, «Scarica una copia»): keep the originals. They are in **Export my data**.
- The model searches them **only when it stays on this computer**: with an online model the documents do not leave. With **Web** on, it asks above the answer before searching them, as for the Calendar (from the phone and in automations with Web on it does not search them).
- From the phone you see the list and can ask; adding and removing happens on the computer.
- Deleting the project deletes its documents too.

### Dossier

From the project's dots, **Dossier** puts one thing of the house (car, boiler, rent, cat) on one page. On top: until when the insurance is good, how much you spent this year and the next deadline. Below: documents by type, dates, spending, contacts, letters written and chats. Every figure opens its document. It prints.

The **Timeline** puts on twelve months the deadlines, the documents and the events added to the Calendar from the project's chats. A click on a month shows what is in it. Only in the computer's window.

New documents are read once with **Read N new documents**, by the model of the project, only if it is on this computer. Only spending with a date counts, up to today. From the phone you see only the names of the documents, the contacts and letters from chats, and the chats.

## What Fioca remembers

If an answer brings up a lasting fact about you, **Keep as a note?** appears: **Keep** adds it to those things to remember (the project's, if the chat is in a project), **No** discards it. Nothing is written without your say.

- **Memory.** Besides proposing new lines, the model can propose to **rewrite** or **remove** a line of the «things to remember» note, for example if you say you moved. A card under the answer shows what changes: the note changes only with **Keep**.

When the notes grow long, **Tidy the notes** (Settings › Memory) asks the model to suggest merging repeated lines and dropping outdated ones. Each suggestion is accepted or refused; then you save as usual. It does not run with an online model. Once a month, when the notes are long enough, Fioca reminds you above the chat: Not now waits another month.

**What Fioca knows about you** (Settings › Memory) lists, line by line and project by project, everything Fioca remembers. From the computer each line can be corrected (the pencil) or removed (the cross), and **Remove all** asks first; changes count with **Save**. From the phone it can only be read. The notes stay with the chats, encrypted when encryption is on.
