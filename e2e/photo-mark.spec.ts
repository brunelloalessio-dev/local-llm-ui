// Marks on a photo before it is sent: a circle, and a cover whose black is in the picture that goes to the model.
import { expect, test } from './app'

test('a photo is marked and covered, and only the new picture is sent', async ({ fioca }) => {
  const { window, ollama } = fioca
  await expect(window.locator('#messaggio')).toBeEnabled()
  // A white photo, made in the page.
  const png = await window.evaluate(() => {
    const page = globalThis as unknown as { document: { createElement: (name: 'canvas') => HTMLCanvasElement } }
    const canvas = page.document.createElement('canvas')
    canvas.width = 800
    canvas.height = 600
    const context = canvas.getContext('2d')!
    context.fillStyle = 'white'
    context.fillRect(0, 0, 800, 600)
    return canvas.toDataURL('image/png').split(',')[1]
  })
  await window.getByRole('button', { name: 'Allega' }).click()
  const chooser = window.waitForEvent('filechooser')
  await window.getByRole('menuitem', { name: 'Foto', exact: true }).click()
  await (await chooser).setFiles({ name: 'foto.png', mimeType: 'image/png', buffer: Buffer.from(png, 'base64') })
  await window.getByRole('button', { name: 'Segna sulla foto' }).click()
  const area = window.getByRole('img', { name: /La foto/ })
  const box = (await area.boundingBox())!
  /** Drags between two points, in parts of the photo. */
  const drag = async (from: [number, number], to: [number, number]) => {
    await window.mouse.move(box.x + from[0] * box.width, box.y + from[1] * box.height)
    await window.mouse.down()
    await window.mouse.move(box.x + to[0] * box.width, box.y + to[1] * box.height, { steps: 4 })
    await window.mouse.up()
  }
  await drag([0.6, 0.6], [0.9, 0.9])
  await window.getByRole('button', { name: 'Freccia' }).click()
  await drag([0.3, 0.9], [0.55, 0.7])
  await window.getByRole('button', { name: 'Copri' }).click()
  await drag([0.1, 0.1], [0.4, 0.4])
  await drag([0.5, 0.1], [0.6, 0.2])
  await window.getByRole('button', { name: 'Annulla l’ultimo segno' }).click()
  if (process.env.SHOT) await window.screenshot({ path: `${process.env.SHOT}/photo-mark.png` })
  await window.getByRole('button', { name: 'Fatto' }).click()
  await expect(window.locator('#messaggio')).toHaveValue('Guarda il punto segnato in rosso: ')
  if (process.env.SHOT) await window.screenshot({ path: `${process.env.SHOT}/photo-attached.png` })

  /** The colour of the attached photo at a point, in parts of it. */
  const colours = await window.getByAltText('Foto allegata').evaluate(
    (item, points) => {
      const image = item as unknown as HTMLImageElement
      const canvas = image.ownerDocument.createElement('canvas')
      canvas.width = image.naturalWidth
      canvas.height = image.naturalHeight
      const context = canvas.getContext('2d')!
      context.drawImage(image, 0, 0)
      return points.map(([x, y]) =>
        Array.from(context.getImageData(x * canvas.width, y * canvas.height, 1, 1).data.slice(0, 3))
      )
    },
    [
      [0.25, 0.25],
      [0.55, 0.15],
      [0.6, 0.75]
    ]
  )
  const [covered, takenBack, circle] = colours
  expect(Math.max(...covered)).toBeLessThan(20)
  expect(Math.min(...takenBack)).toBeGreaterThan(235)
  expect(circle[0]).toBeGreaterThan(180)
  expect(circle[1]).toBeLessThan(110)
  ollama.replies.push('È un cerchio.')
  await window.getByRole('button', { name: 'Invia' }).click()
  await expect(window.getByText('È un cerchio.')).toBeVisible()
})
