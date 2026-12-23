// The Coding mode: the steps under an answer, the cards, the sidebar, the header of a coding chat.
import type { coding as model } from '../it/coding'

export const coding: typeof model = {
  steps: {
    map: (where: string) => `Looked at the map of ${where}`,
    tree: (where: string) => `Looked at the files of ${where}`,
    read: (path: string) => `Read ${path}`,
    search: (text: string) => `Searched “${text}”`,
    git: (what: string) => `git ${what}`,
    write: (path: string) => `Wrote ${path}`,
    edit: (path: string) => `Changed ${path}`,
    delete: (path: string) => `Deleted ${path}`,
    command: (command: string) => `Ran ${command}`,
    refused: (what: string) => `Not allowed: ${what}`,
    failed: (what: string) => `Failed: ${what}`,
    waiting: 'Waiting for your yes…',
    running: 'The command is running…'
  },
  card: {
    sameLines: (count: number) => (count === 1 ? '… 1 unchanged line' : `… ${count} unchanged lines`),
    moreRows: (count: number) => `… and ${count} more lines`,
    write: 'Write this file?',
    edit: 'Change this file?',
    delete: 'Delete this file?',
    command: 'Run this command?',
    dangerous: 'This command can delete work or send it away: look at it carefully.',
    inFolder: (where: string) => `In ${where}`,
    apply: 'Apply',
    applyRemember: 'Apply and remember',
    run: 'Run',
    runRemember: 'Run and remember',
    no: 'No',
    holdToApply: 'Hold to apply',
    phoneOnce: 'From the phone it counts for this step only.',
    needsCode: 'From the phone you can approve only with the access code on (Settings › Phone).'
  },
  sidebar: {
    chats: 'Chats',
    coding: 'Coding',
    addRepo: 'Add repo',
    newChat: 'New chat',
    noRepos: 'No repos yet. Add the folder of a project with git.',
    noReposPhone: 'No repos yet: they are added from the computer.',
    pickFolder: 'Choose the project folder',
    notRepo: 'That folder is not inside a git repo.',
    missing: 'Folder not found',
    worktree: 'worktree',
    forget: 'Remove from the list',
    removeWorktree: 'Remove worktree',
    settings: 'Notes and check…',
    removeWorktreeConfirm: 'Remove this worktree? The folder goes, the branch stays.'
  },
  repoInstructions: {
    title: 'Repository instructions',
    found: (file: string) =>
      `I found ${file}. Use it as the repository notes? Every chat on this repository will read it.`,
    cut: 'The file is longer: only the part above fits.',
    later: 'Not now',
    use: 'Use as notes',
    take: (file: string) => `Take from ${file}`,
    failed: 'Could not save.'
  },
  repoSettings: {
    title: 'Notes and check',
    notes: 'Repository notes',
    notesHelp:
      'Every chat on this repository reads them: style, rules, things to remember. A proposal of the model also ends up here if you say “Keep”.',
    check: 'Check command',
    checkHelp:
      'It runs after every applied change, with its own permission, and the errors go back to the model. For example: npx tsc --noEmit',
    save: 'Save',
    cancel: 'Cancel',
    failed: 'Could not save.'
  },
  saveWork: {
    button: 'Save the work',
    title: 'Save the work',
    note: 'The model proposes the message from the changes: change it if you like. No push.',
    reading: 'Reading the changes…',
    files: 'Files in the commit',
    secret: (path) => `${path}: looks like a secret, kept out`,
    message: 'Commit message',
    command: 'Command',
    commit: 'Commit',
    close: 'Close',
    cancel: 'Cancel',
    done: 'Committed.',
    nothing: 'There are no changes to save.',
    onlySecrets: 'Only files that look like secrets changed: they stay out.',
    noRepo: 'The repository of this chat is gone.',
    online: 'Only a model that stays on this computer writes the message.',
    failed: 'Git did not make the commit.',
    changed: 'The changes are different now: open “Save the work” again.',
    fallback: (count) => (count === 1 ? 'Saves 1 file' : `Saves ${count} files`)
  },
  header: {
    changes: (count: number) => (count === 1 ? '1 change' : `${count} changes`),
    clean: 'clean',
    branches: 'Branches',
    newBranch: 'New branch…',
    newWorktree: 'New worktree…',
    branchName: 'Name of the new branch',
    create: 'Create',
    cancel: 'Cancel',
    dirty: 'There are unsaved changes: commit before switching branch.',
    badName: 'Not a valid branch name.',
    levels: { ask: 'Always ask', session: 'Ask once per session', chat: 'Act alone in this chat' },
    levelsShort: { ask: 'Always ask', session: 'Per session', chat: 'Alone' },
    levelNote: 'Dangerous commands ask anyway.',
    commit: 'Automatic commit',
    commitNote: 'Each change you approve goes into its own commit, of that file only. Off to start with.',
    go: 'Go',
    goNote: 'The plan is ready: “Go” turns Plan off and carries it out.',
    levelPhone: 'The level is changed from the computer.',
    codeButton: 'Coding'
  },
  worktree: {
    title: 'New worktree',
    from: 'Starts from branch',
    branch: 'New branch',
    folder: (folder: string) => `Creates the folder ${folder}`,
    exists: 'There is already a folder with that name next to the repo.'
  },
  empty: {
    title: (repo: string) => `What shall we do on ${repo}?`,
    ideas: [
      {
        text: 'Explain how this repo is made',
        ask: 'Explain how this repo is made, to someone who has never seen it. Look at the map, the tree and the README first, then open the files where everything starts. Tell me in a few lines what it does, then which files to start reading from (five at most, in order, and why) and how to try it. End with a mermaid drawing of the main parts, eight boxes at most. Name only files you have seen; say so when you do not know something.'
      },
      { text: 'Run the tests and tell me what is wrong', ask: '' },
      { text: 'Suggest a small improvement', ask: '' }
    ],
    local: 'Only with a model that stays on this computer: the code does not go online.'
  },
  changes: {
    title: 'Changes of this chat',
    empty: 'This chat has changed no file.',
    loading: 'Reading the files…',
    undo: 'Undo',
    undoFile: (path: string) => `Undo the changes to ${path}`,
    changed: 'Changed since by someone else: left as it is.',
    gone: 'The copy of before is gone.'
  },
  review: {
    read: 'Read again',
    reading: 'Reading the changes again…',
    note: 'The model looks for mistakes and marks them under the line. It changes nothing, and it can be wrong.',
    none: 'Read again: I found no mistakes. There may still be something I do not see.',
    found: (count: number) => (count === 1 ? '1 doubt' : `${count} doubts`),
    unread: (files: string) => `Not read: ${files}`,
    fix: 'Fix',
    fine: 'It’s fine',
    request: (path: string, line: number, code: string, doubt: string) =>
      `In \`${path}\`, line ${line}:\n\n\`\`\`\n${code}\n\`\`\`\n\n${doubt}\n\nCheck whether it is true and, if it is, fix it.`,
    busy: 'The model is doing something else. Try again in a moment.',
    online: 'Only with a model that stays on this computer: the code does not go online.',
    model: 'The model does not answer. Check that it is on.'
  },
  log: {
    title: 'Action log',
    empty: 'No actions yet in this chat.',
    undo: 'Undo',
    back: 'Back to here',
    backTo: (step: string) => `Going back to just after “${step}”.`,
    backFiles: (files: string) => `Back as they were: ${files}`,
    backCommands: (commands: string) => `Not undone: ${commands}`,
    keep: 'Leave it',
    holdBack: 'Hold to go back',
    nothingLater: 'Nothing to put back after this step.',
    stopped: (at: string, left: string[]) =>
      `I stopped at ${at}: it changed later, or its earlier copy is gone. Not put back: ${left.join(', ')}.`,
    undone: 'Undone',
    changed: 'The file changed afterwards: I leave it alone.',
    gone: 'The earlier copy is gone.',
    by: (by: 'computer' | 'phone' | 'alone') =>
      ({ computer: 'from the computer', phone: 'from the phone', alone: 'alone' })[by]
  },
  errors: {
    notHere: 'Coding works only with a model that stays on this computer.',
    noRepo: 'This chat’s repo is no longer in the list.',
    phoneNoCode: 'From the phone, without the access code, Coding only reads.',
    path: 'Path not allowed: only files inside the repo, never in .git.',
    notFound: 'The text to find is not in the file.',
    twice: 'The text to find appears more than once: copy a longer piece.',
    planMode: 'You are in Plan mode: you cannot change anything. Write the plan and stop.',
    editArgs: 'percorso, trova and sostituisci are needed.',
    tooLong: 'The content is too long for one step.'
  },
  unwritten: 'No file was written this time, even though the reply says so.'
}
