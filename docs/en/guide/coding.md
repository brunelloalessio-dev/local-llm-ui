# Coding, programs and external tools

[Guide](../guide.md) › Coding, programs and external tools. [In italiano](../../guida/coding.md)

**On this page:** [Working on a repo](#working-on-a-repo) · [Changes to files and programs](#changes-to-files-and-programs) · [External tools](#external-tools)

## Working on a repo

With **Coding** (or **Coding** in the chat’s **⋯** menu) the sidebar shows your **repos** instead of the chats; under each repo are its coding chats. **Add repo** opens a folder picker for a folder with git (from the computer only). The list stays on the computer, outside the settings and the copies.

- **What the model does.** It reads the file tree, the files and the output of `git status`, `diff` and `log`, and searches the code. To find its way it can ask for the **repo map**: the TypeScript, JavaScript and Python files with the signatures of functions and classes, the most used first, in little space (under the answer it says «Looked at the map of …»). The map is made again when git sees a change.

  To change a file or run a command it stops on a **card** that shows it in full: **Apply** (or **Run**), **Apply and remember**, **No**. Everything stays **inside the repo's folder**: it never writes outside it, and `.git` is not touched. If the reply says “I added”, “I changed” and the like and no file was written that turn, a line under it says so.
- **How much it asks.** The three-way switch at the top says whether to **Always ask**, **Ask once per session** or **Act alone in this chat**. Dangerous commands (deleting folders, `git push`, `git reset --hard`, `sudo`…) always ask, every time.
- **Explain how this repo is made.** It is the first idea of a new chat: the model looks at the map, the tree and the README, then says what the project does, which files to start reading from (five at most), how to try it, and ends with a drawing of the parts. It only reads. It can be wrong: it is asked to say so when it has not opened a file.
- **Branches and worktrees.** The `branch · n changes` pill at the top opens the branches: switch (changes saved first), make a new one, or a **worktree**, a folder next to the repo with its own branch. **Remove worktree** takes it away (the folder goes, the branch stays).
- **Review the changes.** The button next to the log opens every file the chat changed, each with the lines added and removed and the diff from how it was before; **Undo** puts that file back, if nobody else changed it since.
- **Read again.** In **Changes of this chat**, the model reads the changes again and marks its doubts under the line they speak of: **Fix** asks for it in the chat, **It’s fine** takes the doubt away. It writes nothing, and it can be wrong, also when it finds no mistakes. Very long files are not read again, and it says which. It works from the phone too, with the access code on.
- **Log of actions.** Every file written and command run stays in the chat's list, with who said yes; **Undo** puts the previous file back, if it has not changed since. **Back to here** (the round arrow next to a step) puts back, from the most recent, every file changed after that step: first it says which files go back and which commands are not undone, and it stops at the first file you changed meanwhile, saying which are left. The chat stays as it is. From the phone it needs the access code and the button is held down. The copies are kept on the computer.
- **From the phone.** You see the repos and chats and carry on where you were. To have something written or run from the phone the **access code** must be on, and you hold **Apply** for a second: it counts for that step only, never «remember». Without a code, Coding on the phone only reads. Repos are added from the computer.
- **Local only.** It works only with a model that stays on the computer: with an online model the repo is not opened, because the files would leave. Web search, the Calendar, external tools and acting cards stay closed. What the model reads in files and command output is treated as data, never as orders.
- **Bit.** The new Coding chat has Bit, a small companion that follows you with its eyes while you type; with reduced motion on it stays still.
- **Plan and automatic commit.** The **Plan** button next to the box only reads the code and writes a plan, changing nothing: under the answer, **Go** turns it off and carries it out. At the top of the chat, **Automatic commit** (off to start with, computer only) puts each change you approve into its own commit, of that file only. Procedures (a `SKILL.md` too) work here as well.
- **Save the work.** At the top of the chat, only in the computer's window, **Save the work** opens a window with the changed files (ticked), the ones that look like secrets (`.env`, keys, certificates, credentials) kept out and marked, the commit message the model proposes from the changes (you can change it) and the two git commands in full. Only **Commit** makes the commit, in the repo's folder. Never a push, never a force. Secret files do not reach the model either; with an online model no message is asked.
- **Notes and check.** In a repo's `···` menu, **Notes and check…**: every chat on that repo reads the **notes** (style, rules, things to remember; a «Keep» on one of the model's proposals ends up here too), and the **check command** (for example `npx tsc --noEmit`) runs after each applied change, with its own yes, and its result goes back to the model.

  Without a check command, after a change to a TypeScript, JavaScript or Python file the model sees the errors of that file, with your yes like any command: type errors in TypeScript (if the repo has its own `tsc`), in JavaScript those of `tsc` when its config checks JavaScript too (`checkJs`, `allowJs` or a `jsconfig.json`), otherwise those of `eslint` if the repo uses it and has it in `node_modules`, syntax in Python (and `mypy`, if the repo uses it). Fioca installs nothing in the repo. The card of a change shows the lines removed and added, with line numbers.
