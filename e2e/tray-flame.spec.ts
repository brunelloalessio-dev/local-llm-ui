// The menu bar flame on the Mac: it breathes while an answer is written, and it stays still with less movement.
import { expect, test } from './app'

test.skip(process.platform !== 'darwin', 'Only the Mac has the breathing flame')

/**
 * Counts the pictures the menu bar icon is given from now on.
 *
 * @param app - the running app
 */
async function countFrames(app: import('@playwright/test').ElectronApplication) {
  await app.evaluate(({ Tray }) => {
    const scope = globalThis as { trayFrames?: number }
    scope.trayFrames = 0
    const original = Tray.prototype.setImage
    Tray.prototype.setImage = function (image) {
      scope.trayFrames = (scope.trayFrames ?? 0) + 1
      return original.call(this, image)
    }
  })
  return () => app.evaluate(() => (globalThis as { trayFrames?: number }).trayFrames ?? 0)
}

/**
 * What the computer running the test says about the two things the breathing needs.
 *
 * @param app - the running app
 * @returns whether the system asks for less movement, and whether the 2x icon reads as a bitmap of the expected size
 */
function breathingNeeds(app: import('@playwright/test').ElectronApplication) {
  return app.evaluate(({ app: electronApp, nativeImage, systemPreferences }) => {
    const path = `${electronApp.getAppPath()}/build/trayTemplate@2x.png`
    const big = nativeImage.createFromPath(path)
    const size = big.getSize()
    return {
      reducedMotion: systemPreferences.getAnimationSettings().prefersReducedMotion,
      size,
      bitmap: big.isEmpty() ? 0 : big.toBitmap({ scaleFactor: 2 }).length,
      expected: size.width * 2 * size.height * 2 * 4
    }
  })
}

test('the flame breathes while an answer is written, and stays still with «Meno movimento»', async ({ fioca }) => {
  const { app, window, ollama } = fioca
  // * Printed so that a red run on another machine says which of the two is missing.
  const needs = await breathingNeeds(app)
  console.log('Menu bar flame needs:', JSON.stringify(needs))
  // ! The macOS runner on GitHub asks for less movement, so the flame would stay still by design:
  // the test answers «normal movement» for the system, and the window's own choice is tested below.
  await app.evaluate(({ systemPreferences }) => {
    const original = systemPreferences.getAnimationSettings.bind(systemPreferences)
    systemPreferences.getAnimationSettings = () => ({ ...original(), prefersReducedMotion: false })
  })
  const frames = await countFrames(app)
  const held = ollama.hold('Di giorno il faro')
  await window.locator('#messaggio').fill('E di giorno?')
  await window.locator('#messaggio').press('Enter')
  await expect(window.getByText('Di giorno il faro')).toBeVisible()
  // A step every 450 ms on a quiet machine; a loaded CI runner is slower, so wait longer and ask for fewer changes.
  await expect.poll(frames, { timeout: 20000 }).toBeGreaterThanOrEqual(2)
  await window.getByRole('button', { name: 'Interrompi' }).click()
  await expect.poll(() => held.dropped).toBe(true)
  // The still icon comes back once the answer stops: that change is not part of what is counted next.
  await window.waitForTimeout(500)

  // With less movement chosen in the window, the next answer leaves the icon as it is.
  await window.evaluate(() => (globalThis as any).lume.lessMotion(true))
  const before = await frames()
  ollama.hold('Di notte il faro')
  await window.locator('#messaggio').fill('E di notte?')
  await window.locator('#messaggio').press('Enter')
  await expect(window.getByText('Di notte il faro')).toBeVisible()
  await window.waitForTimeout(1500)
  expect(await frames()).toBe(before)
})
