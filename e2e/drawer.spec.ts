// The phone menu follows the finger, and a quick flick is enough to open or close it.
import { expect, test } from './app'

test('a slow drag or a quick flick moves the menu, and a tap on the chat closes it', async ({ fioca }) => {
  const { window } = fioca
  await window.setViewportSize({ width: 390, height: 760 })
  await expect(window.getByText('Una lente raccoglie')).toBeVisible()

  /** A swipe made of touch events over the chat, from one x to another in a given time. */
  const swipe = (from: number, to: number, ms: number) =>
    window.evaluate(
      async ({ from, to, ms }) => {
        const target = document.querySelector('.phone-scroll')!
        const send = (type: string, x: number) => {
          const touch = new Touch({ identifier: 1, target, clientX: x, clientY: 300 })
          const touches = type === 'touchend' ? [] : [touch]
          const init = { bubbles: true, cancelable: true, touches, changedTouches: [touch] }
          target.dispatchEvent(new TouchEvent(type, init))
        }
        send('touchstart', from)
        for (let step = 1; step <= 6; step++) {
          await new Promise((done) => setTimeout(done, ms / 6))
          send('touchmove', from + ((to - from) * step) / 6)
        }
        send('touchend', to)
      },
      { from, to, ms }
    )
  const shell = window.locator('.phone-shell')

  await swipe(80, 160, 90)
  await expect(shell).toHaveAttribute('data-menu', 'open')
  await swipe(300, 230, 90)
  await expect(shell).toHaveAttribute('data-menu', 'closed')
  // Slow and short: it goes back where it was.
  await swipe(60, 140, 900)
  await expect(shell).toHaveAttribute('data-menu', 'closed')
  await swipe(40, 260, 900)
  await expect(shell).toHaveAttribute('data-menu', 'open')
  await window.getByRole('button', { name: 'Chiudi conversazioni' }).click({ position: { x: 20, y: 200 } })
  await expect(shell).toHaveAttribute('data-menu', 'closed')
})
