# Calendar, automations and reminders

[Guide](../guide.md) › Calendar, automations and reminders. [In italiano](../../guida/calendario.md)

**On this page:** [This week and today](#this-week-and-today) · [The morning sheet](#the-morning-sheet) · [The Calendar](#the-calendar) · [Do it all](#do-it-all) · [Timers](#timers) · [Automations](#automations) · [The digest](#the-digest) · [Telegram](#telegram)

## This week and today

In **More** in the sidebar, **This week** opens the seven days, Monday to Sunday, with the Mac’s events and reminders and, if you turn them on, the [birthdays](#birthdays): Fioca only reads, without the model. Elsewhere the sheet says it is not there. **The coming months**, under the days, puts on one row of twelve months the deadlines of the documents of every project and the events added from the chats: a click on a month shows what is in it (only in the computer’s window).

Under the days, **From your documents** lists the deadlines of the next two years written in the documents of your projects: the end of policies and contracts, renewals, payments, the last day to cancel (from the notice period) and the end of a warranty (from the day of purchase). Fioca finds them, without the model, and only where the text says so clearly: some may be missing.

A click opens the document at its page, **Remove** takes a wrong one away, **Remind me before** proposes a reminder, which goes into Reminders only when you press **Add** (on Windows a calendar file opens). They are shown in the computer’s window, on Windows too, not on the phone. “What do I have today?” reads the Calendar only if it is on in Settings and the chat is not using the Web.

On an iPhone the shortcut stops waiting after a while: for the digest, open Fioca, the chat is there anyway. On the Mac you can also use the **Open URL** action with `fioca://ask?text=…`, which writes the question without sending it.

### Birthdays

In **Settings** › **Tools**, **Show birthdays** starts off. Once on, Fioca reads only names and birthdays from the Mac’s Contacts (the Mac asks for permission the first time) and shows them in **This week** and **This morning**: “Marta Neri’s birthday, 40”. If the card has no year, the age is not said. Someone born on 29 February is shown on the 28th in the years without the 29th.

**Write wishes** opens a short draft to correct and copy; **Another** shows another one. The model does not write it and Fioca sends nothing.

Limits: only in the Mac’s window. Nothing is kept, and nothing goes to the phone or into a chat. On Windows there are no birthdays.

### Today

A new chat shows today’s appointments and reminders (on the Mac, with Calendar or Reminders on) and what the automations wrote today: a click opens their chat. On the phone only the automations appear. No model is involved.

## The morning sheet

In the sidebar, **This morning** opens a single page with today’s appointments and reminders, late reminders, the deadlines of the project documents in the next 14 days, what the automations wrote today and a new bill (added in the last 7 days) that costs more per day than the one before. With [**Show birthdays**](#birthdays) today’s are there too. The weather of a town and the day’s news are there only if you turn them on in the sheet, under **Choose what to show**. The news come from the newspapers you choose under **From** (ANSA, Rai News, AGI, Internazionale, BBC News) or from **Another RSS address**; not from a search engine. Some, such as Il Post, refuse programs. Every line says where it comes from, and the source opens the document, the chat or the page. **Print** prints it.

The model writes two lines on top only with **Write two lines** or at the automation’s time, and only a model that stays on this computer. Lines with a figure that is not on the sheet are thrown away.

The ready-made automation **The morning sheet** prepares it at the time you choose (07:00 to begin with) and a notification opens it; it writes no chat. For weather and news Fioca goes online: only the town’s name and the request to each newspaper go out, like opening its site.

Limits: only in the computer’s window, not on the phone. On Windows the appointments come from the private Calendar address and there are no reminders.

## The Calendar

Only on the Mac acting as server (macOS 14 or newer). In **Settings** › **Tools**, **Calendar** starts off. Once on, the model can read your appointments when you ask («what do I have tomorrow?», «what do I have next week?», «when am I free?»): this week and the next one run from Monday to Sunday.

Fioca calculates the free gaps, between 8:00 and 20:00: a gap under 30 minutes is left out, and an all-day event takes the whole day. If that period has more than 60 events, the gaps are not calculated and the model reads a shorter period again. A card, **Read from the Calendar · N events**, appears above the answer and opens to show the list. If that period has more than 60, the card keeps the nearest ones.

The Mac asks for permission the first time; you can take it back in System Settings › Privacy & Security › Calendars. If you ask for something that comes back (“every Monday”), the card of the event or reminder has a **Repeat** menu (every day, week, month, year) that you can change before **Add**.

### Adding an appointment

Under Calendar, **Propose events** starts off. Once on, if you write “remind me of the dentist Thursday at 9:30” the model does not write to the Calendar: it shows a card with the day, time and title, and the event goes in only when you press **Add** (**Not now** closes it). If the day or the time is wrong, the menu with the date opens a calendar: tap the day, change **From** and **to**, or tick **All day**.

It goes into the Mac’s default calendar, or the one you pick from the menu with its colour dot when you have more than one. If you already have an appointment at that time, the card says so in yellow (only with Calendar on; it stays on the card, the model does not read it). The **Alert** menu (15 minutes, an hour or the day before; the model picks it if you say “alert me the day before”) puts a Calendar alert in the event.

If you ask for more than one (“dentist and gym”), up to 5 share the same card, one row each and all ticked: untick the ones you do not want, a row’s arrow opens its date and its **Repeat**, and **Alert** and calendar apply to all; **Aggiungi i 2** (Add 2) adds the ticked ones. The same goes for several reminders. It never changes or deletes existing events. Proposing reads nothing, so it also works with Web on or an online model.

### Reminders

The same switch (now **Propose events and reminders**) covers “remind me to call Marco tomorrow at 3”. The card has an empty circle instead of the day; with **Add** the reminder goes into the Mac’s Reminders app, in the default list or the one picked from the menu, with an alert at the time given (it also shows on an iPhone using iCloud). The Mac asks for a second permission, Reminders. Fioca does not change or delete the ones already there.

**Remind me** is also under every answer (on the phone inside **More**). Fioca looks in the answer for the first date still to come and proposes a reminder: you can change the words, the day and how many days before. If it finds no date, you pick it. Nothing is written until you press **Add**. It needs **Propose events and reminders** turned on in **Settings › Calendar** (on Windows **Propose events**, and a calendar file opens). From the phone it needs the access code.

### Reading reminders

With the **Read reminders** switch (off to begin with, only on the computer) you can ask “do I have reminders today?”, “what is late?” or “what do I have this week?”. The Mac asks for the Reminders permission the first time. Fioca only reads: it does not tick off or change anything. It does not work with an online model; with web search on it asks first (see below).

- With an online model (for example Ollama Cloud) the Calendar is not read, because the appointments would leave the computer: Settings shows a yellow note.
- With **Web** on, before reading the Calendar or reminders the answer stops and asks: [Web and what is read on the computer](your-data.md#web-and-what-is-read-on-the-computer). If you switch a chat to an online model, the readings already made are not sent to it.
- Invitations are written by others too: the model reads them as data, not orders.
- If you installed Fioca from the website, the Mac may ask for the permission again after each update: Settings shows a yellow note with an **Open System Settings** button.
- The question cannot be answered from the phone: there, with **Web** on, nothing is read, and a yellow note above the box offers **Turn Web off**.
- The switch can only be changed from the computer; once on, the model can read the Calendar in a chat written from a phone at home too.
- The permission follows the app's signature. With `npm run certificato` (once) and `npm run installa` it stays across versions; whoever installs the downloaded `.dmg` gives it again after every update.

### On Windows

On Windows, in the same place, there is **Calendar address**: the private one from Google or Outlook. It stays on this computer, encrypted, and does not go out to the phone. The model reads the appointments from there, with the same rules (no online model; with **Web** on it asks first). **Propose events** shows the same card: **Open the file** opens a file to add to the calendar, and Fioca does not write by itself. Reminders stay on the Mac.

Repeating appointments are read also when they are “the last Friday of the month”, “the 15th and the last day of the month” “the last working day” (of the month, the week or the year), “the 20th Monday of the year” or a week of the year, with days added by hand and with changes “from this one on”.

## Do it all

Write “Plan Luca’s birthday party on Saturday 9 January from 16 to 19 at home”: Fioca prepares one card with the event, a few reminders, the list and a message to copy. Tap a row to correct it, untick what you do not want, then **Do these**. Nothing happens before the click. If something does not work, its row says why and **Try again** does only that one.

The message is only copied: you send it. Fioca does not buy, book or pay. Without a day in the request, it prepares only the list and the message. The event and the reminders need the Calendar switched on; on Windows they open as calendar files.

## Timers

Write “remind me in 30 minutes” (from 1 minute to 7 days: “remind me tomorrow”): a card appears under the answer with the minutes left, and **Cancel** to stop it. When it runs out the same chat gets a message and, if the window is not in front, a notification that opens it (even if you are looking at another chat). Timers survive closing Fioca: they ring when it is reopened. Up to ten at once. For a precise hour of the day (at 3 pm) use a reminder or an event.

## Automations

These are requests that start by themselves: the news at lunchtime, the week on Monday morning. Open them from **Automations**, in **More** in the left bar. Each one is a candle: lit or out.

The list is in three groups, on the phone too: **To look at** (an answer not opened yet, a run that failed or was missed, with **Open** or **Run it now**), **Running** and **Finished**, folded. The number beside **Automations** says how many wait; **Mark all as seen** clears them together.

### The ready-made ones

Eight come **ready-made**, with a dashed outline. One is [The morning sheet](#the-morning-sheet), another **The evening diary** (at 21:30, opens the [Diary](voice.md#diary); it notifies only if you have not written anything that day). Besides these and the two below there are **Weekly digest** (Sundays at 18:00, the news of the last seven days), **News I care about** (weekdays at 8:00, notifies only when there is something new), **This week’s offers** (Saturdays at 9:00) and **Watch a page** (its candle opens the sheet, where you paste the address).

If a project has [documents](projects.md#project-documents), there is also **Month-end closing** (the last working day at 9:00, no web): it searches the project documents for this month’s and next month’s deadlines, payments and renewals and puts them in a table with what, amount, due date, document and page. Fioca writes the table itself, even when the model does not start; if there is room in memory the model adds a comment with what to do.

It reads dates such as “15 December 2026”, “1st January 2027”, “15/12/26” and those of an Excel sheet, shows up to 30 rows and says how many are left out. An amount appears when “euro” or “€” is written next to it, or when the Excel column is headed “Importo”, “Totale”, “Amount” and the like; otherwise the column says “missing”.

If a document gives an end date and a notice period, the table also has the **last day to cancel** (only when the document has just one of each). For deadlines that matter, check the documents too. If Fioca may propose events, a card under the table ticks the deadlines from today on and adds them to **Reminders** or the **Calendar** (on Windows only the Calendar, by opening a file). Its candle opens the sheet, where you pick the project.

The first two: **Lunchtime news** (every day at 12:30, searches the web) and **My week** (Mondays at 7:00, no web: it reads the Mac’s Calendar and reminders and sums up your week. If it cannot read them, for example with the Calendar off, it says so and asks about your appointments. One you have already saved keeps its old request).

With Fioca in English they are called **Lunchtime news** and **My week**, and their requests are in English; one you have already saved keeps the language it was saved in. Tap the candle to switch one on as it is, or the rest of the line to change it first. If you delete it, it comes back among the ready-made ones.

- **Light a new one** asks for a name, the request, a time, the days, the kind of answer, a project (if you have any) and whether to search the web. At most 20. If an automation keeps the model busy for more than 45 minutes (for example with many audio files) it is stopped, and what was already written stays.
- Tap the candle to switch it on or off; tap the rest to change it, delete it or try it straight away with **Try now**.
- You can also ask for one by writing in the chat, for example “every morning at 8 give me the news”: a card appears under the answer with time, days and request. **Create** switches it on, **Change** opens it in Automations to adjust, **No** drops it. Nothing is created without your yes. Chats written by an automation never propose one.
- **Once a month:** under the days, **Every month** instead of the weekdays; the menu picks day 1…31 (in shorter months, the last day), the last day of the month, or the first or last working day (Saturday and Sunday are skipped, bank holidays are not).
- **Before an event:** under “When it starts” choose “Before an event” and 5, 15 or 30 minutes. Shortly before each timed event of the Mac’s Calendar, Fioca prepares a five-line card (what it is about, what you said before in your chats and project documents). It needs the Calendar switch on and a model that stays on the computer; web search is off. The event’s title and place go in the message. Guests are not read, for now.
- **Away for a while:** at the top of the list, **Pause until…** stops them all until the day you pick. Then they start again by themselves and what was skipped is not made up for; **Resume now** turns them back on at once. From the phone it needs the access code.
- **Folder to watch** (only from the computer's window): at every run the automation reads the new files of that folder, for example “every Monday sum up the new files”. Choosing the folder is the permission; **Remove** takes it away. A phone sees the folder but cannot change it. It reads one level, only text, PDF, Word and Excel files; files already read are not read again, and with nothing new no chat is made. It does not run with a model that is not kept on this computer.
- From the second time it says only what changed since the previous answer. If nothing changed, it says so in one sentence. The first time it writes the whole answer.
- **Notify me: Only if it changes**: the notification comes only if the answer differs from the last run's (capitals and spaces do not count); the chat is still written, and the first run always notifies. Changing the request starts the comparison again.
- **Notebook:** every automation has a notebook of its own, at the bottom of its sheet. At the end of a run the model may rewrite it with what it needs next time (what it has already seen, what to wait for); on every run it reads it back as data. You read and change it; **Undo** (Torna a prima) puts the previous version back. It stays on the computer.
- At the bottom of an automation’s sheet there is its **History**: the latest runs with time, duration and whether they worked, and **Open** to reread the chat of that time. One missed because the computer was off or asleep (past the eight hours in which it starts late by itself) is written there, with **Run it now** when it is the latest.
- They run only with the computer on and Fioca open, with the same rules as the digest: if the computer was asleep, within eight hours. One switched on after today's time has passed waits for the next time. With Ollama, two minutes before Fioca loads the model, so the answer starts on time.
- With the battery under 30% the digest, the month close and watched folders wait for the charger («Waiting for the charger» on their row) and start as soon as you plug it in; never skipped. Turn it off in Settings › General › **Wait for the charger**; a computer without a battery never waits.
- From the phone you can look at them and try them. To create or change them from there, the **access code** must be on; without it, the ready-made ones are not shown.
- The downloaded copy of your data does not include them.

## The digest

For a digest on the spot, choose **Digest** in the capsule under the message box and write what you are interested in.

In the settings or under **Automations**, **Morning digest** has it prepared by itself at the time you choose. It is off to begin with. If you switch it on, or change the time, after today's time has passed, it starts tomorrow. Fioca must be open; if the computer was asleep, it starts on waking, within eight hours. If it fails it tries twice more.

When it is ready a notification opens the chat (no notification if you are already looking at Fioca). You also find it among your chats. So that it also starts after a restart, switch on **Open Fioca at startup** in the settings.

The morning digest uses the sources listed in the settings, those for chats outside projects. For news it looks at newspaper articles, which carry a date.

## Telegram

In **Settings › Tools › Telegram bot**, off by default and only on the computer that acts as server. You create a bot with @BotFather, paste its **token** (it stays on the computer, encrypted) and list the **ids** allowed to write (@userinfobot gives them): anyone not on the list gets no answer, and with no ids the bot answers nobody. Fioca asks Telegram for the messages itself, so no port is opened.

Each person has their own «Telegram · Name» chat among Fioca's chats; `/nuova` starts a new one, `/stato` says whether the model answers and `/ultima` sends the last answer again. The bot answers only with a model that stays on the computer (the words of a forwarded voice note come back anyway), with no web search and none of the cards that act (Calendar, files, programs, external tools). **Telegram sees what you write and the voice notes you send**: those conversations do not stay only on the computer.

The bot understands **voice notes** too. One spoken to the bot is a question, and you get the answer; of one forwarded from someone else, or of a sound file, only the words come back, without using the model. Voice notes up to 16 MB; they are read by the computer. On Windows you first press **Download** in [Voice notes and meetings to text](voice.md#voice-notes-and-recordings).

Messages older than 10 minutes are not answered. You can also send it a photo or a file (PDF, Word, Excel, text), with or without a question: the model at home reads it. Those go through Telegram too. With **Send automations too** the result of an automation also reaches the bot (only the title, if it read the Calendar, reminders, documents, a folder or external tools).
