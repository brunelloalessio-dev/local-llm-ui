# From the phone and other computers

[Guide](../guide.md) › From the phone and other computers. [In italiano](../../guida/telefono.md)

**On this page:** [Connecting the phone](#connecting-the-phone) · [Who can get in](#who-can-get-in) · [iPhone Shortcuts](#iphone-shortcuts) · [From another computer](#from-another-computer) · [From outside your home](#from-outside-your-home)

## Connecting the phone

Fioca must be open on the computer, and the device on the same Wi-Fi. The first time, the system may ask you to let connections in: accept (on Windows, for private networks).

**iPhone.** The icon must be created from `lume.local`, not from the public page.

1. In **Safari** open `http://lume.local:8787` and wait until you see the chat.
2. **Share** › **Add to Home Screen**, then confirm.
3. Open Fioca from the icon.

Opened from the icon, only the clock and the battery remain around the app. If you still see Safari's buttons, the icon has a white or double border, or the title at the top is faded, remove it and repeat the steps.

### Android

In **Chrome** open [lume-lemon-eight.vercel.app](https://lume-lemon-eight.vercel.app), press **Install the app**, or use the menu's «Add to Home screen», and allow access to the local network.

### With the QR code, without typing the address

On the computer press **Show the QR code** and point your phone's camera at it. The button is under **First tries** › **Put Fioca on your phone**, on the **Phone** line of **Let’s set up Fioca**, and in **Settings** › **Phone**. With the access code on, the QR code contains the code: whoever scans it gets in.

### On the phone

Open the chat list from the menu at the top left, or by swiping to the right. **Share** opens the system's share sheet, or copies the text. With the iPhone on silent you will not hear **Read aloud** or **Listen**. If the computer is asleep or Fioca is closed, you see a candle that has gone out with **Fioca cannot be reached**; it reconnects by itself, and a message that did not leave waits and goes as soon as it can.

The candle also appears when you open the icon with the computer off, if the phone has connected in the last 30 days. The chat follows your finger and moves away to show the menu: a quick flick is enough, and a tap on the chat brings it back. In the message box one button opens mode, model, Web, reasoning and plan; **Read aloud** and **Rewrite** are under **More**.

From the phone you can change almost all the settings. Only on the computer: Python, model address, type of server, key, how many days chats are kept, opening at startup, and **Restore a copy**.

### Photographing a paper

The camera button, beside the **+**, opens the camera: Fioca says [what the paper is](documents.md#photograph-a-paper). It needs a model that stays on the computer, and **Remind me** needs the access code.

## Who can get in

Out of the box, anyone on your Wi-Fi can open Fioca, and so read your chats. In the settings:

- **This computer only**: other devices can no longer find it.
- **Code for other devices**: they need the link copied from the computer, or its QR code.

After changing these two, press **Save** and open the settings again: there you find the right link and QR code.

## iPhone Shortcuts

### Ask Fioca, from an iPhone

A shortcut sends the text you selected and shows the answer. Fioca is open on the computer, the iPhone is on the same Wi-Fi, and **This computer only** is off. The chat stays in the list, and does not take the place of the one you were reading. The text can be up to 20,000 characters.

1. In **Shortcuts** create a shortcut and name it **Ask Fioca**.
2. Add **Get Contents of URL**.
3. Address `http://lume.local:8787/api/chiedi`, method **POST**.
4. Body **JSON**: a field `text` set to **Shortcut Input**.
5. Header `Content-Type` with value `application/json`.
6. Add **Get Dictionary Value**, key `answer`, then **Show Result**.
7. In the shortcut’s details turn on **Show in Share Sheet** and accept text. From a page: select, **Share**, **Ask Fioca**.

If `answer` is empty, the key `errore` says why. If the shortcut stops waiting, open Fioca: the chat is there anyway.

With the **code** on: in Settings › Phone, copy the link. In the shortcut add a header `Authorization` with value `Bearer ` followed by the part of the link after `accesso=`.

### Send to Fioca, from the share sheet

A shortcut sends one file to the computer and shows the answer. Fioca is open on the computer, the iPhone is on the same Wi-Fi, and **This computer only** is off. It is not yet tested on a real iPhone.

- **A WhatsApp voice note** comes back as text. The model is not used, and the words stay in a chat titled “Voice note”, with day and time.
- **A photo** is asked about, “Look at this photo: what is it?”: a letter, a bill or a receipt get their card, waiting for you in Fioca.
- **A PDF, Word, Excel, epub or text** is summed up.

If it takes more than 50 seconds the phone says so, and you find the answer in Fioca.

1. In **Shortcuts** create a shortcut and name it **Send to Fioca**. In its details turn on **Show in Share Sheet** and accept images, files, PDFs, audio (media) and text.
2. Add **Get Contents of URL**, address `http://lume.local:8787/api/send`, method **POST**.
3. Request body: **File**, and as the file **Shortcut Input**.
4. Add **Get Dictionary Value**, key `answer`, then **Show Result**.
5. In WhatsApp hold the voice note, **Forward** › **Share**, then **Send to Fioca**.

If `answer` is empty, the key `errore` says why. With the **code** on, add the same `Authorization` header as in **Ask Fioca**.

The limits:

- One file at a time, up to 20 MB (voice notes up to 16 MB). No videos.
- Photos and documents only with a model that stays on the computer.
- Voice notes are read by the computer. On Windows, WhatsApp ones too, after pressing **Download** in [Voice notes and meetings to text](voice.md#voice-notes-and-recordings).
- On Windows the photos of an iPhone (HEIC) must be converted first: in the shortcut, before sending, add **Convert Image** to JPEG.

### Four ready-made shortcuts

They all have the same shape as **Ask Fioca** (steps 2–6): only the text you send changes. Instead of **Shortcut Input**, put the text below by hand in the `text` field; for the first one add **Dictate Text** first and use its result.

| Shortcut name | Text of the `text` field | Where to use it |
| --- | --- | --- |
| **Ask Fioca by voice** | the result of **Dictate Text** | Siri (“Hey Siri, ask Fioca by voice”), Action button, Apple Watch |
| **What do I have today?** | `What do I have in my calendar today?` | Siri, Home Screen, Watch |
| **Summarise my notes** | `Summarise in five lines the notes I give you.` + **Clipboard** | Share Sheet, Mac |
| **Quick digest** | `Give me a digest of today’s news on my topics.` | Siri, Home Screen |

### A page for the Home Screen

If you only want to ask, summarise or translate a text, open `http://lume.local:8787/rapido` in Safari and choose **Share** › **Add to Home Screen**. The icon opens on a box with three buttons: **Ask** sends the text as it is, **Summarize** summarises it, **Translate** turns it into Italian (into English, if it is already Italian). The answer appears on the page and **Open the chat** takes it into Fioca. Fioca must be open on the computer and **This computer only** off. It is not yet tested on a real iPhone.

## From another computer

### Computer

In Chrome open [lume-lemon-eight.vercel.app](https://lume-lemon-eight.vercel.app) and allow access to the local network: it finds the computer by itself. Safari does not ask for that permission: go to [http://lume.local:8787](http://lume.local:8787).

**A computer that uses another one.** If one Fioca stays on at home (the “server”), another computer can use it in a window of its own, with the chats staying there.

1. On the server: **Settings › Phone › Paired computers › Add a computer**. An address, a 6-figure code (good for 2 minutes, once) and a mark appear.
2. On the other: **Settings › Phone › Use the Fioca of another computer**. Write the address and the code, then **Pair**. The mark must be the same on both screens: if it is not, press **Forget**.
3. **Open** shows the server's chats.

The connection is encrypted. To begin with nothing of the server can be changed from there: under **What they can change from there** you can switch on **Model and server** (addresses and API key, which can be written and never read) and **Services** (Telegram, waiting for the charger, opening at login). Running programs, changing files, how long chats are kept, copies and encryption always stay at the server. **Remove** shuts that computer out at once.

### More than one computer with Fioca at home

With Fioca on two computers, the second announces itself as `lume-name.local`. In **Settings › Phone**, “Other computers with Fioca”, note a name and an address (only `.local` names or home addresses, up to 5): the phone shows an “Open …” link for each. Each computer keeps its own chats, settings and access code.

## From outside your home

Fioca does not connect from outside, on purpose: do not open port 8787 on your router, Fioca is not made to be on the internet. Away from home you can write to it from [Telegram](calendar.md#telegram).

If you already use [Tailscale](https://tailscale.com) (a private network between your own devices), you can open `http://COMPUTER-NAME:8787` on the phone, with the same account and the computer on. Fioca neither installs nor manages it.
