# How Fioca is built

[In italiano](../come-e-fatta.md)

Fioca is a chat for an AI model that runs on your own computer at home, Mac or Windows. Here are the main technical choices and the reasons for them, and how it is built with coding agents without losing control of it.

To use it, the [guide](guide.md) is enough. To work on it: the [development notes](../sviluppo.md) (in Italian, like the code and its comments).

## In one picture

```
 phone and other computers                Fioca's window
             |                                 |
             | home network, port 8787         | internal link
             v                                 v
        +-------------------------------------------+
        |    Fioca on the computer: one program      |
        +-------------------------------------------+
             |                |                 |
             v                v                 v
       Ollama or an        web search       chats and settings
       OpenAI-format     (one Python file)  (one file on disk)
       server
```

It is written in TypeScript, with Electron and React. The model is not inside Fioca: Ollama runs it, or a server that speaks the OpenAI format. Web search is a small Python file with a single library, with no keys to buy or register.

## The choices, and why

### The computer is the server

There is nothing to get from an app store on the phone, and no account: you open a page and add it to the Home Screen. The interface is the same in the window and in the browser. Only the bridge that talks to the computer differs.

### One list of operations

The window and the other devices ask for the same things by different routes. There is one list (`src/shared/operations.ts`): if an operation is missing its declaration or its code, the type check fails.

The addresses of the operations are never renamed. The page already on a phone may be older than the computer it finds.

### Some things only from the computer

Whoever is on the home network can use the chats, but not everything:

- downloading a model and installing the search library is possible only from the window;
- so is letting Fioca read a file on the computer, and it asks permission every time;
- model address, key, Python, how long chats are kept, opening at startup and restoring a copy can only be changed there;
- from the phone, automations can be changed only with the access code on;
- the server key is encrypted by the system and never reaches the other devices.

The model has no tool for opening files. So a web page read during a search cannot talk it into taking one.

### The home network

Out of the box it is open, with no code, on purpose: the phone connects with no extra steps. The settings say so, and you can require the code or close it altogether.

A website you visit in your browser, on the other hand, must not be able to use Fioca. The server answers only when called by an address or a home-network name, and accepts changes only from its own page or from Fioca's public page.

Whatever arrives over the network in the wrong shape is ignored before it can reach the disk. And the page runs only Fioca's own code, not code that came from somewhere else.

Worth knowing: on the home network the connection is plain `http`, not encrypted. Fioca is not made to be on the internet.

### Not making the model start over

A large model takes many GB, and rereading a long chat takes time.

- The chat memory requested from Ollama (`num_ctx`) is the same in every request, including the ones for the title and the suggestions. If it changed, Ollama would reload the model.
- The starting instructions contain nothing that changes minute by minute. The time goes at the end of each message: that way Ollama can reuse what it has already read.
- To leave room: a photo stays only in its own message, web pages already read are shortened, long documents are read in parts, and **Compatta** (Compact) summarises the chat.

### Few tools, ones you can check

- The **calculator** is written in TypeScript and can only do arithmetic: it never runs code written by the model. Faced with a comma or a «%» it stops and has the sum rewritten, instead of guessing. The numbers used can be read above the answer.
- **Search** reads public pages only, and checks the address again at every redirect.
- **Images** quoted in answers stay links: they are not downloaded by themselves.
- An answer takes at most eight rounds.

### One answer on several screens

The computer writes one answer at a time and numbers everything that happens. The window gets it at once; the others ask for «everything from number N on». Each piece of text says where it goes, so receiving it twice does not double it. A device that has missed too much reads everything again.

### A file, not a database

Chats and settings are in one file, `dati.json`. A new version is first written aside and then put in place of the good one. A copy is saved every day, the last seven are kept, and if the file gets damaged Fioca starts from the most recent one.

### The phone opens even with the computer off

The phone's browser keeps the page for 30 days, renewed at every connection. Not forever: a version that came out wrong must not stay there.

