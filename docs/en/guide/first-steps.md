# First steps

[Guide](../guide.md) › First steps. [In italiano](../../guida/primi-passi.md)

**On this page:** [The first time](#the-first-time) · [Language](#language) · [Settings and looks](#settings-and-looks) · [The model](#the-model) · [Updates](#updates) · [Who made it, and the license](#who-made-it-and-the-license)

## The first time

On a brand new installation you first see **Why Fioca** (the name, in short; **Why?** opens the rest), then two questions, one per screen: **How long are chats kept?** (already selected: forever) and **Who can get in?** (already selected: anyone on your Wi-Fi). The choice has a filled dot and also moves with the arrow keys. You can change both later in the settings.

Then **Let’s set up Fioca** opens: it checks Ollama, the model, web search and your phone, and has buttons to fix them ([how it works](../installation.md#the-setup-checklist)). If something is wrong, **Why doesn’t it work?** appears at the top, listing only that: the model, the port, the home network, the Calendar, Reminders or Python.

Once closed it does not come back by itself: you open it again from **Settings** › **Check that everything works**. Downloading and installing can only be done on the computer, not from the phone.

**First tries**, at the bottom of the left bar, are six things to try: a question, a news item from the web, a photo, a PDF, something to remember, Fioca on your phone. **Try** writes the request in the message box; the tick appears when the answer arrives.

## Language

Fioca speaks Italian and English. You choose in **Settings › General**, **Language**, and it is not only the screens:

- Fioca asks the model to answer in the language of your message. If an answer comes in another language, ask for yours in the message or in **How to answer** in the settings.
- With Fioca in Italian, web search asks for Italian results first and tries worldwide if it finds nothing; in English it searches worldwide.
- Reading aloud follows the language of Fioca, Italian or English. Dictation listens in the language of the message box, Italian or English.
- The ready-made digest asks for news from Italy and the world.

## Settings and looks

In **Settings** the switches save at once (if saving fails they go back and a line says so); text fields wait for **Save**.

At the top of Settings there is a search field: type a word and only the settings that contain it stay, from every tab; each tab groups its settings under short titles.

In Settings › General › **Look of this device** there are **Text size** (Small, Normal, Large), **Theme** (Dark, Light, Paper, High contrast, Like the system), **Movement** (Like the system, or Less, which turns animations off), **Typeface** (Normal, or Easy to read: plainer letters with more space between letters and words, useful with dyslexia) and **Sound when a reply is done** (off to start with).

They are kept per device: the phone can have bigger text than the Mac. Small is not offered on the phone, because Safari would zoom into the fields.

## The model

Out of the box, Fioca talks to Ollama at `http://127.0.0.1:11434` and uses `gemma4:26b-a4b-it-qat` with a context of 16384 tokens. That is meant for a computer with 24 GB of memory: with less, choose a [smaller model](../models.md).

The dot at the bottom left says whether Ollama is running and whether the model is loaded in memory: **Ollama running**, **Model not loaded**, **Ollama is not running**. If it is not loaded, the first answer can take a minute. **Free the memory** takes the model out of memory when you are done: it stays installed.

In Settings › Model, **How long it stays loaded** unloads it after 5 minutes of silence, after 30 (as it already did) or keeps it until you use **Free the memory**. With an Ollama Cloud model nothing is said about memory, because it is not loaded on the computer. At the top of Settings › Model, **Model memory** says which models are in memory and how much they take of the computer's memory, with the same button.

You can choose the other models installed in Ollama, including Ollama Cloud models after `ollama signin` (the key stays in Ollama). The model you pick under the message box applies to that chat and becomes the model for new chats, automations included. An automation can have a model of its own (**Model** field in its sheet): for example the digest on a bigger one. Switching model at every run costs a few seconds and the memory it needs.

The line under the message box always says where the chat goes: **Stays on this computer** (on the phone **Stays on your home computer**, Stays on your home computer) or **Va online:** (Goes online) and where, for example with an Ollama Cloud model. If the server is another computer at home (an address like `192.168.…` or a name ending in `.local`) it says **Resta nella rete di casa:** (Stays on your home network) and which one.

The **context** figure can be clicked: a small sheet says how much the instructions and tools take, how much the chat takes and how much room is left, and where Fioca starts offering to summarise. Web searches leave the computer anyway: on the phone the line says so when **Web** is on.

### Seeing, downloading and removing models

In Settings → Model there is the list of Ollama's models on this computer, with the space they take and what is left on the disk: **Use** picks one for new chats, **Delete** removes it after a confirmation (not the one in use, and only from the computer). A chat made with a deleted model has to be continued with another one.

Next to the size a word says whether it fits in the computer's memory (or the video card's, if Fioca can read it): **Fits** up to 60%, **Tight** up to 80%, **Too big** above. It is only a hint: nothing is blocked.

To **download a new model**, at the bottom of the model menu under the box there is **Download a model…** (only in the computer's window, with Ollama): it opens a list of models that suit Fioca, the one suggested for this computer first, with its weight, the same word on how it fits and a line on what it is good at, plus a **Search Hugging Face** field (GGUF results with a guessed weight: the text you type leaves the computer, and the window says so) and a field for the name of any other Ollama model, under which «about N GB» appears when the name says its size.

On a Mac with an Apple chip, a model Ollama also has for its MLX engine appears twice, with «MLX version, faster on this Mac»: the MLX one comes first only when it fits easily in memory, otherwise right after (on a 24 GB Mac `gemma4:26b-mlx`, 18 GB, turned out slower than the usual one).

**Download** shows the progress (with **Stop**, Stop); at the end the model is in the menu and **Use it in this chat** puts it in the open chat. The model of new chats does not change. **Try** (only from the computer) asks the model twelve fixed questions and says how often it picks the right tool and how many seconds it takes: it loads the model, and takes a couple of minutes.

The outcome stays, with its day, in **Settings › Data › How the models are doing**, and the model's row says when it was tried. As soon as you write something in the box, if the chat's model is not in memory, Fioca starts loading it: a small candle under the box says «Loading…», and the first answer comes sooner.

If the chat's model is not in memory yet and the computer has little free memory, a line above the box says so before you send: closing a few apps helps.

### LM Studio, Jan and other servers

In the settings you can switch **Model server** to a server in the OpenAI format (`/v1`). If LM Studio or Jan are already open on the computer, Fioca finds them by itself: choose **OpenAI format** and tap “Use…” (with Jan, turn its local server on first and leave it without a key). In both, set the context of the model to at least 16,000: [how to](../models.md#with-lm-studio-or-jan).

For LM Studio it is usually `http://127.0.0.1:1234/v1`, with no key. OpenAI and OpenRouter need a key: it stays on the computer, encrypted by the system, and the phone never sees it. If the address is not your computer, your chats leave it and the line under the message box says so. With an OpenAI-format server the dot only says whether it answers, and you see the reasoning only if the server sends it.

## Updates

When it opens, and from the menu **Fioca › Cerca aggiornamenti…** (Check for updates), the installed app checks whether there is a newer version on GitHub. If there is, it asks you, downloads it, checks the file and updates. Your chats are not touched. On Windows press **Alt** to show the menu.

After an update, **What’s new** says it in a few lines the first time you open Fioca, on the computer and on the phone. Open it again from **Settings → What’s new**.

If you run Fioca from the source code, update with `git pull` and `npm run installa` (Mac).

On the phone, after an update the page reloads by itself; while it is answering you see **Aggiorna Fioca** (Update Fioca) instead. If that does not appear, close Fioca from the list of open apps and open it again from the icon.

## Who made it, and the license

At the bottom of the settings: who created Fioca, the license (AGPL-3.0, with the [additional terms](../../../NOTICE)) and the source code.
