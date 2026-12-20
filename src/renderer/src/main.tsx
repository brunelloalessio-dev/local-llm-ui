/*
 * Fioca. Copyright (C) 2026 Alessio Brunello.
 * SPDX-License-Identifier: AGPL-3.0-only
 * Software libero senza alcuna garanzia, con condizioni aggiuntive (articolo 7): vedi LICENSE e NOTICE.
 * Free software, no warranty; additional terms under section 7 apply: see LICENSE and NOTICE.
 */
import { StrictMode } from 'react'
import { createRoot } from 'react-dom/client'
import { Root } from './components/onboarding/Root'
import { QuickAsk } from './components/quick/QuickAsk'
import { TalkBall } from './components/voice/TalkBall'
import { QuickPage } from './components/quick/QuickPage'
import { registerPwa } from './components/phone/InstallButton'
import '@fontsource/nunito-sans/latin-400.css'
import '@fontsource/nunito-sans/latin-ext-400.css'
import '@fontsource/nunito-sans/latin-500.css'
import '@fontsource/nunito-sans/latin-ext-500.css'
import '@fontsource/nunito-sans/latin-600.css'
import '@fontsource/nunito-sans/latin-ext-600.css'
import '@fontsource/nunito-sans/latin-700.css'
import '@fontsource/nunito-sans/latin-ext-700.css'
import './index.css'
import { applyAppearance, readAppearance } from './appearance'

// Entry point of the interface, for both the desktop window and the web page.
registerPwa()
applyAppearance(readAppearance())

// On Windows the window keeps the system title bar: no room is needed for the Mac traffic lights.
// `window.lume` already exists here only in the desktop window, where the preload puts it.
if (window.lume && !/Mac/.test(navigator.userAgent)) document.documentElement.classList.add('barra-di-sistema')

// The small window opened with a shortcut has a transparent background, for its rounded corners.
if (location.hash === '#rapida' || location.hash === '#compagna') document.documentElement.classList.add('rapida')

/** The page /rapido, for the Home screen of the phone: the window never has this address. */
const quickPage = location.pathname === '/rapido'

createRoot(document.getElementById('root')!).render(
  <StrictMode>
    {quickPage ? (
      <QuickPage />
    ) : location.hash === '#rapida' && window.lume ? (
      <QuickAsk />
    ) : location.hash === '#compagna' && window.lume ? (
      <TalkBall />
    ) : (
      <Root />
    )}
  </StrictMode>
)
