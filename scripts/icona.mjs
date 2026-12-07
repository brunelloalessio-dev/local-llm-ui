import { deflateSync } from 'zlib'
import { mkdirSync, writeFileSync } from 'fs'
import { dirname, join } from 'path'
import { fileURLToPath } from 'url'

const root = join(dirname(fileURLToPath(import.meta.url)), '..')

function crc32(buf) {
  let c = ~0
  for (const b of buf) {
    c ^= b
    for (let k = 0; k < 8; k++) c = (c >>> 1) ^ (0xedb88320 & -(c & 1))
  }
  return ~c >>> 0
}

function chunk(type, data) {
  const len = Buffer.alloc(4)
  len.writeUInt32BE(data.length)
  const body = Buffer.concat([Buffer.from(type), data])
  const crc = Buffer.alloc(4)
  crc.writeUInt32BE(crc32(body))
  return Buffer.concat([len, body, crc])
}

function png(size, rgba) {
  const stride = size * 4
  const raw = Buffer.alloc((stride + 1) * size)
  for (let y = 0; y < size; y++) {
    const row = y * (stride + 1)
    raw[row] = 0
    rgba.copy(raw, row + 1, y * stride, (y + 1) * stride)
  }
  const ihdr = Buffer.alloc(13)
  ihdr.writeUInt32BE(size, 0)
  ihdr.writeUInt32BE(size, 4)
  ihdr[8] = 8
  ihdr[9] = 6
  return Buffer.concat([
    Buffer.from([137, 80, 78, 71, 13, 10, 26, 10]),
    chunk('IHDR', ihdr),
    chunk('IDAT', deflateSync(raw)),
    chunk('IEND', Buffer.alloc(0))
  ])
}

function inFlame(x, y) {
  const cx = 0.5
  const cy = 0.6
  const r = 0.22
  const dx = x - cx
  const dy = y - cy
  if (dx * dx + dy * dy <= r * r) return true
  const tipY = 0.12
  const D = cy - tipY
  const cosA = r / D
  const sinA = Math.sqrt(Math.max(0, 1 - cosA * cosA))
  const touchY = cy - r * cosA
  if (y < tipY || y > touchY) return false
  const t = (y - tipY) / (touchY - tipY)
  return Math.abs(x - cx) <= r * sinA * t
}

function inCore(x, y) {
  const dx = (x - 0.5) / 0.072
  const dy = (y - 0.63) / 0.11
  return dx * dx + dy * dy <= 1
}

function draw(size) {
  const rgba = Buffer.alloc(size * size * 4)
  const samples = size >= 256 ? 3 : 4
  const bg = [12, 12, 12]
  const flame = [244, 239, 230]
  const core = [231, 163, 58]
  for (let y = 0; y < size; y++) {
    for (let x = 0; x < size; x++) {
      let flameHit = 0
      let coreHit = 0
      const n = samples * samples
      for (let sy = 0; sy < samples; sy++) {
        for (let sx = 0; sx < samples; sx++) {
          const px = (x + (sx + 0.5) / samples) / size
          const py = (y + (sy + 0.5) / samples) / size
          if (inFlame(px, py)) flameHit++
          if (inCore(px, py)) coreHit++
        }
      }
      const f = flameHit / n
      const c = coreHit / n
      const i = (y * size + x) * 4
      const r = bg[0] * (1 - f) + flame[0] * (f - c) + core[0] * c
      const g = bg[1] * (1 - f) + flame[1] * (f - c) + core[1] * c
      const b = bg[2] * (1 - f) + flame[2] * (f - c) + core[2] * c
      rgba[i] = Math.round(r)
      rgba[i + 1] = Math.round(g)
      rgba[i + 2] = Math.round(b)
      rgba[i + 3] = 255
    }
  }
  return png(size, rgba)
}

const build = join(root, 'build')
mkdirSync(build, { recursive: true })
writeFileSync(join(build, 'icon.png'), draw(1024))
console.log('build/icon.png')
