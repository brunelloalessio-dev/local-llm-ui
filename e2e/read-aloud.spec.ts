// «Leggi» under an answer: without Piper the window reads with the voice of the system, and the
// button turns into «Stop». The voice here is a stand-in, so a run makes no sound.
import { expect, test } from './app'

test('«Leggi» reads the answer with the system voice and becomes «Stop» until stopped', async ({ fioca }) => {
  const { window } = fioca
  await window.addInitScript(() => {
    /** What the stand-in was asked to say, for the test to look at. */
    const said: string[] = []
    let speaking = false
    const voice = {
      get speaking() {
        return speaking
      },
      pending: false,
      paused: false,
      getVoices: () => [],
      speak: (utterance: SpeechSynthesisUtterance) => {
        said.push(utterance.text)
        speaking = true
      },
      cancel: () => {
        speaking = false
      },
      pause: () => {},
      resume: () => {}
    }
    Object.defineProperty(window, 'speechSynthesis', { value: voice, configurable: true })
    Object.defineProperty(window, 'saidAloud', { value: said })
  })
  await window.reload()
  await expect(window.locator('#messaggio')).toBeEnabled()

  await window.getByRole('button', { name: 'Leggi', exact: true }).click()
  const stop = window.getByRole('button', { name: 'Stop', exact: true })
  await expect(stop).toBeVisible()
  expect(await window.evaluate(() => (window as unknown as { saidAloud: string[] }).saidAloud)).toEqual([
    'Una lente raccoglie la luce della lampada in un fascio.'
  ])

  await stop.click()
  await expect(window.getByRole('button', { name: 'Leggi', exact: true })).toBeVisible()
})
