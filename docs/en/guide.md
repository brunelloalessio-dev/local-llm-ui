# Guide to Fioca

To install it: [Installation](installation.md). To choose a model: [Which model](models.md). Here “the computer” means the one Fioca is installed on, Mac or Windows.

## I want to…

- [read my bills and see why they went up](guide/home.md#electricity-and-gas-bills)
- [write a cancellation or a letter](guide/home.md#writing-a-letter)
- [know when a warranty or a policy ends](guide/calendar.md#this-week-and-today)
- [translate a whole contract](guide/documents.md#translating-a-whole-document)
- [sign or fill in a PDF](guide/documents.md#working-on-pdfs)
- [study for an exam](guide/documents.md#study)
- [understand a long voice note and answer it](guide/voice.md#whatsapp-voice-notes)
- [record a meeting](guide/voice.md#meetings)
- [have the news ready every morning](guide/calendar.md#the-digest)
- [use it from the phone](guide/phone.md#connecting-the-phone)
- [know what leaves my computer](guide/your-data.md#what-stays-on-the-computer)
- [make a copy of the chats](guide/your-data.md#copies-and-restoring)

## All the pages

- [First steps](guide/first-steps.md): language, first run, looks, model, updates.
- [Writing and reading the answers](guide/chat.md): asking well, shortcuts, exact sums, redoing and rewriting, Write with Fioca, tables and charts.
- [Documents, PDFs and study](guide/documents.md): attaching, tidying the Downloads, translating, comparing, signing, studying.
- [Home, money and letters](guide/home.md): bills, warranties, quotes, receipts, letters, mail, recipes, lists.
- [Voice, voice notes and meetings](guide/voice.md): dictating, listening, WhatsApp voice notes, meetings, translator for two.
- [Calendar, automations and reminders](guide/calendar.md): the week, events and deadlines, the digest, requests that start by themselves, Telegram.
- [Chats, projects and memory](guide/projects.md): finding chats, folders with their own instructions and documents, what Fioca remembers.
- [From the phone and other computers](guide/phone.md): iPhone, Android, Shortcuts, a computer that uses another one, who can get in.
- [What stays yours: data, copies and security](guide/your-data.md): Web and private readings, online models, encryption, copies, space.
- [Web, instructions and other apps](guide/web-and-instructions.md): searching the web, context, ready texts and procedures, the plan, the quick window.
- [Coding, programs and external tools](guide/coding.md): working on a repo, changes to files, programs, MCP.

<a id="a-word-about-language"></a><a id="from-other-devices"></a>
Looking for something just released? It is in the [changelog](../../CHANGELOG.md) (in Italian).

## Common problems

For almost everything, start from **Settings** › **Check that everything works**.

**The computer blocks the app the first time.** It is not signed: [here is what to press](installation.md).

**Ollama is not running.** Open the Ollama app, or type `ollama serve` in Terminal (on Windows: PowerShell). The address in the settings is `http://127.0.0.1:11434`. The checklist has an **Open Ollama** button, or **Download Ollama** if it is not installed. You can keep writing meanwhile: the message waits (with **Cancel**, Cancel) and goes by itself as soon as Ollama answers; on a phone, keep the page open.

**The model is not installed.** `ollama pull` followed by the name you see in Fioca, for example `ollama pull gemma4:12b-it-qat`.

**There is not enough room on the disk.** **Let’s set up Fioca** says this when it downloads a model: free the GB it asks for and press **Download** again.

**The first answer is slow.** The model has to be loaded into memory. If Ollama says there is not enough memory, close other apps, lower **Chat memory** or choose a [smaller model](models.md).

**Every answer is slow.** The model is too big for the computer, or **Think** is on.

**Web search does not work.** In the settings, **Python for web search** must point to the one prepared for Fioca. If it is missing, or the library is: [Web search](installation.md#web-search).

**The phone does not connect.** Check that Fioca is open, that both devices are on the same Wi-Fi (not a guest network) and that **This computer only** is off. If the code is on, open the link copied from the computer. Chrome must be reloaded after you allow the local network. If `lume.local` does not answer right after changing network, wait a few seconds. On Windows check that the network is marked as **private** and that the firewall lets Fioca through.
