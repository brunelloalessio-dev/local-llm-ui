// Encryption of the chats: Settings › Data, the sheet of the recovery phrase and the locked screen.
import type { encryption as model } from '../it/encryption'

export const encryption: typeof model = {
  title: 'Encrypt the chats',
  note: 'Whoever takes the disk or the computer while it is off cannot read the chats or their copies. It does not protect from someone using this computer while it is on and you are logged in.',
  onNote:
    'The chats and their copies are encrypted. The key is kept by this computer’s system (on a Mac, in the Keychain).',
  phoneNote: 'The phone works as before: it talks to the computer, which opens the chats.',
  unavailable: 'This computer has no safe place for the key: encryption cannot be turned on.',
  onlyComputer: 'It is turned on and off only from the computer that holds the chats.',
  turnOn: 'Encrypt the chats…',
  turnOff: 'Turn encryption off',
  turnOffConfirm: 'The chats and their copies go back to plain text on the disk. Continue?',
  showPhrase: 'Show the phrase',
  havePhrase: 'I already have a phrase',
  hidePhrase: 'Hide',
  cancel: 'Cancel',
  stepOf: (step: number) => `Step ${step} of 3`,
  phraseTitle: 'Your recovery phrase',
  phraseNote:
    'Write it on paper and keep it safe. These 12 words open the chats and their copies on another computer: whoever has them can read them.',
  copy: 'Copy',
  copied: 'Copied',
  print: 'Print',
  savePasswords: 'Save in Passwords',
  savePasswordsOther: 'Copy for your password manager',
  savedMac:
    'Copied. In Passwords, make a new entry called “Fioca” and paste the phrase as the password: iCloud keeps it on your other devices too.',
  savedOther: 'Copied. Paste it into your password manager, in an entry called “Fioca”.',
  next: 'Next',
  back: 'Back',
  checkTitle: 'Write two words again',
  checkNote: 'So we know the phrase is saved.',
  wordAt: (place: number) => `Word ${place}`,
  wrongWords: 'The words do not match. Look at the phrase and try again.',
  readyTitle: 'Ready to encrypt',
  readyNote:
    'If you lose the phrase and also this computer, the encrypted chats and copies cannot be opened again. Nobody can recover them, not even Fioca.',
  confirm: 'I saved the phrase: encrypt now',
  working: 'Encrypting…',
  done: 'The chats are encrypted.',
  undone: 'The chats are plain text again.',
  useTitle: 'Use a phrase you already have',
  useNote:
    'To open on this computer chats or copies encrypted elsewhere. Write the 12 words, separated by spaces. From then on this computer’s chats are encrypted with the same phrase.',
  usePhrase: 'Use the phrase',
  lockedTitle: 'The chats are encrypted',
  lockedNote:
    'This computer does not have the key to open them: it happens when the chats folder comes from another computer or another user. Write the recovery phrase.',
  open: 'Open the chats',
  errors: {
    unavailable: 'Encryption cannot be turned on on this computer.',
    alreadyOn: 'Encryption is already on.',
    notOn: 'Encryption is already off.',
    noPhrase: 'Ask for a new phrase first.',
    count: (count: number) => `It takes 12 words: I found ${count}.`,
    word: (place: number) => `Word ${place} is not one of the phrase words.`,
    check: 'One word is wrong: check the phrase.',
    otherPhrase: 'This phrase does not open these chats.',
    failedOn: 'I could not encrypt: the chats are as they were.',
    failedOff: 'I could not turn encryption off: the chats stay encrypted.',
    backupNoKey: 'This copy is encrypted. First write its phrase in Settings › Data › “I already have a phrase”.',
    backupOtherKey:
      'This copy is encrypted with another phrase. Write that one in Settings › Data › “I already have a phrase”.',
    backupBroken: 'This encrypted copy is damaged.'
  }
}
