// The screens the photo tour opens (photos.spec.ts). A new screen gets its line here, so the next
// tour photographs it too.
import type { Page } from '@playwright/test'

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
  await page.getByRole('button', { name: 'Automazioni' }).first().click()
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

/** In the window, at 1000 px. */
export const WINDOW_SCENES: Scene[] = [
  { name: 'chat', open: async () => {} },
  { name: 'impostazioni', open: (page) => settings(page) },
  { name: 'impostazioni-modello', open: (page) => settings(page, 'Modello') },
  { name: 'automazioni', open: automations },
  {
    name: 'automazione-nuova',
    open: async (page) => {
      await automations(page)
      await page.getByRole('dialog').getByRole('button', { name: 'Accendine una nuova' }).click()
    }
  }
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
  }
]
