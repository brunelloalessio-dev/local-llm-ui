# Web, instructions and other apps

[Guide](../guide.md) › Web, instructions and other apps. [In italiano](../../guida/web-e-istruzioni.md)

**On this page:** [Searching the web](#searching-the-web) · [Context](#context) · [My instructions](#my-instructions) · [The plan](#the-plan) · [From other apps, on the computer](#from-other-apps-on-the-computer)

## Searching the web

- With Web on, if you paste only an address into the message box, the buttons **Summarise** and **Key points** appear: one click sends the question with the link.
- **A helper for long searches.** With Web on, for a comparison or a round-up that needs several pages, the model can hand the search to a helper: it searches and reads in a context of its own (at most 4 pages) and gives back only a summary with the sources, so the chat does not fill up. The helper's steps show above the answer. Nothing to switch on.

### Deeper web search

In Settings › Model, with Web on, the model makes at least two searches with different words, reads 4-6 pages and says where the sources disagree. If it searched but read few pages, Fioca tells it which of the pages it found to open. More complete, slower.

### Your own SearXNG

If you run a SearXNG server at home (with its JSON format switched on), write its address in Settings › Model, under the model address, and web search starts there instead of DuckDuckGo. If the server does not answer, Fioca falls back to DuckDuckGo. The address can only be changed on the computer.

### Weather, exchange rates and Wikipedia

With Web on the model has three more tools: **weather** (now and up to 7 days, from Open-Meteo), **currency exchange** (with the day's reference rates of the European Central Bank, indicative) and **Wikipedia** (the start of the best matching article). They answer with real data instead of from memory, and the source appears among the answer's sources. Only the place name or the words searched leave the computer; for exchange rates, nothing of yours. With Web off they are not there.

### Long pages

When a page does not fit whole, the model no longer gets only its start: it gets the start and the paragraphs about your question, with “[...]” where something is left out.

### Calls written as text

Some small models, instead of using a tool, write its call as text (a piece of JSON). If the answer is only that and the tool was offered, Fioca runs it anyway and the model carries on.

### Pages read and room in the chat

The text of pages read on the web stays for the answer that read them and for the next message; after that the model keeps only their title and address, so the chat has room to go on. If you need a detail again, with Web on the model can open the page again.

## Context

The «context» is the model's working memory. On a computer screen, under the message box, **contesto N%** shows how much of it the chat takes. From 70% a warning appears with **Compact**: the model summarises the conversation, a piece at a time if it is long, and from then on uses the summary.

The messages stay visible and, with a model that stays on the computer, when a detail is missing from the summary the model looks them up again (above the answer, «Ho cercato nelle chat», I searched the chats). With an OpenAI-format server there is no percentage, because the limit is not known; the warning appears only for very long chats.

### Summary by itself

With **Summarise long chats by itself** on (Settings › Model, on to start with), when a chat passes 70% Fioca does not wait for your Compact: after the answer, while you read, it summarises the old part and keeps the latest two exchanges word for word. If you write before it is done, it drops it and answers. Not with an online model, nor in automations. If the same model fails twice in a row in a chat, a notice above the box suggests Compact, a new chat or a smaller model.

## My instructions

Ready texts you use often, saved once. Open them from **My instructions**, in **More** in the left bar: **New ready text** asks for a name and the text, **Use** puts it in the message, **Edit** changes or deletes it. Typing **/** at the start of the message shows the list above the box: filter by typing, arrows and Enter choose, Esc closes. In ⌘K, typing a word of the name shows them as “Ready text: name” (“Testo pronto: name”). You can save and use them from the phone too. At most 100. The downloaded copy does not include them.

### Requests with blanks

If the text has blanks in braces, like `Write to {client} about the invoice for {month}`, using it opens a small form with a field for each: **Send** goes once they are all filled, with the values in place. With a procedure, the values reach the model in the message, one line each. The values travel only in the message.

### Procedures

A procedure is an instruction that is not pasted: Fioca *follows* it to answer the message you write next. **New procedure** asks for a name, a line about what it is for, and the steps, one per line. Pick it from the **/** list (it carries a “procedura” tag) or with **Use**: “Procedure: name” appears above the box, with a cross to remove it.

The steps go to the model with your message; the chat keeps your own text, with the procedure’s name under it. **Export** saves it as a Markdown file with a header (`name`, `description`), like a `SKILL.md`; **Import a file** reads one. Only the text is read: scripts in a skill folder are never opened or run.

If the steps are **numbered** (`1.`, `2.`…), they become the **plan** above the answer and are ticked as Fioca works, without the model having to write it; with the **Plan** button on, the usual way stays: the plan first, then your «Go».

A procedure can also be linked to a **project** (“Starting procedure” field: it applies to the first message of every chat in the project, unless you pick another) and to an **automation** (“Procedure” field: the request follows it at every run). Both fields only appear if you have at least one procedure.

With **Keeps a notebook** a procedure remembers something from one use to the next: the model rewrites it at the end, and you read and change it in the form.

### The model picks by itself

When you pick nothing, the model sees the name and the “what it is for” line of your procedures (up to 20) and, when the request clearly matches one, opens it and follows it (if the message holds every word of the procedure's name, Fioca reminds it at the end): “Following the procedure “name”” appears above the answer, and numbered steps become the plan. Procedures without the line are not shown to it: they are only used when you pick them. This does not apply to automations, which follow their own.

## The plan

When a request takes more than one step with the tools (for example search, read and then calculate), the model writes the steps in a list above the answer and ticks them as it works. It asks for no extra permission. How often it does depends on the model.

With the **Plan** button (next to Web and Reasoning, in Chat only) the model writes the steps first and stops: **Go** starts it, **Change** takes you back to the box to say what to change, **No** drops it. The button stays on until you turn it off.

## From other apps, on the computer

The address `fioca://ask?text=…` opens Fioca with the question already written in an empty chat: **it does not send by itself**, you press Enter, so a link cannot make the model work for you. For example `fioca://ask?text=Summarise%20my%20notes`. Use it from Shortcuts (the **Open URL** action), a note or another app. It works on the installed app, on Mac and Windows.

### Asking about selected text (Mac)

In Settings › General turn on **“Ask Fioca” in the Services menu**. Then, in any app, select some text, right-click › Services › **Ask Fioca**: Fioca opens with the text written, for you to send. Turning the switch off removes the entry.

### The quick window

With **⌥Space** (on Windows **Ctrl+Alt+Space**), from any app, a bar appears in the middle of the screen: type, Enter sends, and the answer scrolls below. **⌘Enter** opens that chat in the big window, **Esc** closes, and a click outside puts it away too. The question becomes a new chat, in the base project. It also opens with `fioca://rapida`. On the Mac there is an icon in the menu bar too, with “Ask Fioca” and “New chat”.

You can change the keys in Settings › General (**Quick window shortcut**, or “None”). If another app already uses the same keys, Fioca leaves them to that app: pick others. If you have copied some text, its beginning shows under the field with **Summarize** and **Translate**; typing hides the row.

When an answer written from the window takes **more than 20 seconds** and the window is not in front, a notification arrives: tap it to open the chat. It does not arrive from the phone or for automations (those have their own).
