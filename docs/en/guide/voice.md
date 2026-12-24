# Voice, voice notes and meetings

[Guide](../guide.md) › Voice, voice notes and meetings. [In italiano](../../guida/voce.md)

**On this page:** [Dictating](#dictating) · [Having answers read aloud](#having-answers-read-aloud) · [Listening to a document](#listening-to-a-document) · [Talk to Fioca](#talk-to-fioca) · [Voice notes and recordings](#voice-notes-and-recordings) · [Meetings](#meetings) · [Diary](#diary) · [Translator for two](#translator-for-two)

## Dictating

- The microphone, next to **Think**, takes dictation in the language of the message box (Italian or English). **On a Mac with macOS 26 or newer**, in Fioca's own window it uses Apple's speech recognition, entirely on the computer; macOS asks for the microphone the first time, and the speech model for the language must be installed (System Settings › Keyboard › Dictation: Fioca does not download it).

  Where that is missing, the browser's recognition is tried, and your voice may leave the computer. In the window on Windows, or without Apple's, use your system's dictation: Windows key + H, or System Settings › Keyboard › Dictation on a Mac. **From the phone** the button says «not enabled yet»: it needs an https address; for now use the keyboard's microphone.
- After dictating, **Tidy up** appears under the box: the everyday model removes hesitations and adds punctuation, and you see the text before and after. The box changes only with “Use the tidied text”.

## Having answers read aloud

- **Read aloud** (which turns into **Stop**), on the last answer only. With the system's voice; on the computer, if you downloaded **Natural voice for «Read aloud»** in Settings › General (Piper, about 300 MB, once), with a more natural voice, still without the internet. **Remove** deletes it.

## Listening to a document

At the top of an open document (PDF, Word, book or text, also a project document in the computer's window) there is **Listen**. A bar appears below with **Previous sentence**, **Pause**, **Next sentence**, the speed (0.8× to 2×), the page and how long is left. The sentence being read is lit and the page turns by itself. With words selected there is **Listen from here**. Close and open it again and **Resume listening** starts from the same sentence, on that device.

It works on Mac, Windows and the phone. On the computer, if you downloaded Piper (see above, in Settings › General), the voice is the natural one; otherwise, and on the phone, it is the device's voice.

Limits: not for spreadsheets; meetings and voice notes keep their own recording. Of a very long document you hear only the part Fioca read.

## Talk to Fioca

The button with the waves next to the microphone, **Voice and meetings** (on the computer only), has **Talk to Fioca** (where dictation works): it opens a screen with a candle that follows your voice. You speak, and when you stay quiet for a couple of seconds Fioca sends what you said, waits for the answer, reads it aloud and goes back to listening, without touching anything. **Stop** or Esc closes it all.

**In the background** puts Fioca aside and leaves a small ball with the same candle above your other windows: drag it where you like, the window button brings Fioca back, the square stops it. The ball does not work on a phone. The candle follows the microphone while you speak; while Fioca answers it follows the rhythm of the words, not the real sound. With less movement chosen the candle stays still and breathes slowly. For a more natural voice there is Piper (see **Read aloud**, Read aloud).

## Voice notes and recordings

**On Windows**, in the computer's window, open **Settings › General › Voice notes and meetings to text** and press **Download**: whisper.cpp and its model arrive (200 MB, once). Then voice notes (WhatsApp's `.opus` too), voice memos and recorded meetings become text on that computer, without the internet, also for [Send to Fioca](phone.md#send-to-fioca-from-the-share-sheet) and the Telegram bot. **Remove** deletes them. It is slower than on a Mac: a long meeting takes a while. It is not yet tried by hand on a Windows PC, only on GitHub's computers. If you had already put `whisper-cli.exe` and a `ggml-….bin` model in the `whisper` folder of Fioca's data by hand, you keep them.

### WhatsApp voice notes

(`.opus`, `.ogg`): drop them on the chat or attach them, one or more together, from the phone too (from the phone up to 16 MB each, which for WhatsApp means hours). The computer that acts as the server writes down the words, with no internet, and the sound is not kept unless you ask (see below).

Several notes become one attachment, in order of date, each with its day, time and name; when the name only tells the day (Android), there is no time. Tap the attachment to read and copy the text, or press **Sum up**. On the Mac it needs the speech recognition of macOS 26, on Windows the download above.

**Hearing a sentence again.** With **Settings › Data › Hear voice notes again** on (it is off to start with), the sound of the voice notes you attach from the computer's window, or send from the phone (not with [Send to Fioca](phone.md#send-to-fioca-from-the-share-sheet) or to the Telegram bot), is kept on the computer for 30 days, encrypted with the chats and left out of copies: open the text of the attachment and click a sentence. Deleting the chat for good takes it along. It is another person's voice: turn it on if you really need it. It applies to voice notes attached from then on, and on the Mac: on Windows the text has no times. You can hear them only from the computer's window, not from the phone. The sound of a note from the phone is not kept if the computer restarts between reading and sending, if the phone's browser cannot open the file, or if the note is too long (more than about eight minutes). In a temporary chat the copy of the sound goes with the clean-up of the day after.

### Answering a voice note

Under the attached voice note press **Reply** (or write “reply that Thursday is fine”). Fioca writes a short message in the first person, to copy; **Shorter** and **More formal** write it again. On the phone **Share** or **Open WhatsApp** take it to the app, where you pick who gets it. Fioca sends nothing.

### Voice memos

A **voice memo** (`.m4a`, `.mp3`, `.wav`…) is attached like a document: on the Mac, with macOS 26 and the Italian speech recognition installed (System Settings › Keyboard › Dictation), Fioca writes down its words on the computer, with no internet, and offers “Summarize this recording…” in the message. On Windows it needs the download above. An automation watching a folder also transcribes new memos.

## Meetings

### Recording a meeting

The waves button, beside the microphone (window only), records for up to 90 minutes; macOS asks for permission the first time. The button opens a menu: **Microphone only**, or **Microphone and computer sound** for an online meeting, where the other voices come out of the speakers (Mac with macOS 13 or newer, and Windows).

On the Mac the computer sound needs the permission to record the screen and audio: Fioca keeps only the sound and does not look at the screen. If the computer sound does not come through, the recording goes on with the microphone and Fioca says so. The menu remembers the last choice. **Stop and transcribe** attaches the recording, transcribed on the computer like a voice memo, with the summary request already written. The sound never leaves the computer.

In the button’s menu, **Meetings** lists the ones already made, even after changing chat: date, text and replay. The file is the one on the message, not a copy.

- **Hearing a point of the meeting again:** in the chat open the transcript and click a sentence: the recording starts from there, and another click stops it. It works in the Mac's window, for meetings recorded from 3.0 on. On Windows the transcript has no times: the whole recording plays from **Meetings**. Voice notes have it only with the switch above.

### Decisions and tasks

After a recording, or by attaching the minutes (**Decisions and tasks** button), a card under the summary shows the decisions and the tasks, with who does them and by when. Tick the ones you want and press **Put in the list** or **Remind me** (only those with a day, with **Propose events and reminders** turned on; from the phone it needs the access code). With a server on Windows the card says that a calendar file was opened, and the phone says so before the click. A task whose words are not in the text is discarded. Check anyway: something may be missing.

## Diary

In **More** in the sidebar, **Diary** is a sheet for two minutes in the evening. **Tell it, two minutes**: you speak, then **I am done**, and your voice becomes text; the sound is not kept. Or **Write**. **Keep** keeps the page, **Throw away** does not. Below are the earlier pages: you can search, correct and delete them.

- **The month:** above the pages, a small candle marks the days you wrote; a click opens that page.
- **Tidy it up:** after telling it aloud, the model on this computer removes hesitations and repeats and adds punctuation. You see before and after, and you choose.
- **Ask the diary:** opens a chat in the “Diary” project (“when did I see Marta?”). That chat, like the others, is also seen from the phone.

The pages are in the “Diary” project: open a chat there to ask about what you told. Only a model that stays on the computer reads them. They are not in the weekly copy; **Settings › Data › Export my data** takes them out.

The ready-made automation [**The evening diary**](calendar.md#the-ready-made-ones) sends a notice only if you have not written anything that day.

Limits: only in the computer's window, not on the phone. Voice works only on the Mac; on Windows you write.

- **A month ago, a year ago:** if there is a page from the same day a month or a year before, you see it above the others.

## Translator for two

From the **⋯** menu at the top (or from ⌘K) **Translator for two** opens the screen split in two halves, one for each person. Choose the language of each; whoever speaks writes in their half, and the other reads the translation, large, in their own. On the phone, lying on the table, the far half is upside down for whoever sits in front; on the computer it starts upright, and the arrow in the middle turns it.

The languages are Italian, English, French, Spanish, German, Portuguese, Romanian, Albanian, Ukrainian, Arabic and Chinese: how good it is depends on the model. It works only with a model that stays on the computer, and nothing is left when it closes.
