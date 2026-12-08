# Installing Fioca

Four things: **Fioca**, **Ollama**, a **model** and, for web search, **Python**. It takes about 20 minutes, most of it downloading. Once Fioca is installed, it walks you through the rest.

Fioca's screens are in **Italian only**, for now. Buttons are written here with their Italian name in bold, followed by the English meaning. System menus (macOS, Windows) are given with their English names.

- [Mac](#mac)
- [Windows](#windows)
- [The setup checklist](#the-setup-checklist)
- [By hand](#by-hand): [Ollama and the model](#ollama-and-the-model), [Web search](#web-search)
- [Check that it works](#check-that-it-works)
- [Updating and removing](#updating-and-removing)

## Mac

You need a Mac with Apple Silicon (M1 or later) and macOS 14 or newer. To see what you have: Apple menu › **About This Mac**.

1. Download the `.dmg` file from the [releases page](https://github.com/brunelloalessio-dev/local-llm-ui/releases/latest).
2. Open it and drag **Fioca** into the **Applications** folder.
3. Open Fioca. macOS blocks it, because it is not signed with an Apple certificate. Close the warning without moving the app to the Trash.
4. Open **System Settings › Privacy & Security**, scroll to the line about Fioca and press **Open Anyway**. Confirm.

From then on it opens like any other app.

If **Open Anyway** does not appear, or macOS says the app is damaged, paste this into Terminal and open Fioca again:

```bash
xattr -dr com.apple.quarantine "/Applications/Fioca.app"
```

The first time, macOS may ask whether Fioca can **accept incoming connections** or find devices on your network: you only need this to use Fioca from your phone.

## Windows

You need Windows 10 (22H2) or 11, 64-bit.

1. Download the file `Fioca-…-setup.exe` from the [releases page](https://github.com/brunelloalessio-dev/local-llm-ui/releases/latest).
2. Open it. If **Windows protected your PC** appears, press **More info** and then **Run anyway**. This happens because the app is not signed.
3. Fioca installs itself, for your user only, and opens. You will then find it in the Start menu.
4. If Windows asks to allow network access, choose **private networks**. You only need this to use Fioca from your phone.

**Closing the window does not switch Fioca off:** it stays in the notification area, near the clock, so that your phone keeps working. To switch it off: right-click the icon › **Esci** (Quit).

The menu bar at the top is hidden: press **Alt** to show it.

## The setup checklist

The first time, Fioca asks two questions, who can get in and how long chats are kept, with one answer already selected. Then a list called **Prepariamo Fioca** (Let's set up Fioca) opens. Each line says whether it is fine and, if not, has a button to fix it.

1. **Ollama.** **Scarica Ollama** (Download Ollama) opens its website: install it and open it. The line updates by itself.
2. **Model.** Fioca looks at how much memory your computer has and recommends one. **Scarica** (Download) downloads it, with a progress bar: it is several GB. If there is not enough room on the disk it stops and says how much to free. If you already have other models, you can use those.
3. **Test answer.** **Prova** (Try) sends a question and tells you how many seconds the answer took. The first time, the model has to be loaded.
4. **Web search** (optional). If Python is missing, **Scarica Python** (Download Python) opens [python.org](https://www.python.org/downloads/): install it and press **Ricontrolla** (Check again). Then **Prepara** (Prepare) downloads the rest into a separate folder.
5. **Phone** (optional). **Collega** (Connect) shows who is allowed in, the steps for iPhone and Android, and a **Mostra il QR** (Show the QR code) button, so you do not have to type the address.

**Comincia a scrivere** (Start writing) closes the list. You can open it again from **Impostazioni** (Settings) › **Controlla che sia tutto a posto** (Check that everything is fine). Downloading and installing can only be done on the computer, not from the phone.

## By hand

You only need this if you prefer commands, or if a step of the checklist does not work.

### Ollama and the model

Ollama is the program that runs the model.

1. Download it from [ollama.com/download](https://ollama.com/download) and install it.
2. Open it. It keeps running in the background (on Mac in the top bar, on Windows near the clock).
3. Choose a model according to your computer's memory: [which model](models.md).
4. Open **Terminal** (Mac) or **PowerShell** (Windows) and download it. For example, with 16 GB:

   ```bash
   ollama pull gemma4:12b-it-qat
   ```

5. In Fioca, pick it in the model menu under the message box (it also becomes the model for new chats), or write its name in **Impostazioni** (Settings) › **Modello delle chat nuove** (Model for new chats). In **Memoria della chat** (Chat memory) put the number given in [which model](models.md).

The dot at the bottom left tells you whether Ollama is answering.

### Web search

You can skip this: without it, Fioca answers with what the model already knows.

You need **Python 3.10 or newer**, from [python.org/downloads](https://www.python.org/downloads/). Then two commands, once.

**On Mac**, in Terminal:

```bash
python3 -m venv ~/Documents/llm-locale/.venv
```

```bash
~/Documents/llm-locale/.venv/bin/python -m pip install "ddgs>=9.16.0"
```

If the second command says your Python is too old, you are still using the one that came with macOS: install Python from python.org, close Terminal, delete the `.venv` folder you just created in `Documents/llm-locale` and repeat.

**On Windows**, in PowerShell:

```powershell
py -m venv "$env:LOCALAPPDATA\Lume\python"
```

```powershell
& "$env:LOCALAPPDATA\Lume\python\Scripts\python.exe" -m pip install "ddgs>=9.16.0"
```

In both cases Fioca looks for Python exactly there: there is nothing to type in the settings. If you put it somewhere else, point to it in **Impostazioni** (Settings) › **Python per la ricerca web** (Python for web search).

## Check that it works

1. The dot at the bottom left is green or yellow: Ollama is answering. Yellow means the model is not loaded in memory yet.
2. Switch **Web** off and write «Ciao, chi sei?» (Hello, who are you?). The first answer can take a minute while the model loads.
3. Switch **Web** on and ask «Che notizie ci sono oggi?» (What's in the news today?). While it works you see what it searches for and which sites it reads; the sources are under the answer.
4. From your phone: follow [From other devices](guide.md#from-other-devices).

If a step fails: [Common problems](guide.md#common-problems).

## Updating and removing

**Updating.** When it opens, Fioca looks for a newer version and asks before installing it. You can also look by hand from the menu **Fioca › Cerca aggiornamenti…** (Check for updates). Your chats stay.

**Removing.** On Mac, drag Fioca to the Trash; on Windows, **Settings › Apps › Installed apps › Fioca › Uninstall**. Your chats stay on disk until you also delete their folder:

| | Chats and settings | Notes to remember |
| --- | --- | --- |
| Mac | `~/Library/Application Support/Lume` | `~/Documents/llm-locale/quaderni` |
| Windows | `%APPDATA%\Lume` | `Documents\llm-locale\quaderni` |

The model is removed separately with `ollama rm` followed by its name.
