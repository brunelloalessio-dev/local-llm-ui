# Writing and reading the answers

[Guide](../guide.md) › Writing and reading the answers. [In italiano](../../guida/chat.md)

**On this page:** [Asking well with a small model](#asking-well-with-a-small-model) · [Writing](#writing) · [Exact sums, dates and checks](#exact-sums-dates-and-checks) · [The answers](#the-answers) · [Write with Fioca](#write-with-fioca) · [More chats together](#more-chats-together) · [Tables, charts and drawings](#tables-charts-and-drawings)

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

## Writing

- **Enter** sends, **Shift+Enter** starts a new line. The square stop button, or **Esc**, stops the answer: what is already written stays, and **Continue** under the answer takes it up from there. The same if Fioca closes or freezes while writing, or the computer switches off: the answer is saved every 15 seconds and, when Fioca opens again, under what was already written there is «Fioca closed while it was writing.» with **Continue**.
- ⌘K (Ctrl+K on Windows and in the browser) opens a box to jump to a chat, even by a word written inside it, or to a command: New chat, Settings, Automations, Lists, Collection, First tries. Under **Your things** it also finds the entries of the lists, the documents of the projects (by name), the meetings, the text of the instructions and what is in the Collection. In the window of the computer that acts as the server, from three letters on it also finds words **inside** the documents of the projects (up to 6 documents, at the first match): a click opens the text at that page, with the word coloured. With encrypted chats locked it finds nothing. Arrows to choose, Enter to open, Esc to close. Hovering a button that has only an icon shows what it does, with its shortcut if it has one.
- In the app window, ⌘F (Ctrl+F on Windows) searches the chat, the **View** menu makes the text bigger, and the window reopens where you left it. On Windows press **Alt** to show the menu.
- Also in the app window: **⌘Shift+R** redoes the last answer, **⌘Shift+C** copies it, **⌘Shift+W** turns Web on or off, **⌘B** hides the left bar and brings it back (on Windows Ctrl instead of ⌘). They are in the **Chat** and **View** menus too. While the bar is hidden, a button at the top left brings it back; the choice is kept after closing Fioca. They are not in the browser, which uses the same keys itself.
- In the message box, the **up arrow** (with the cursor at the start) brings back the messages you already sent in that chat, one at a time; the **down arrow** goes forward again, ending on what you were writing.
- **A draft per chat:** what you are writing stays in its chat even if you open another one, and a small pencil marks it in the sidebar. It stays on that device.
- **?**, outside the message box, shows the list of keyboard shortcuts (also in ⌘K, as «Keyboard shortcuts»).
- At the top right are search, the pen and the **⋯** menu (share the chat, temporary chat, Coding, what stays on the computer; on the phone search too). The pen starts a new chat (⌘N on Mac, Ctrl+N on Windows). The previous conversation rises as sparks into the candle, which then follows your mouse or finger and brightens as you type. If your system is set to reduce motion, everything stays still.
- Only a few entries stay at the top of the left bar (at first **This morning** and **Lists**; on the phone only **Lists**, because This morning is not there). The others are in **More**, right below: **This week**, **Today’s cards**, **Automations**, **Collection**, **Spending and purchases**, **My instructions** (those available on that device). In **More**, **Choose what stays on top** ticks which ones stay in sight; the choice is kept on that device. If study cards wait for today and **Today’s cards** is in **More**, the number is shown next to **More**. All the entries are found with ⌘K (Ctrl+K on Windows) too.
- **Colours of the chats:** from the menu (⋯) of a chat you pick a colour, and with **Name the colours…** you give it a name, for example “Work” or “Home”. Under the search are the dots of the colours you use: a click shows only those chats, another shows them all again. The names are the same on every device and go in the copies; the filter counts only where you tap it.

- **Web** is on for new chats. The model searches for facts and news, not to rewrite or explain. While it works, next to the candle you read what it is doing and the sites it reads appear one by one. When the answer is done a single line stays above it, for example **Ragionato 12 s · Ho letto 3 pagine** (Thought for 12 s · I read 3 pages), which you can open; the sources are underneath. At most 8 rounds.
- On the phone Web, Reasoning and Plan are behind a single button next to the model: it shows the icons of those switched on.
- **Think** adds a step of reasoning before the answer. It is slower.
- The kind of answer and the model are chosen in the capsule under the message box. **Chats** is ordinary questions and answers. **Digest**, **Recap** and **Analysis** produce a report; they follow the instructions in `Documents/llm-locale/prompt_sistema.md` in your home folder, if that file exists, otherwise the ones inside the app.

The model always receives today's date and the time of each message, in the time zone of the computer Fioca is installed on.

Your last message has **Edit**: it goes back into the box and, when you send it again, the answer is replaced.

The computer writes one answer at a time. The one in progress can be seen, and stopped, from every device.

## Exact sums, dates and checks

- For sums the model has a calculator, even with **Web** off. Above the answer appears **I did the maths**: open it to read the numbers it used, which is the thing to check. This needs a model that can use tools.
- Besides sums (square roots and logarithms too), the model has tools the program runs exactly: **unit conversion** (lengths, weights, temperatures, bytes…; not money), **dates** (differences, deadlines, working days, Italian holidays with Easter) **time zones and hours worked**, **numbers in letters** and **word and character counts**, **loan payments and compound interest**, and **checks of JSON, CSV, tables, IBANs, VAT numbers and Italian tax codes** (whether they are well written, not whether they exist; it also reads the date of birth from a tax code).

  Also: a **date said in words** («next Tuesday at 3», «in three weeks») becomes an exact date; **statistics** over a list (average, median, deviation, mode, percentile); on Excel and CSV sheets, **totals by group** («by category», or by month when the column holds dates); **equations, linear systems, derivatives, simplifying and areas** (the «risolvi» tool: exactly up to the second degree, by numbers beyond, and it says so); **phone numbers** checked and written with their prefix. They show as steps above the answer, with the result inside.

**Conversions.** “Convert 30 degrees” with no scale: Fioca gives the Celsius, Fahrenheit and kelvin readings instead of guessing.

### Figures to check

Under an answer about a document (attached, or searched among the project documents) a line “Not found in the document:” lists the numbers and dates that are neither there nor in what you wrote. It compares writing, not facts: a total the model worked out is listed too, except the sum or the difference of two numbers the document holds. With a photo in the chat the line does not appear.

## The answers

Under every answer there is **Copy**, (on the last one) **Rebuild** and **Rewrite**, [**Remind me**](calendar.md#reminders) (on the phone inside **More**) and a **More** menu.

In **More** the frequent things are in sight (**Read aloud**, Read aloud; the bookmark; **Check again**, Check again) and the rest is in three groups: **Share and export** (the answer as .md, .pdf, .docx or as a .png picture, on light paper, to send in a chat; the whole chat as .md, .html, .pdf or .docx; the Word file has plain headings, lists and code; PDF, Word and the picture only from the computer’s window; the picture holds the text, not the drawn cards), **Rate the answer** and **This chat** (what was decided, continue from here, **Branch**, Branch).

In the menu of a chat in the list, **Add a chat here** puts another one at the end of it and sends it to the Bin. Above a table, **CSV** saves it as a file. The buttons are all alike; on an old answer, on the computer, they appear when the pointer is over it (on a phone they are always shown). The last answer also has:

- **Rebuild**, which writes another one and keeps the two before it: the arrows move between them, with the name of the model that wrote each. The arrow next to Rifai redoes it with another model (the chat then keeps it). The model remembers the latest one.
- **Rewrite**: **Shorter**, **Longer**, **Simpler** and **Translate** (Italian, English, Spanish, French, German) redo the last answer without you having to ask. The chat shows no request of yours; the earlier answer stays among the versions, so you can go back. Under a translation, **Beside the original** shows the two versions side by side, paragraph by paragraph.
- **Compare**: puts an earlier version and the one in the chat side by side; **Keep this one** puts the earlier one in the chat and the one that was there takes its place, so you can go back. If the two texts have the same number of paragraphs (a translation, say), the paragraphs line up row by row; on a phone the two columns stack.
- **Check again**, in **More**: the model reads the answer again, fixes what it finds and ends with a «Check:» line.
- **What I decided so far**, in **More**: a side panel gathers the decisions, the things to do and the facts of the chat. The first time it writes them on its own; **Update** writes them again, **Copy** copies them.
- **Add a bookmark**, in **More**: typing «bookmarks» in ⌘K lists them all, from every chat, and any other word also searches their text. On the computer, if the open chat has some, a star with their number in the top bar lists them and takes you to the message.
- On the phone, sheets that rise from the bottom also close when pulled down by the handle at the top.
- After a **thumbs down** on the last answer you can say **what was wrong** (wrong, made up, too long, no tools): the reasons are counted in Settings › Data, **How the models are doing**.

### Good or to-improve answers

From the **More** menu under an answer, “Good answer” or “Answer to improve”; picking the same line again clears the mark. It stays on the computer, and comes back with a restored copy.

If an answer stops on an error, a card under it says what happened and **what you can do**, with the right buttons: try again, open the settings, pick another model or continue from where it stopped. If the same model fails twice in a row, there is also **Try again with** a smaller model among those installed (one already in memory first): it redoes the answer with it, and the chat keeps it. The choice also looks at the kind of request: it leaves out the models that lately failed often on that kind, and with a photo or with the web it prefers the ones that, according to Ollama, see pictures or use tools.

Under an answer there can be up to three follow-ups you can tap, which arrive a moment after the text.

Select a passage in an answer and three buttons appear: **Rebuild**, **Translate** (with Fioca in English, English into Italian and any other language into English) and **Ask about this**.

**Rebuild** rewrites only that passage inside the answer: it fades while the model writes, then the new passage stays underlined in amber and **Cancel** (puts the earlier answer back, which is kept among the versions anyway) and **OK** appear above the box. If the passage cannot be found in the answer (inside a table, or repeated word for word), it comes as a new message. At the top right, the share icon shares the whole chat and the magnifying glass searches inside it.

Images that the model quotes from the web appear as links: they are not downloaded by themselves.

### Reading mode

On a long answer, **More › Reading mode** opens it on the whole screen, with bigger text and, if it has headings, an index to jump between them. **Close** or Esc closes it.

### Questions with buttons

When a fact is missing and the possible answers are few (a unit, a language, which of several things), the model can ask with a **Question** card under the answer, with two to four choices: a tap, or keys 1 to 4 on the computer, sends it as your message and the answer starts again from there. You can also write your own answer. Afterwards the card says «You chose: …». In automations the model picks the most sensible one and says so; on Telegram it lists the choices in the text. The model does not always use it: sometimes it asks in the text.

**Sharing a chat from the Mac.** In the menu under an answer, **Send with AirDrop…** opens the Mac's share menu with the chat as a PDF.

## Write with Fioca

From the **+** of the message box, or from ⌘K (Ctrl+K), **Write with Fioca** opens a text beside the chat. You write in it, with **Bold**, **Italic**, **Title** (and small title), lists with dots and with numbers.

Ask in the chat («write me a letter to the building manager», «make the opening kinder», «go on») and Fioca proposes changes inside the text: what goes out is struck through in red, what comes in is green. Each has ✓ and ✗, and there are **Accept all** and **Reject all**. Nothing enters without a click, and undo works on decisions too. If you keep writing while it answers, your words win.

The text saves by itself and stays in the [Collection](#collection); it is named after its first line, until you rename it. **Word** and **PDF** save a file with real titles and lists, only from the window of the computer (Mac and Windows); changes not decided yet stay out of the file.

The limits:

- no tables, images or page layout;
- while a text is open, Fioca reads it with every message you send from that window;
- with an online model the text goes to that service, and the line under the text says so;
- past about 30,000 characters you can write, but Fioca cannot revise it;
- on a phone, or a window narrower than 900 px, you read and accept or reject changes, but do not write;
- it is not there in temporary chats;
- if the same text changes on two screens at once, the second goes on in a copy, so nothing is lost.

## More chats together

### Apri a lato

(Open to the side), in the menu (⋯) of a chat in the list, by dragging it to the right edge of the chat, or with ⌘-click (Ctrl-click on Windows): it puts that chat in a panel on the right of the open one, with its messages and its own box. It is a real chat: what you write stays. The **+** attaches photos and documents there too.

The panel stays while you open other chats in the middle; **⤢** brings it to the middle, **×** closes the panel and the chat stays in the list. The computer answers one chat at a time, so one waits for the other; under the box it says where the questions go and, when the two chats use different models, which one answers. Cards to press (an event, a PDF) are used by opening the chat in the middle. It needs a window at least 900 px wide: it is not on the phone.

### Chiedi a margine

(Ask on the side), in **More › This chat**: a quick question about that answer, which the model has in front of it. On a wide window it sits in a panel on the right, on a narrow one and on the phone in a sheet from the bottom; the chat stays open and unchanged. The side answer shows the searches, the sources and the cards that ask for permission (Calendar, documents, external programs). **Close** (or a touch outside the sheet) throws it all away; **Keep** turns it into a real chat, titled by the question, and opens it: at the top there is **Open the original chat**.

- **Branch**, in **More** under every answer: copies the chat up to that answer into a new chat, and the original stays as it is.
- **Continue from here with a summary**, in **More**: the model summarises the chat up to that answer and a new chat opens that starts from the summary, for a chat that has grown long. At the top there is a card with the name of the earlier chat, **Open the original chat** and the summary. The original does not change. With an online model it is not possible if the chat holds readings from the Calendar, a repository or external programs.

## Tables, charts and drawings

### Tables and sheets

A **table** sorts when you tap a column's name: once ascending, twice descending, three times back as it was; numbers, euros, percentages and dates sort by value. From six rows up the lens next to **CSV** opens **Filter**: the rows that contain every word you type stay, with how many they are. **Copy** and **CSV** take the rows as you see them.

**Sheet** opens the table full screen as a spreadsheet: double click (or type) on a cell to change it, Enter to keep it; the formulas are **SOMMA**/SUM, **MEDIA**/AVERAGE, **MIN**, **MAX**, **CONTA**/COUNT, **ARROTONDA**/ROUND, **SE**/IF (`=IF(C2>50,"dear","ok")`), **SOMMA.SE**/SUMIF and **CONTA.SE**/COUNTIF (`=SUMIF(B2:B9,"Home",C2:C9)`, also with `">50"` and `"*light*"`), **CERCA.VERT**/VLOOKUP (with `FALSE` at the end it wants the exact value), **OGGI**/TODAY, **GIORNI**/DAYS, **DATA.DIFF**/DATEDIF (with `"Y"`, `"M"` or `"D"`) and sums with cells (`=C2*1.22`, or `=B2-A2` for the days between two dates), and the **fx** bar shows the formula of the chosen cell.

Below there is an empty row for totals. Tap the letter of a column to sort the table (totals stay at the bottom), to add or remove a column; the number of a row to add or remove it: formulas follow by themselves. ⌘Z (Ctrl+Z on Windows) or the arrow on top takes a change back. **Download .xlsx** saves the sheet with its formulas, which Excel computes again.

Changes stay there, and the chat is not changed; to keep them press **Keep**, see **Collection**. The same from the **Download** menu of the expenses table, with **Open as sheet**. An **attached** Excel or CSV opens the same way: tap the file in the message, then **Open as sheet** (a menu lists them); the formulas of the file arrive as results, and of a long sheet the first 499 rows open.

Between the values of a formula both `;` and the comma work: `=SOMMA(A1;2)` and `=SUM(A1,2)`. Its **Copy** button at the top: pasted into Excel, Numbers or Google Sheets it fills the cells. A cell the sheet would calculate as a formula (for example one starting with `=`) arrives with an apostrophe in front, so it stays text.

**Dragging a file out.** In the window of the computer (Mac and Windows) many buttons that download a file can also be dragged into a folder (Finder or File Explorer) or an email: the letter as PDF or Word, tables as Excel or CSV, the items of the expenses **Download** menu, the presentation, the contact, the copy without personal data and the sheet. The tooltip says so; a click downloads as before. The letter’s PDF is prepared when the pointer reaches the button: if you drag at once you may need a second try. Photos and the PDFs of the cards that merge, split or fill in PDFs cannot be dragged. It is not there on the phone or in the browser of another device.

- **Charts.** Ask “make a bar chart of the expenses” and the model writes only the data (bars, lines or pie, at most 24 points) and Fioca draws it inside the answer, without a frame: amber bars with name and number, a line with its points, a ring with the total in the middle. Hovering or touching an item shows its value. The button at the top right copies the numbers. If the data cannot be read, the code stays.
- **Charts from an attached sheet.** Ask for a chart of an attached Excel or CSV file: the model only picks the columns, the grouping and the type (bars, lines or pie), and Fioca works out the values from the file. Under the chart it says which column they come from and from how many rows; tapping an item shows its rows. For a sheet among the project’s documents only the values stay: its rows are not saved in the chat. At most 3 charts (one per sheet) of 24 items; all the items of a chart together keep 300 rows, and Fioca says how many it does not show. A pie with zero or negative values becomes bars. Always check that it picked the right columns.
- **Diagrams.** A «mermaid» code block (flow, sequence, pie…) is drawn as a picture; the **code** button shows the text. If the diagram has an error, the code stays. All on the computer.
- **Formulas.** The formulas the model writes in LaTeX (`$x^2$`, `$$…$$`, `\(…\)`, `\[…\]`) are drawn properly, with fractions, roots and powers; a long formula scrolls sideways. A price with a dollar («5$», «$10») stays text. A formula written wrong shows in red as it is.
- **QR codes.** «Make a QR for the home Wi-Fi» or for a link: the model writes only the content and Fioca draws the code, with what it holds below; the Wi-Fi line is built by Fioca, so the special characters of the password are always right.

### Collection

**Keep**, on a table, on a chart (the icon next to the one that copies) or at the top of a sheet, puts it in the **Collection**, which opens from **More** in the left bar, on the phone too. The texts of [Write with Fioca](#write-with-fioca) arrive there by themselves. On top you choose what to see: everything, only texts, sheets, tables or charts. A kept sheet saves itself while you change it and opens again as it was, formulas included; a table or a chart opens as in the answer. The dots rename it or take it out. It stays even if the chat is deleted, goes into the copies, and is encrypted if you encrypt the chats. There is room for 200 things.
