// Drives the window of the test copy (`npm run prova -- --debug 9335`) through the Chrome DevTools Protocol.
// No dependencies: it uses the WebSocket that comes with Node.
//
//   node scripts/cdp.mjs eval "document.title"
//   node scripts/cdp.mjs shot out.png [width height]   (a photo; the size is set only for the shot)
//   node scripts/cdp.mjs measure ".btn"                (box, font size and colour of each match)
//   node scripts/cdp.mjs reload
//
// Add `--port 9336` anywhere to use another port. Only ever talks to 127.0.0.1.
import { writeFileSync } from 'node:fs'

const args = process.argv.slice(2)
const portAt = args.indexOf('--port')
const port = portAt >= 0 ? Number(args.splice(portAt, 2)[1]) : 9335
const [command, ...rest] = args

/**
 * Opens the first page of the copy and returns a function that sends one command.
 *
 * @returns `send(method, params)` and `close()`
 */
async function connect() {
  const pages = await (await fetch(`http://127.0.0.1:${port}/json`)).json()
  const page = pages.find((item) => item.type === 'page' && item.webSocketDebuggerUrl)
  if (!page) throw new Error(`No page on port ${port}: start the copy with --debug ${port}.`)
  const socket = new WebSocket(page.webSocketDebuggerUrl)
  await new Promise((resolve, reject) => {
    socket.onopen = resolve
    socket.onerror = () => reject(new Error('Cannot open the DevTools socket.'))
  })
  let next = 0
  const waiting = new Map()
  socket.onmessage = (event) => {
    const message = JSON.parse(String(event.data))
    const done = waiting.get(message.id)
    if (!done) return
    waiting.delete(message.id)
    if (message.error) done.reject(new Error(message.error.message))
    else done.resolve(message.result)
  }
  const send = (method, params = {}) =>
    new Promise((resolve, reject) => {
      const id = ++next
      waiting.set(id, { resolve, reject })
      socket.send(JSON.stringify({ id, method, params }))
    })
  return { send, close: () => socket.close() }
}

/**
 * Runs an expression in the page.
 *
 * @param send - the sender from `connect`
 * @param expression - JavaScript; a promise is awaited
 * @returns the value, as plain data
 */
async function evaluate(send, expression) {
  const { result, exceptionDetails } = await send('Runtime.evaluate', {
    expression,
    awaitPromise: true,
    returnByValue: true
  })
  if (exceptionDetails) throw new Error(exceptionDetails.exception?.description || exceptionDetails.text)
  return result.value
}

/** The page code of `measure`: where each match is and how it is drawn. */
const MEASURE = (selector) => `[...document.querySelectorAll(${JSON.stringify(selector)})].map((el) => {
  const box = el.getBoundingClientRect()
  const style = getComputedStyle(el)
  return {
    text: (el.getAttribute('aria-label') || el.textContent || '').trim().slice(0, 40),
    x: Math.round(box.x), y: Math.round(box.y), width: Math.round(box.width), height: Math.round(box.height),
    fontSize: style.fontSize, color: style.color, opacity: style.opacity
  }
})`

const connection = await connect()
const { send } = connection
try {
  if (command === 'eval') {
    console.log(JSON.stringify(await evaluate(send, rest.join(' ')), null, 2))
  } else if (command === 'measure') {
    console.log(JSON.stringify(await evaluate(send, MEASURE(rest[0])), null, 2))
  } else if (command === 'reload') {
    await send('Page.reload')
    console.log('Reloaded.')
  } else if (command === 'shot') {
    const [file, width, height] = rest
    if (!file) throw new Error('Usage: shot <file.png> [width height]')
    if (width && height) {
      await send('Emulation.setDeviceMetricsOverride', {
        width: +width,
        height: +height,
        deviceScaleFactor: 1,
        mobile: false
      })
    }
    const { data } = await send('Page.captureScreenshot', { format: 'png' })
    if (width && height) await send('Emulation.clearDeviceMetricsOverride')
    writeFileSync(file, Buffer.from(data, 'base64'))
    console.log(`Saved ${file}`)
  } else {
    console.log('Usage: node scripts/cdp.mjs [--port 9335] eval <js> | measure <selector> | shot <file> [w h] | reload')
    process.exitCode = 1
  }
} finally {
  connection.close()
}