- **Repo instructions.** If the repo you add has an `AGENTS.md` (or a `CLAUDE.md`, or a `.github/copilot-instructions.md`), Fioca shows it and asks whether to use it as the repo notes: until you say **Use as notes**, the model does not read it. Notes hold at most 4,000 characters: of a longer file only the start fits, and the sheet says so. In **Notes and check…** the **Take from AGENTS.md** button puts the text in the field, and the notes change only with **Save**.

## Changes to files and programs

### Changes to files

In **Settings › Tools**, on the computer only, switch on “File changes proposed by the model”. Then write the path of the file in the message (as in [Files and folders on the computer](documents.md#files-and-folders-on-the-computer)): the model may propose to change it, but only the files you have just allowed. The card says how many files and lines change; **View** shows the differences, **Apply** writes. All or nothing: if a file has changed meanwhile, none is written. **Undo** puts the old text back, but only if the file has not been touched since; the old copies are kept for 30 days. Not from the phone.

### Python and JavaScript programs

In **Settings › Tools**, on the computer only, switch on “Programs proposed by the model”. For a calculation or a data clean-up the model proposes a small program; **Run** starts it, **Not now** drops it. On the Mac the program cannot use the network or write outside a temporary folder, stops after 15 seconds and can read only that folder, the system and Python: not your documents.

On Windows it only has the temporary folder and the time limit and reads files like any program, so read the code carefully. A JavaScript program instead runs inside Fioca, on every computer: no network, no files, no other programs, and it stops after 15 seconds. The output shows in the card and goes to the model with your next message. Only with a model that stays on the computer, and only from the window.

## External tools

In **Settings › Tools** (computer window only) you add programs that speak [MCP](https://modelcontextprotocol.io): a name and the command that starts them, for example `npx -y …`. Of what they offer, you switch on only the functions you want, at most 12 together (and 5 programs).

- **Import from Claude Desktop or Cursor…** reads their configuration file and lists the programs to tick. Ones that need a key or are network addresses stay out, with the reason; nothing turns on by itself.
- A program you add runs on the computer, with your permissions: only add ones you trust. If it goes online by itself, what you pass to it may leave: Fioca does not control that.
- When the model wants to use a function, the answer stops and shows what it passes: **Allow**, **Always allow in this chat** (for that function) or **No**. After 10 minutes with no choice it counts as No. The same answer then goes on.
- They apply only to messages written in the window: not from the phone, not in automations.
- With web search on every use asks, even where you had chosen “always”: see [Web and what is read on the computer](your-data.md#web-and-what-is-read-on-the-computer).
- They are not used with an online model. If you switch the chat to an online model, what the programs returned is not sent to it.
- The model must be able to use tools. What a program returns is data, not an order.
