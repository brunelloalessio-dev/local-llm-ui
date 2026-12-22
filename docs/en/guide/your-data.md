# What stays yours: data, copies and security

[Guide](../guide.md) › What stays yours: data, copies and security. [In italiano](../../guida/dati.md)

**On this page:** [What stays on the computer](#what-stays-on-the-computer) · [Web and what is read on the computer](your-data.md#web-and-what-is-read-on-the-computer) · [Lock and encryption](#lock-and-encryption) · [Copies and restoring](#copies-and-restoring) · [Figures, errors and space](#figures-errors-and-space)

## What stays on the computer

- **What stays on the computer?**, in the **⋯** menu at the top of the chat, says for that chat (an amber dot on **⋯** means the model is online) where the model goes, whether web search is on, whether it passes through Telegram and (in the window) whether the Calendar is on.

### Personal data and online models

With a model that does not stay on the computer (Ollama Cloud, a server away from home), IBANs, tax codes, e-mail addresses and phone numbers go out as placeholders (`[IBAN_1]`, `[EMAIL_1]`…): the online model never sees them and the real values come back in the answer. Photos cannot be hidden. With a model that stays here nothing changes.

## Web and what is read on the computer

With **Web** on, when the model is about to use an external program or read the Calendar or reminders, the answer stops:

- **Turn Web off and use it** switches **Web** off for that chat and goes on: nothing it reads can leave in a search. It stays off until you turn it on again.
- **Use it with Web on** goes on with the network on. The risk is that what it read ends up in a search, also because a page with hidden orders asks for it: use it for things you do not mind leaving.
- **No** reads nothing.

It asks every time.

## Lock and encryption

**Lock with Touch ID** (a Mac with Touch ID only, **Settings › Security**, off to start with): hides the Fioca window until you prove it is you with Touch ID or the Mac password. You choose after how long without using the computer it closes by itself (only when it opens, 1, 5, 15, 30 minutes, 1 hour; 15 to start with) and whether it also closes when the Mac sleeps or the screen locks (off to start with). It covers the computer's window; the access code protects phones and other computers.

### Encrypting the chats

In Settings › Security, **Encrypt the chats…** (computer only, off by default) encrypts the chats, the daily and weekly copies, also in iCloud Drive, the meaning-search index and the project documents. Whoever takes the disk or the switched-off computer cannot read them; it does not protect against someone using the computer while it is on and your session is open. The key lives in the Mac's Keychain (on Windows, in the user's protection).

On the Mac the system's `security` command reads it, so the password is not asked after every update; in exchange another program run by your user could read it too. A **12-word phrase** rebuilds it on another computer: it must be written down and checked (two words to retype) before anything is encrypted, and **Save in Passwords** copies it to your password manager.

**Whoever loses the phrase and the computer loses the encrypted chats: nobody can recover them, not even Fioca.** Before encrypting, Fioca keeps a clear copy, reads everything back and, if a step fails, goes back to how it was. If the key is missing (a folder that came from another computer) Fioca writes nothing and asks for the phrase. **I already have a phrase** opens chats and copies encrypted elsewhere. The phone works as before. Left in clear: the external tools' settings, the repo list, the copies of changed files and the project notes.

## Copies and restoring

- Chats and settings: always on the computer. On Mac in `~/Library/Application Support/Lume/dati.json`, on Windows in `%APPDATA%\Lume\dati.json`. Unless you turn on encryption (above), these are ordinary files.
- **Copies on this computer.** One copy a day in `backup/`, next to the data (the last seven are kept) and one before every new version (the last three). In **Settings › Data**, from the window, **Restore** puts back the chats and projects of that copy, after copying the current ones. If at startup the chats file is damaged, Fioca starts again by itself from the last good copy and says so above the chat: what you wrote from that day on may be missing. The damaged file stays in the data folder.
- In Settings › Data, **Copy every week** (*Copia ogni settimana*): pick a folder (an external drive is best) and Fioca saves chats and projects there by itself once a week, as `fioca-chat-YYYY-MM-DD.json`; the last four stay and other files in the folder are never touched. Fioca never creates the folder: if it is missing (drive unplugged) it says so. It is chosen on the computer only. Restore with **Restore a copy**. After writing it, and then about once a day, Fioca opens it again: under the folder it says how many chats are inside, and if it does not open it sends a notification and keeps the older copies.
- **Copy to iCloud Drive (Mac).** In Settings › Data, next to the weekly copy, **Use iCloud Drive** picks the “Fioca” folder inside iCloud Drive. The copy is not encrypted: anyone who gets into your Apple account can read the chats.
- In the settings, **Download a copy** saves chats and projects; **Restore a copy**, on the computer only, replaces them. It first saves the current ones in `backup/` (the last three of these are kept) and tells you if any chat is left out. Model address, key and Python stay those of the computer.

- In Settings › Data, **Export my data** writes a folder that opens without Fioca too: one page per chat, plus projects, instructions, automations and settings. Keys, tokens and secret addresses are left out; the folder is not encrypted, even when your chats are. It is not for restoring chats: the copy is for that.

## Figures, errors and space

- **Fioca health** (Settings › Data, «Show») sums up version, model, size of the data, what is on and the last error, and can be copied as text: no chat text, paths or addresses.
- In Settings › Data, **How the models are doing** (Come vanno i modelli) shows, per model and over the last 30 days, how many answers it wrote, how many seconds each took, how full the context was, a bar chart of answers per day, the total, and the votes (good and to improve) of the answers whose chat is still here. Only numbers, in `uso.json` next to the chats, never any text; **Reset the numbers** erases them (votes stay on the answers).

  They start with the first answer after the update. With at least three answers in both weeks, a line compares this week's seconds with the week before, with **slower** or **faster** when they change by more than a quarter. If a model failed, the **Errors** line says how many times and on which kind of request: with photos, with documents, long message, with the web, in Coding (errors of a server that is off do not count).
- **Your year with Fioca:** in Settings › Data, «Show your year» opens a window with your chats, the messages you wrote, the answers you got, the chats from automations, the busiest day and the model used most that year. It opens by itself once, from 26 to 31 December. The numbers are counted on the computer from the chats still there (the window says so when chats are kept for a number of days) and no text leaves it.
- In Settings › Data, **Error log** shows the latest 50 errors of the model, the search, the automations, the tools and Telegram, with the day, the cause in plain words and what to do. They stay after a restart, only on this computer (`error-log.json` next to the chats), with no addresses, paths or keys; **Copy** and **Save** give them to whoever helps you, **Clear** (only from the computer's window) erases them.
- Also in Settings › Data, **Disk space** says how much is left where the chats and copies are. Under 5 GB the row says so, with one notification a day at most.
- In Settings › Data, **Free up space** removes the files Fioca left in the computer's temporary folder (tried programs, scans, downloaded installers, when older than ten minutes) and says how much space came back. **Rebuild the search index** makes the search by meaning forget its numbers: at the next search they are made again for every chat, including documents attached to old ones (the first time is slow).
