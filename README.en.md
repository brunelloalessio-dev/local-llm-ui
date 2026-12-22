# Fioca

**Your AI assistant that runs on your own computer, and you can use it from your phone too.** No subscriptions and no accounts.

[![Latest version](https://img.shields.io/github/v/release/brunelloalessio-dev/local-llm-ui?label=version&color=e7a33a)](https://github.com/brunelloalessio-dev/local-llm-ui/releases/latest)
[![Mac and Windows](https://img.shields.io/badge/Mac%20and%20Windows-555)](#what-computer-you-need)
[![license AGPL-3.0](https://img.shields.io/badge/license-AGPL--3.0-555)](LICENSE)

[Italiano](README.md)

> [!NOTE]
> **Fioca speaks Italian, and is learning English.** The screens, notifications, menus, dialogs and the messages of the computer are already in English, and the model is asked to answer in the language of your message. Web search and reading aloud follow that language too. These English pages give every button its Italian name, with the English meaning next to it.

<p align="center">
  <img src="docs/immagini/fioca-computer.png" alt="Fioca on a computer: the list of chats on the left, the candle of a new chat in the middle" width="72%">
  <img src="docs/immagini/fioca-telefono.png" alt="Fioca on a phone, in the light theme, with a chat open" width="21%">
</p>

The model lives on your computer, run by [Ollama](https://ollama.com) (free). Fioca is the window you talk to it through: on the computer, and on your phone when you are on the same Wi-Fi.

## Why "Fioca"?

> *A dim light beats the dark.*

*Fioca* (pronounced *FYOH-kah*) is Italian for **faint**: the light of a distant candle, or a voice you can barely hear. It is an honest name. A model running on your own computer is weaker than the biggest online ones, and Fioca does not pretend otherwise. But it is always there: free, unlimited, and still on when the network drops.

If local models ever grow strong enough, it might one day be called *Ardente*, "burning". For now, it stays lit.

## On your phone

First install it on the computer ([getting started](#getting-started)). Then, with Fioca open on the computer and the phone on the same Wi-Fi:

- **iPhone:** in Safari open `http://lume.local:8787`, then **Share › Add to Home Screen**.
- **Android:** in Chrome open [lume-lemon-eight.vercel.app](https://lume-lemon-eight.vercel.app), press **Installa l'app** (Install the app) and allow access to the local network.

The same steps are inside the app, under **Prime prove** (First tries) › **Metti Fioca sul telefono** (Put Fioca on your phone), where **Mostra il QR** (Show the QR code) saves you typing the address. If it does not connect: [the step-by-step guide](docs/en/guide.md#from-other-devices).

> [!IMPORTANT]
> Out of the box, **anyone on your Wi-Fi can open Fioca and read your chats**. On a network that is not only yours, open **Impostazioni** (Settings) and switch on **Solo questo computer** (This computer only) or **Codice per gli altri dispositivi** (Code for other devices).

## What it can do

- **Answers and thinks it through with you:** explains, rewrites, translates, does sums with a calculator, searches the web and shows its sources, and for requests with several steps writes a **plan** it ticks as it works.
- **Reads what you give it:** photos, PDFs (even scanned), Word and Excel, and the files of a folder on the computer.
- **Gets things ready for you:** signs, joins and fills in PDFs, opens tables as sheets with formulas, draws charts, writes presentations, mail drafts, contacts and recipes with their amounts. They are cards to correct: you save the file.
- **Works on its own:** the news **digest** and the requests you choose, at the time you want, even reading the new files of a folder.
- **Remembers and keeps order:** chats grouped in **projects** with their own instructions, notes to keep, search, copies and export. The instructions and **procedures** you use often are one “/” away.
- **Connects to the rest:** Calendar and Reminders on the Mac (it proposes, nothing goes in without your click), **external tools** ([MCP](https://modelcontextprotocol.io)) with your permission, Shortcuts and the `fioca://ask` address to ask it something from other apps.
- **Codes with you:** the **Coding** mode works on a repo of yours, locally: it reads, writes and runs commands only after your yes. The chats can be **encrypted**, with a recovery phrase.
- **Everywhere:** from the phone on the same Wi-Fi, in Italian and English, and it reads answers aloud.

What is new, version by version, is in the [changelog](CHANGELOG.md) (in Italian); how to use each thing is in the [guide](docs/en/guide.md).

## What computer you need

| Computer | What it takes |
| --- | --- |
| **Mac** | Apple Silicon (M1 or later), macOS 14 or newer |
| **Windows** | Windows 10 (22H2) or 11, 64-bit |

Memory: **8 GB** is enough for a small model, **16 GB** or more works well. You also need disk space, 5 to 20 GB for the model.

## Getting started

1. **Download Fioca** from the [releases page](https://github.com/brunelloalessio-dev/local-llm-ui/releases/latest): the `.dmg` file for Mac, the `.exe` file for Windows.
2. **Install it.** The first time, your computer warns you that the app is not signed: [here is what to press](docs/en/installation.md).
3. **Open Fioca and follow «Prepariamo Fioca»** (Let's set up Fioca). First it asks two questions: who can get in, and how long chats are kept. Then comes a checklist that shows what is there and what is missing, with a button to fix it:
   - **Ollama**, the free program that runs the model: download it, open it, and the line ticks itself;
   - the **model** recommended for your computer: one button downloads it;
   - a **test answer**;
   - if you like, **web search** (it needs [Python](https://www.python.org/downloads/)) and your **phone**.
4. **Try the «Prime prove»** (First tries), bottom left: six things to try to see what Fioca can do.

If you prefer commands, you can do everything [by hand](docs/en/installation.md#by-hand).

## Which model

| Computer memory | Model | Download size |
| --- | --- | --- |
| 8 GB | `gemma4:e2b-it-qat` | 4.3 GB |
| 16 GB | `gemma4:12b-it-qat` | 7.2 GB |
| 24 GB or more | `gemma4:26b-a4b-it-qat` | 16 GB |

If you have a graphics card, or want to try other models: [which model to choose](docs/en/models.md).

## What stays with you, and what leaves

**Stays on your computer:** the model, the chats, the attachments, the projects. So do the Calendar and Reminders: they are read only with a model that stays here. If web search is on, Fioca asks first: turn it off, use it anyway, or nothing.

**Goes out to the internet:**

- web searches: the words searched for go to public search engines, and Fioca opens the pages it reads. You can switch off **Web** under the message box;
- the check for updates, on GitHub;
- what Fioca passes to an external tool (parts of the chat, of the attachments or of the calendar too), if that program goes online by itself: Fioca does not control it. The card shows what it receives, until you choose «Always allow in this chat»;
- dictation with the browser's microphone, where the browser sends your voice out;
- the whole chat, **only if** you choose an online model (Ollama Cloud, OpenAI, OpenRouter): the line under the message box says «Va online» (Goes online) and where. IBANs, tax codes, e-mails and phone numbers are hidden on the way out; photos are not.

The public page for the phone is served by Vercel, but chats travel directly between phone and computer.

The first time you open Fioca you choose how long chats are kept: **forever** (already selected) or **30 days**. If you already had Fioca, nothing changes. With a number of days, chats you have not touched for that long are deleted when Fioca starts again, except the two you can pin to the top; during the last three days a box reminds you, if you open it. You can change the number in the settings, on the computer.

## Help

- [Installation](docs/en/installation.md): Mac and Windows, step by step.
- [Which model](docs/en/models.md): based on your computer and what you need.
- [Guide](docs/en/guide.md): everything it does, and what to do if something is wrong.
- [Changes](CHANGELOG.md) (in Italian).

Something wrong, or an idea? [Write it here](https://github.com/brunelloalessio-dev/local-llm-ui/issues/new/choose) (the forms are in Italian; English is fine too). Do not paste chats or personal data: the page is public.

Instead of Ollama you can also use a server that speaks the OpenAI format (LM Studio, Jan, llama.cpp, vLLM, OpenAI, OpenRouter).

## License

© 2026 Alessio Brunello. Fioca is free software under the [GNU AGPL, version 3 only](LICENSE), with [additional terms](NOTICE). You may use it, change it and give it to others, but:

- whoever gets it from you must also be able to get the source code, under the same license; the same applies if you change it and let others use it over a network;
- the creator, Alessio Brunello, stays visibly credited, and a changed version says that it is one;
- the name «Fioca», the logo and the candle artwork are not granted as trademarks.

For uses the AGPL does not allow (a closed product, an online service without sharing the code) there is a separate commercial license: [open an issue](https://github.com/brunelloalessio-dev/local-llm-ui/issues) to talk about it. What you write in Fioca and the answers you get remain yours. No warranty. Versions up to and including 1.13.2 remain under the license they were released with. This is only a summary: [LICENSE](LICENSE) and [NOTICE](NOTICE) are what count. Want to contribute? Read [CONTRIBUTING.md](CONTRIBUTING.md#contributing-to-fioca) first.

## For developers

[How Fioca is built](docs/en/how-its-built.md) explains the technical choices and how it is made with coding agents. The [development notes](docs/sviluppo.md) and the rules for agents in [AGENTS.md](AGENTS.md) are in Italian, like the code and its comments.
