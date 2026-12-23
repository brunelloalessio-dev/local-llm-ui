// The English news, same entries as the Italian model.
import type { Testi } from '../it'
import { newsOlder } from './newsOlder'

export const news: Testi['news'] = {
  title: 'What’s new',
  editions: [
    {
      v: '3.11.0',
      lines: [
        {
          icon: 'scan',
          text: 'pagoPA notice: photograph it and the amount comes from the QR code, exact, with the notice code to copy. Fioca pays nothing. Only if the computer is a Mac.'
        },
        {
          icon: 'steps',
          text: 'The colours of the chats have a name, like “Work” or “Home”: a click on the dot, under the search, shows only those.'
        },
        {
          icon: 'share',
          text: 'An answer becomes a picture on light paper, to send in a chat: More, Share and export, .png.'
        }
      ]
    },
    {
      v: '3.10.0',
      lines: [
        {
          icon: 'keyboard',
          text: 'New shortcuts in the window: ⌘Shift+R redoes the last answer, ⌘Shift+C copies it, ⌘Shift+W turns Web on or off. On Windows, Ctrl instead of ⌘.'
        },
        {
          icon: 'steps',
          text: '⌘B hides the left bar and leaves all the room to the chat. A button at the top brings it back.'
        },
        {
          icon: 'search',
          text: 'In Coding, “Explain how this repo is made” says what the project does, which files to start from, and makes a drawing.'
        }
      ]
    },
    {
      v: '3.9.0',
      lines: [
        {
          icon: 'scan',
          text: 'In an open PDF you highlight and write notes, and save a copy. With Listen a document reads itself, and starts again from where you were.'
        },
        {
          icon: 'steps',
          text: 'Review: a book among the documents of a project, a chapter a day, with ten lines, the map and five cards.'
        },
        {
          icon: 'share',
          text: 'Fill in a Word template, from the +: a Word file with fields in brackets and an Excel, a letter for each row.'
        },
        {
          icon: 'bell',
          text: 'Tidy the Downloads, in More: Fioca proposes a name and a folder for each file, you choose, and you can always undo.'
        }
      ]
    },
    {
      v: '3.8.0',
      lines: [
        {
          icon: 'steps',
          text: 'Write with Fioca, from the +: a text beside the chat. Fioca proposes the changes, you accept the ones you want.'
        },
        {
          icon: 'scan',
          text: 'The text saves itself in the Collection, and becomes a Word or PDF file with real titles and lists.'
        },
        {
          icon: 'bell',
          text: '“Plan Luca’s birthday party on Saturday 9 January”: event, reminders, list and message on one card, with one click.'
        },
        {
          icon: 'steps',
          text: 'A shorter sidebar: keep the entries you use on top, the others are in More. ⌘K finds them too.'
        }
      ]
    },
    {
      v: '3.7.0',
      lines: [
        {
          icon: 'bell',
          text: 'In the sidebar, This morning: appointments, deadlines and what waits for you on one page, ready every morning if you like.'
        },
        {
          icon: 'steps',
          text: 'Today’s cards: the study cards of every chat in one deck, the right ones each day. On the phone too.'
        },
        {
          icon: 'scan',
          text: 'Photograph an exercise: one hint at a time, and the result only if you ask.'
        },
        {
          icon: 'services',
          text: 'Photograph the fridge to get recipes, or a foreign menu to have it translated line by line.'
        }
      ]
    },
    {
      v: '3.6.0',
      lines: [
        {
          icon: 'bell',
          text: 'Under every answer there is Remind me: it finds the date in the text and proposes the reminder.'
        },
        {
          icon: 'scan',
          text: 'Photograph a table, handwritten too: it becomes a sheet, with the cells to check in amber.'
        },
        {
          icon: 'services',
          text: 'In the sidebar, Spending and purchases: the year from the papers of your projects, and what you bought.'
        },
        {
          icon: 'steps',
          text: 'After a meeting, decisions and tasks to tick; on the bills, what a year will cost you.'
        }
      ]
    },
    {
      v: '3.5.0',
      lines: [
        {
          icon: 'scan',
          text: 'Photograph a paper: with the camera beside the + Fioca says what it is, by when and what to do.'
        },
        {
          icon: 'search',
          text: 'Under an attached contract, Check the contract: length, cancelling, penalties and costs, with their page.'
        },
        {
          icon: 'steps',
          text: 'In the dots of a project there is the Dossier: deadlines, spending and contacts on one page you can print.'
        },
        {
          icon: 'bell',
          text: 'Amounts and dates in photos are read twice: where they differ they are amber, and you tap the right one.'
        }
      ]
    },
    {
      v: '3.3.0',
      lines: [
        {
          icon: 'steps',
          text: 'Ask for a chart of an attached Excel or CSV: the numbers come from the sheet, and a tap shows the rows.'
        },
        {
          icon: 'search',
          text: 'Select a sentence in a PDF or a book and ask about it; ⌘K also searches project documents.'
        },
        {
          icon: 'share',
          text: 'Letters to a supplier or firm from bills and quotes; copies of a document with personal data covered.'
        },
        {
          icon: 'bell',
          text: 'With “Hear voice notes again” on, voice notes from the phone can be heard from the computer too.'
        }
      ]
    },
    {
      v: '3.2.0',
      lines: [
        {
          icon: 'bell',
          text: 'Hear voice notes again: switch it on in Settings › Data, then a click on a sentence plays it. Mac only.'
        },
        {
          icon: 'steps',
          text: 'Recipes, quotes, charts and other cards come out more often: if one cannot be read, Fioca asks again.'
        }
      ]
    },
    {
      v: '3.1.0',
      lines: [
        {
          icon: 'search',
          text: '“Translate a document” from the + button: a whole Word file or PDF, with titles and tables in place, and the numbers checked.'
        }
      ]
    },
    {
      v: '3.0.0',
      lines: [
        {
          icon: 'share',
          text: 'Another computer at home opens this Fioca in a window of its own: a code pairs it, and the chats stay here.'
        },
        { icon: 'search', text: '⌘F searches the open PDF, book or text; and PDFs with a password can be opened.' },
        {
          icon: 'bell',
          text: '“Compare the bills” says whether the price or the use went up; “I bought the washing machine” keeps receipt and warranty.'
        },
        {
          icon: 'quick',
          text: 'Under a voice note, “Reply” writes the message to paste; in meetings a click on a sentence plays it again.'
        }
      ]
    },
    {
      v: '2.34.0',
      lines: [
        {
          icon: 'share',
          text: '“Write the cancellation for my gym” gives a letter to correct, sign and save as PDF or Word.'
        },
        {
          icon: 'quick',
          text: 'WhatsApp voice notes become text, in order, from the phone too; and ePub books are read by chapters.'
        },
        {
          icon: 'search',
          text: 'From a bank statement it finds your subscriptions and what they cost; two or three quotes go side by side.'
        },
        {
          icon: 'bell',
          text: '“This week” shows the deadlines in your documents; and “plan a weekly menu” does the shopping list too.'
        }
      ]
    },
    {
      v: '2.33.0',
      lines: [
        { icon: 'share', text: 'Sign a PDF by drawing your signature on the page, and turn photos into a PDF.' },
        {
          icon: 'steps',
          text: 'Collection: “Keep” holds on to sheets, tables and charts. The sheet has IF, VLOOKUP, dates and ⌘Z.'
        },
        {
          icon: 'scan',
          text: 'Mark a point on a photo, or cover something private; and “Done, what now?” guides you step by step.'
        },
        {
          icon: 'quick',
          text: 'Cards for a mail, a contact and a recipe with its amounts; and in the ⋯ menu a translator for two.'
        }
      ]
    },
    {
      v: '2.32.0',
      lines: [
        {
          icon: 'share',
          text: 'PDF card: ask to join, split or turn pages or fill in a form, and you save the result.'
        },
        { icon: 'quick', text: 'Two chats side by side, and a picture of a window to ask “where do I click to…”.' },
        {
          icon: 'steps',
          text: 'Days and times are picked from a calendar; projects, chats and lists are sorted by dragging.'
        },
        { icon: 'scan', text: 'From the phone you photograph a sheet and its text joins the project documents.' }
      ]
    },
    {
      v: '2.31.0',
      lines: [
        { icon: 'search', text: 'Formulas, sortable tables and live charts in answers; a table opens as a sheet.' },
        { icon: 'quick', text: '“Ask on the side”: a separate question beside the chat, which you can keep.' },
        {
          icon: 'steps',
          text: 'Spoken dates, statistics, equations, phone numbers and QR codes: Fioca does them exactly.'
        },
        { icon: 'bell', text: 'Project documents are found by meaning too, not only by words.' }
      ]
    },
    {
      v: '2.26.0',
      lines: [
        {
          icon: 'search',
          text: 'Expenses from documents: “collect the expenses for my tax return” gives a table with correct totals.'
        },
        { icon: 'steps', text: 'Counting the days to a date (Christmas, a deadline) no longer gets stuck.' }
      ]
    },
    {
      v: '2.25.0',
      lines: [
        { icon: 'quick', text: 'Web, Reason and Plan show an amber dot when on: clear at a glance.' },
        { icon: 'steps', text: 'On the phone the menu has written rows, and Settings a “Section” menu.' },
        { icon: 'bell', text: 'Closing Settings with unsaved fields now asks what to do with them.' }
      ]
    },
    {
      v: '2.24.0',
      lines: [
        {
          icon: 'search',
          text: 'Charts in the chat: ask for “a chart of the expenses” and Fioca draws bars, a line or a pie.'
        },
        { icon: 'steps', text: 'Each automation can have its own model, for example the digest on a bigger one.' },
        {
          icon: 'quick',
          text: 'The line under the message box is shorter: where the chat stays, and a ring for the context.'
        }
      ]
    },
    {
      v: '2.23.0',
      lines: [
        { icon: 'quick', text: 'Talk to Fioca: you speak, it answers aloud and goes back to listening, hands free.' },
        { icon: 'steps', text: 'A full-screen candle follows your voice and Fioca’s.' },
        {
          icon: 'bell',
          text: '“In the background” leaves a small ball above other windows, to move wherever you like.'
        }
      ]
    },
    {
      v: '2.22.0',
      lines: [
        {
          icon: 'search',
          text: 'Compare two Word files, PDFs or texts: Fioca writes the before/after table, not the model.'
        },
        { icon: 'quick', text: '“Convert 30 degrees” gives the Celsius, Fahrenheit and kelvin readings.' },
        { icon: 'steps', text: 'Fewer false alarms on numbers: sums and gaps of the document are not flagged.' },
        { icon: 'bell', text: 'With an online model, IBANs, tax codes, e-mails and phone numbers stay hidden.' }
      ]
    },
    {
      v: '2.21.0',
      lines: [
        { icon: 'steps', text: '“Rifai” on a selected passage rewrites it inside the answer, with “Annulla”.' },
        {
          icon: 'quick',
          text: 'Questions with buttons when something is missing; checklists from the phone too.'
        },
        { icon: 'search', text: 'Compare two Excel files, attach .eml e-mails, cite pages of documents.' },
        { icon: 'bell', text: 'On the Mac the flame breathes while Fioca writes; a card before meetings.' }
      ]
    },
    {
      v: '2.20.0',
      lines: [
        {
          icon: 'search',
          text: 'Bring your ChatGPT and Claude chats here, and a whole folder into project documents.'
        },
        {
          icon: 'quick',
          text: 'You can write while the model answers: the message waits “In queue” and goes by itself.'
        },
        { icon: 'bell', text: 'The time on messages, the speed of the answer, and “/” commands.' },
        { icon: 'steps', text: 'From 26 December, “Your year with Fioca”: the year in numbers, no text.' }
      ]
    },
    {
      v: '2.18.0',
      lines: [
        {
          icon: 'quick',
          text: 'On the phone the side bar follows your finger; search, share and Coding are in the ⋯ menu.'
        },
        { icon: 'search', text: 'Italian e-invoices are read, and Fioca does the sums on Excel and CSV files.' },
        {
          icon: 'bell',
          text: '“Today” sits under a new chat, and the month’s deadlines go to Calendar in one click (Mac).'
        },
        { icon: 'steps', text: 'In Coding you can review every changed file, each with “Undo”.' }
      ]
    },
    {
      v: '2.17.0',
      lines: [
        { icon: 'bell', text: '“This week”: beside the automations, the events and reminders of the seven days.' },
        { icon: 'search', text: 'Search a project’s documents without the model; on the Mac scans are read too.' },
        {
          icon: 'steps',
          text: 'In Coding, “Back to here” puts files back and the model gets a map of the repository.'
        },
        { icon: 'quick', text: 'Meetings are listed and can be heard again, and study cards reopen.' }
      ]
    },
    {
      v: '2.16.0',
      lines: [
        {
          icon: 'search',
          text: 'Word and Excel files bring their notes, comments and charts, and old .doc and .xls open.'
        },
        { icon: 'quick', text: 'If Fioca closes while writing, the answer stays and “Continue” carries it on.' },
        { icon: 'steps', text: 'In “How the models are doing”, the errors by kind: photos, documents, web, Coding.' },
        { icon: 'bell', text: 'In Coding the model sees the errors of JavaScript files too.' }
      ]
    },
    {
      v: '2.15.0',
      lines: [
        {
          icon: 'search',
          text: 'Policies and contracts stay in the project: “Documents…”, and the model searches them.'
        },
        { icon: 'bell', text: 'With documents in a project, the ready-made “Month-end closing” automation.' },
        { icon: 'steps', text: 'Under a translated answer, “Beside the original” puts the two versions side by side.' }
      ]
    },
    {
      v: '2.14.0',
      lines: [
        {
          icon: 'steps',
          text: 'From a chat’s menu, “Erase everything…”: it also goes from the copies on this computer.'
        },
        { icon: 'search', text: 'Type “/examples” in the message: well-made requests to use with a small model.' },
        { icon: 'quick', text: 'In “Compare” you see the words that changed, not only the lines.' },
        { icon: 'bell', text: 'In Coding, after a change the model sees the type errors of the file.' }
      ]
    },
    {
      v: '2.13.0',
      lines: [
        { icon: 'search', text: 'From the model menu, “Download a model…”: the suggested list and the progress.' },
        { icon: 'bell', text: '“Add dentist and gym”: more events on the same card, each with its own tick.' },
        { icon: 'quick', text: 'Online meetings are recorded with the computer sound, not only the microphone.' },
        { icon: 'steps', text: '“Run” works for JavaScript too, closed inside Fioca with no network or files.' }
      ]
    },
    ...newsOlder
  ],
  ok: 'OK',
  older: 'Older versions are on GitHub',
  story: {
    kicker: 'The dim light grows',
    intro: 'Two big changes, then everything as always.',
    lockTitle: 'Your chats, under lock and key',
    lockText: 'The key stays in the Keychain. Twelve words, saved in Passwords, bring it to another computer.',
    codeTitle: 'Coding, with your yes',
    codeText:
      'The model reads your repository, writes and runs commands only after a card. Branches and worktrees one click away.',
    changes: '3 changes',
    newChat: '+ New chat',
    apply: 'Apply',
    remember: '…and remember',
    no: 'No',
    back: 'Back',
    next: 'Next',
    start: 'Start',
    place: (n: number, of: number) => `Card ${n} of ${of}`
  },
  rowName: 'What’s new',
  rowNote: 'What changed with the latest update.'
}
