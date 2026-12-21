# Which model to choose

A bigger model gives better answers, but needs more memory and writes more slowly. The rule: **it must fit comfortably**. If the computer starts to stutter, go down one size.

Sizes and abilities come from the [Ollama library](https://ollama.com/library), checked on 7 December 2026. Only `gemma4:26b-a4b-it-qat` has been used with Fioca for a long time: the others are suggestions based on their size and declared abilities.

You do not have to work it out yourself: **Prepariamo Fioca** (Let's set up Fioca) looks at your computer, suggests a model from these tables and downloads it with one button. On Windows it can read the memory of NVIDIA graphics cards only: with other cards it goes by the computer's memory.

Fioca asks the model to answer in the language of your message: see [A word about language](guide.md#a-word-about-language).

## How much memory you have

- **Mac:** Apple menu › **About This Mac** › Memory.
- **Windows:** **Settings › System › About** › Installed RAM. For the graphics card: **Task Manager** (Ctrl+Shift+Esc) › **Performance** › **GPU** › Dedicated GPU memory.

## On a Mac

| Memory | Recommended model | Download | Chat memory | Alternative |
| --- | --- | --- | --- | --- |
| 8 GB | `gemma4:e2b-it-qat` | 4.3 GB | 8192 | `qwen3.5:4b` (about 4 GB) |
| 16 GB | `gemma4:12b-it-qat` | 7.2 GB | 16384 | `qwen3.5:9b` (about 7 GB) |
| 24 GB | `gemma4:26b-a4b-it-qat` | 16 GB | 16384 | `gemma4:12b-it-qat` if you keep many apps open |
| 32 GB | `gemma4:26b-a4b-it-qat` | 16 GB | 16384 | `qwen3.8:27b` (18 GB) |
| 48 GB or more | `gemma4:31b-it-qat` | 19 GB | 16384 or 32768 | `qwen4:35b-a3b` (about 36 GB) |

**Chat memory** is how much text the model keeps in mind, counted in tokens (pieces of words). In Fioca it is **Memoria della chat (token)** in the settings.

With 8 GB you can do simple things: close the other apps and do not expect miracles.

## On a Windows PC

Here the **graphics card** is what counts. If the model fits in its memory it is fast; if it does not, Ollama also uses the normal memory and slows down a lot.

| Graphics card | Recommended model |
| --- | --- |
| No dedicated card | one size down from the Mac table, according to your RAM, and no bigger than `gemma4:12b-it-qat` |
| 6–8 GB | `gemma4:e2b-it-qat` or `qwen3.5:4b` |
| 10–12 GB | `gemma4:12b-it-qat` |
| 20–24 GB | `gemma4:26b-a4b-it-qat` |

Without a dedicated card, answers arrive slowly, even with small models.

## According to what you need

| You need | What to choose |
| --- | --- |
| Everyday questions, writing, summaries, translation | the row for your memory |
| Looking at photos | `gemma4` or `qwen3.5`. **Not** `gpt-oss`, which cannot see images |
| Web search and the digest | a model that can use tools: all those on this page |
| Faster answers | one size down, and **Ragiona** (Think) off |
| Long documents | more chat memory, if the computer can take it |

`gpt-oss:20b` (14 GB, from 24 GB of memory) is another one to try, if you do not need to look at photos.

## Changing model

1. Download it:

   ```bash
   ollama pull gemma4:12b-it-qat
   ```

2. In Fioca pick it in the model menu under the message box. It applies to that chat, and also becomes the model for new chats.
3. You can also write its name by hand in **Impostazioni** (Settings) › **Modello delle chat nuove** (Model for new chats).
4. In the same place set **Memoria della chat** (Chat memory). If the model does not load, lower it.

To see the models you have: `ollama list`. To remove one and free disk space: `ollama rm` followed by its name.

## With LM Studio or Jan

Either of these programs works in place of Ollama; both were tried on 22 December 2026 (LM Studio 0.4.32 and Jan 0.8.8, with Qwen3 4B): Fioca finds them by itself, chats and uses its tools. Turn on their local server, then in **Impostazioni** (Settings) › **Modello** (Model) › **Server del modello** (Model server) choose **Formato OpenAI** (OpenAI format) and tap **Usa…** (Use…).

One thing to set first: the **context** of the model must be at least 16,000 (*Context Length* in LM Studio, *Context Size* in Jan). Jan starts from 8,192, which Fioca's instructions nearly fill on their own: when it is not enough, Fioca says so under the answer.

## Online models

Fioca can also use Ollama Cloud models or a server in the OpenAI format. They work even on a small computer, but **your chats leave the computer** and the service may charge you. See the [guide](guide.md#the-model).
