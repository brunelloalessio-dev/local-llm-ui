// The screens the photo tour opens (photos.spec.ts). A new screen gets its line here, so the next
// tour photographs it too.
import type { Page } from '@playwright/test'
import { openEntry } from './app'

/** A screen to photograph: its file name and how to reach it from a freshly loaded chat. */
export type Scene = { name: string; open: (page: Page) => Promise<void> }

/**
 * Opens the Settings and, if asked, one of its tabs.
 *
 * @param page Window or phone page.
 * @param tab Name of the tab, or nothing for the first one.
 */
async function settings(page: Page, tab?: string): Promise<void> {
  await page.getByRole('button', { name: 'Impostazioni' }).first().click()
  const sheet = page.locator('form.sheet-panel')
  await sheet.waitFor()
  if (tab) await sheet.getByRole('navigation').getByRole('button', { name: tab, exact: true }).click()
}

/**
 * Opens the automations sheet.
 *
 * @param page Window or phone page.
 */
async function automations(page: Page): Promise<void> {
  await openEntry(page, 'Automazioni')
  await page.getByRole('dialog').waitFor()
}

/**
 * Opens the list of chats on the phone.
 *
 * @param page Phone page.
 */
async function drawer(page: Page): Promise<void> {
  await page.getByRole('button', { name: 'Conversazioni', exact: true }).tap()
  await page.locator('.phone-drawer[aria-hidden="false"]').waitFor()
}

/**
 * Opens a seeded chat from the list.
 *
 * @param title Its title.
 * @returns how to open it on a page
 */
const chat = (title: string) => async (page: Page) => {
  await page.getByRole('button', { name: title }).first().click()
}

/** In the window, at 1000 px. */
export const WINDOW_SCENES: Scene[] = [
  { name: 'chat', open: async () => {} },
  { name: 'impostazioni', open: (page) => settings(page) },
  { name: 'impostazioni-modello', open: (page) => settings(page, 'Modello') },
  {
    name: 'impostazioni-dati',
    open: async (page) => {
      await settings(page, 'Dati')
      await page.getByText('Prove degli strumenti').scrollIntoViewIfNeeded()
    }
  },
  { name: 'automazioni', open: automations },
  {
    name: 'automazione-nuova',
    open: async (page) => {
      await automations(page)
      await page.getByRole('dialog').getByRole('button', { name: 'Accendine una nuova' }).click()
    }
  },
  {
    name: 'progetto',
    open: async (page) => {
      await page.getByRole('button', { name: 'Azioni del progetto Codice' }).click()
      await page.getByRole('menuitem', { name: 'Istruzioni' }).click()
    }
  },
  {
    name: 'automazione-mese',
    open: async (page) => {
      await automations(page)
      const sheet = page.getByRole('dialog')
      await sheet.getByRole('button', { name: 'Accendine una nuova' }).click()
      await sheet.getByRole('button', { name: 'Ogni mese' }).click()
      await sheet.getByRole('button', { name: /^Giorno del mese/ }).click()
      await page.getByRole('menuitemradio', { name: 'Il giorno 31' }).click()
      await sheet.getByRole('button', { name: /^Giorno del mese/ }).scrollIntoViewIfNeeded()
    }
  },
  {
    name: 'scarica-modello',
    open: async (page) => {
      await page.getByRole('button', { name: 'Modello' }).click()
      await page.getByRole('menuitem', { name: 'Scarica un modello…' }).click()
      await page.getByRole('dialog').waitFor()
    }
  },
  {
    name: 'impostazioni-cerca',
    open: async (page) => {
      await settings(page)
      await page.getByPlaceholder('Cerca nelle impostazioni').fill('cifratura')
    }
  },
  {
    name: 'istruzioni',
    open: (page) => openEntry(page, 'Le mie istruzioni')
  },
  {
    name: 'settimana',
    open: (page) => openEntry(page, 'Questa settimana')
  },
  { name: 'diario', open: (page) => openEntry(page, 'Diario') },
  { name: 'spese', open: (page) => openEntry(page, 'Spese e acquisti') },
  { name: 'raccolta', open: (page) => openEntry(page, 'Raccolta') },
  { name: 'stamattina', open: (page) => page.getByRole('button', { name: 'Stamattina' }).click() },
  // ! Last: opening another chat makes it the open one, also for the phone that follows.
  { name: 'evento', open: chat('Dentista') },
  { name: 'eventi', open: chat('Agenda della settimana') },
  {
    name: 'mermaid',
    open: async (page) => {
      await chat('Schema')(page)
      await page.locator('.markdown svg').first().waitFor()
    }
  },
  // The tab is remembered: nothing after this one.
  { name: 'coding', open: (page) => page.getByRole('tab', { name: 'Coding' }).click() }
]

/** On the phone page, at 390 px. */
export const PHONE_SCENES: Scene[] = [
  { name: 'chat', open: async () => {} },
  { name: 'conversazioni', open: drawer },
  {
    name: 'impostazioni',
    open: async (page) => {
      await drawer(page)
      await settings(page)
    }
  },
  {
    name: 'rapido',
    open: async (page) => {
      await page.goto(new URL('/rapido', page.url()).href)
      await page.getByPlaceholder('Scrivi o incolla qui…').fill('Una lente raccoglie la luce.')
    }
  }
]