An example of how the work goes: for a while, with the computer off, the icon on the iPhone stayed black. The cause was one line in Fioca: the way it refreshed the copy spoiled it, in Safari. The fault was first reproduced with Safari's engine, then fixed, then tried on a real phone.

### Simple automations

There is no extra system service: while it is open, Fioca checks every minute whether something is due, and runs one at a time. If the computer was asleep it catches up within eight hours, with three attempts at most. A time that has already passed when you switch one on does not start anything straight away: fewer surprises.

### Mac and Windows from the same code

The differences are in a few places: the window, the name `lume.local`, the Python folder, updating. Where a system tool is missing, as for `lume.local` on Windows, Fioca does it itself in a few lines. That is the general rule: no new library if a few lines will do.

### Updates

The app looks at the latest version published on GitHub, asks for confirmation and checks that the downloaded file matches. The installers are not signed with an Apple or Microsoft certificate: that is why your computer warns you the first time.

## How it is built with agents

The code is written together with coding agents: AI that reads the project, changes it and runs the checks. The point is that they do not decide the things that matter on their own.

### One file of instructions

[AGENTS.md](../../AGENTS.md) applies to every agent: what the app is, the commands, a map of the code, how to write, and the rules you cannot see from the code (the one about `num_ctx`, for example). There is only one, so the instructions never split in two. It is written in Italian.

### Things that need a yes first

- publishing a version or the web page;
- downloading models or other large files;
- deleting or rewriting chats, notes or copies;
- rewriting the history of the code, or changing who can see the repository.

### Real chats are left alone

The development copy and the trial copy have their own data folder and port. `npm run prova` opens one with made-up chats, and it can be started so that it cannot even wake the model. The tests also work in temporary folders.

### Checks before every commit

`npm run formatta` formats the code and CSS with Prettier: run it before every commit and push. `npm run controlla` checks the formatting and the types, lints the code and runs hundreds of tests, with no need for Ollama or the internet. Some of them guard exactly the rules above: that another device cannot change the computer-only settings, that another website cannot send commands, that `num_ctx` stays the same.

`npm run e2e` builds the app, opens it with made-up chats and a fake Ollama, sends a message from the window and from the phone page (in WebKit, at the size of an iPhone) and waits for the reply. In the window it also tries stop, redo, edit, delete and undo, and find in chat. The test window is not shown (set `E2E_FOCUS=1` to see it), so it does not get in the way of whoever is working. The first time, run `npx playwright install webkit` (about 85 MB).

To count how often the interface redraws while a long reply arrives, run `node scripts/profileRenders.mjs` (add `--gia-costruita` when `out/profile` is fresh). It builds the interface with `react-dom/profiling` in a separate folder, with 200 made-up chats, and `scripts/profileHook.js` installs the React hook that counts the components drawn. It is not part of the app, and `knip` flags it because the script copies it.

### GitHub runs them again

At every change to the main branch, and at every proposed change, GitHub runs the checks and the build again on [Linux, Windows and macOS](../../.github/workflows/controlli.yml). The [installers](../../.github/workflows/installer.yml) are built by GitHub too: with a version tag they go into a draft, published by itself once it holds both. The Mac one is also built beforehand on the developer’s Mac, for when GitHub has no free Mac runner.

### Leaving a trail

Procedures that repeat are written down once: [how to try the app](../../.claude/skills/prova/SKILL.md) and [how to make a release](../../.claude/skills/rilascio/SKILL.md). Each commit says in one sentence what it does and, if needed, why. Each change you can notice has a line in the [CHANGELOG](../../CHANGELOG.md).

One agent at a time on a branch. To work in parallel, each has its own copy of the folder.

### What the checks cannot see

- The automatic tests of the interface (`e2e/`) cover the main paths, not all of it: someone still has to look.
- Phone, microphone, home network and Home Screen need a real device. What has not been tried has to be declared.
- The tests do not judge how good the model's answers are.
- The Windows installer cannot be tried from a Mac.
