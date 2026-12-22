# Fioca

**Your AI assistant that runs on your own computer, and you can use it from your phone too.** No subscriptions and no accounts.

[![Latest version](https://img.shields.io/github/v/release/brunelloalessio-dev/local-llm-ui?label=version&color=e7a33a)](https://github.com/brunelloalessio-dev/local-llm-ui/releases/latest)
[![Mac and Windows](https://img.shields.io/badge/Mac%20and%20Windows-555)](#getting-started)
[![license AGPL-3.0](https://img.shields.io/badge/license-AGPL--3.0-555)](LICENSE)

[Italiano](README.md)

<p align="center">
  <img src="docs/immagini/fioca-computer.png" alt="Fioca on a computer: the list of chats on the left, the candle of a new chat in the middle" width="72%">
  <img src="docs/immagini/fioca-telefono.png" alt="Fioca on a phone, in the light theme, with a chat open" width="21%">
</p>
<p align="center">
  <img src="docs/immagini/fioca-schede.png" alt="An answer with the expenses of the month in a table and in a chart" width="72%">
</p>

The model lives on your computer, run by [Ollama](https://ollama.com) (free). Fioca is the window you talk to it through: on the computer, and on your phone when you are on the same Wi-Fi. It speaks Italian and English (the pictures are in Italian).

**It is for you if** you want an assistant that also reads private things (bills, contracts, payslips) without sending them around, and you are not a technical person. **It is not for you if** you need the best model in the world: one that runs at home is weaker, and Fioca does not pretend otherwise.

## What it can do

- **Answers and writes:** explains, rewrites, translates, searches the web and shows its sources, and does sums with a real calculator.
- **Reads your papers:** photos, PDFs (even scanned), Word, Excel, books. It compares bills and quotes, finds the deadlines, translates a whole document.
- **Gets things ready, and you decide:** letters, PDFs to sign or fill in, tables, presentations, events and reminders. They are cards to correct: nothing is saved or sent without your click.
- **Listens:** WhatsApp voice notes and meetings become text, on the computer.
- **Works on its own:** the news every morning, or the requests you choose, at the time you want.
- **Keeps order:** projects with their own documents, search, lists, copies, encrypted chats.
- **Codes with you:** the **Coding** mode works on a repo of yours, after your yes.

How to use each thing is in the [guide](docs/en/guide.md); what is new is in the [changelog](CHANGELOG.md) (in Italian).

## Getting started

| Computer | What it takes | Suggested model |
| --- | --- | --- |
| **Mac** with an Apple chip (M1 or later), macOS 14 | 16 GB of memory to work well, 8 for simple things | 8 GB: `gemma4:e2b-it-qat` (4.3 GB) |
| **Windows** 10 (22H2) or 11, 64-bit | the same; with a graphics card it is much faster | 16 GB: `gemma4:12b-it-qat` (7.2 GB) |
| | | 24 GB or more: `gemma4:26b-a4b-it-qat` (16 GB) |

1. **Download Fioca** from the [releases page](https://github.com/brunelloalessio-dev/local-llm-ui/releases/latest): the `.dmg` for Mac, the `.exe` for Windows.
2. **Install it.** The first time, your computer warns you that the app is not signed: [here is what to press](docs/en/installation.md).
3. **Follow “Let’s set up Fioca”.** A checklist shows what is missing (Ollama, the model and, if you like, web search and your phone) and has a button to fix it. While the model downloads, **See an example** lets you try without one.
4. **Do the “First tries”**, bottom left: six things to try.

With a different amount of memory or a graphics card: [which model to choose](docs/en/models.md). Instead of Ollama you can also use LM Studio, Jan or another server in the OpenAI format.

## On your phone

With Fioca open on the computer and the phone on the same Wi-Fi:

- **iPhone:** in Safari open `http://lume.local:8787`, then **Share › Add to Home Screen**.
- **Android:** in Chrome open [lume-lemon-eight.vercel.app](https://lume-lemon-eight.vercel.app), press **Install the app** and allow access to the local network.

If it does not connect: [the step-by-step guide](docs/en/guide/phone.md).

> [!IMPORTANT]
> Out of the box, **anyone on your Wi-Fi can open Fioca and read your chats**. On a network that is not only yours, open **Settings** and switch on **This computer only** or **Code for other devices**.

## What stays with you, and what leaves

**Stays on your computer:** the model, the chats, the attachments, the projects, the Calendar.

**Goes out to the internet only:**

- with **Web** on, the words searched for, to public search engines, and the pages it opens;
- the check for updates, on GitHub;
- what you pass to an external tool, if that program goes online;
- dictation, where the browser sends your voice out;
- the whole chat, **only if** you choose an online model: the line under the message box says so.

Before reading private things with **Web** on, Fioca asks. The details: [what stays yours](docs/en/guide/your-data.md).

## Why "Fioca"?

> *A dim light beats the dark.*

*Fioca* (pronounced *FYOH-kah*) is Italian for **faint**: the light of a distant candle. It is an honest name. But it is always there: free, unlimited, and still on when the network drops. If local models ever grow strong enough, it might one day be called *Ardente*, "burning".

## Help

[Installation](docs/en/installation.md) · [Which model](docs/en/models.md) · [Guide](docs/en/guide.md) · [Common problems](docs/en/guide.md#common-problems) · [Changes](CHANGELOG.md) (in Italian)

Something wrong, or an idea? [Write it here](https://github.com/brunelloalessio-dev/local-llm-ui/issues/new/choose) (the forms are in Italian; English is fine too). Do not paste chats or personal data: the page is public.

## License

© 2026 Alessio Brunello. Fioca is free software under the [GNU AGPL, version 3 only](LICENSE), with [additional terms](NOTICE). You may use it, change it and give it to others, but:

- whoever gets it from you must also be able to get the source code, under the same license; the same applies if you change it and let others use it over a network;
- the creator, Alessio Brunello, stays visibly credited, and a changed version says that it is one;
- the name «Fioca», the logo and the candle artwork are not granted as trademarks.

For uses the AGPL does not allow (a closed product, an online service without sharing the code) there is a separate commercial license: [open an issue](https://github.com/brunelloalessio-dev/local-llm-ui/issues) to talk about it. What you write in Fioca and the answers you get remain yours. No warranty. Versions up to and including 1.13.2 remain under the license they were released with. This is only a summary: [LICENSE](LICENSE) and [NOTICE](NOTICE) are what count. Want to contribute? Read [CONTRIBUTING.md](CONTRIBUTING.md#contributing-to-fioca) first.

## For developers

[How Fioca is built](docs/en/how-its-built.md) explains the technical choices and how it is made with coding agents. The [development notes](docs/sviluppo.md) and the rules for agents in [AGENTS.md](AGENTS.md) are in Italian, like the code and its comments.
