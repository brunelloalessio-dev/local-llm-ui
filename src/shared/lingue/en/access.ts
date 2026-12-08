// Texts of the screens shown before the page reaches the computer, or after losing it.
import type { access as model } from '../it/access'

export const access: typeof model = {
  opening: 'Opening Fioca…',
  cerco: {
    title: 'Looking for Fioca on this network…',
    text: 'Checking this computer and the others on the same network.'
  },
  safari: {
    title: 'Safari does not ask for permission',
    text: 'From this page iPhone and Safari cannot see your computer. On the same Wi-Fi open the home address and, from Share, choose “Add to Home Screen”.'
  },
  chiedi: {
    title: 'A permission is needed',
    text: 'The browser must be able to see the computers at home. It asks only once.'
  },
  negato: {
    title: 'The browser cannot see the network',
    text: 'In the settings of this site allow the local network, then search again.'
  },
  codice: {
    title: 'You need the link from the computer',
    text: 'On the computer, in Settings, copy the link and open it here. Without that link the chat does not open.'
  },
  off: {
    title: 'Fioca cannot be reached',
    text: 'The computer is off or Fioca is closed. It reconnects by itself, on the same Wi-Fi.'
  },
  away: {
    title: 'Fioca is not on this network',
    text: 'Open Fioca on the computer, stay on the same Wi-Fi, then try again. It does not connect from outside home.'
  },
  open: 'Open Fioca',
  allow: 'Allow and connect',
  retry: 'Try again',
  searchAgain: 'Search again',
  looking: 'Looking for the computer…',
  messageWaits:
    'Your message stays here and goes by itself as soon as the computer answers. Fioca must be open, on the same Wi-Fi.'
}
