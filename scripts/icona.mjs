// Draws the Fioca icon (a candle flame) from scratch and writes build/icon.png, icon.icns and
// icon-dock.png. Mac only: it uses sips, iconutil, codesign and swift.
import { execFileSync } from 'child_process'
import { chmodSync, copyFileSync, mkdirSync, rmSync, writeFileSync } from 'fs'
import { tmpdir } from 'os'
import { dirname, join } from 'path'
import { fileURLToPath } from 'url'
import { deflateSync } from 'zlib'

const root = join(dirname(fileURLToPath(import.meta.url)), '..')

/**
 * CRC-32 checksum, as every PNG chunk requires.
 *
 * @param {Buffer} buf Bytes to check.
 * @returns {number} Unsigned 32-bit value.
 */
function crc32(buf) {
  let c = ~0
  for (const b of buf) {
    c ^= b
    for (let k = 0; k < 8; k++) c = (c >>> 1) ^ (0xedb88320 & -(c & 1))
  }
  return ~c >>> 0
}

/**
 * One PNG chunk: length, type, data and checksum.
 *
 * @param {string} type Four letters, such as `IHDR`.
 * @param {Buffer} data Content of the chunk.
 * @returns {Buffer}
 */
function chunk(type, data) {
  const len = Buffer.alloc(4)
  len.writeUInt32BE(data.length)
  const body = Buffer.concat([Buffer.from(type), data])
  const crc = Buffer.alloc(4)
  crc.writeUInt32BE(crc32(body))
  return Buffer.concat([len, body, crc])
}

/**
 * Encodes a square picture as PNG, written by hand to avoid an image library.
 *
 * @param {number} size Side in pixels.
 * @param {Buffer} rgba `size * size * 4` bytes, row by row.
 * @returns {Buffer} The PNG file.
 */
function png(size, rgba) {
  const stride = size * 4
  const raw = Buffer.alloc((stride + 1) * size)
  for (let y = 0; y < size; y++) {
    const row = y * (stride + 1)
    // Each row starts with its filter type: 0, none.
    raw[row] = 0
    rgba.copy(raw, row + 1, y * stride, (y + 1) * stride)
  }
  const ihdr = Buffer.alloc(13)
  ihdr.writeUInt32BE(size, 0)
  ihdr.writeUInt32BE(size, 4)
  // 8 bits per channel, colour type 6 (RGBA).
  ihdr[8] = 8
  ihdr[9] = 6
  return Buffer.concat([
    Buffer.from([137, 80, 78, 71, 13, 10, 26, 10]),
    chunk('IHDR', ihdr),
    chunk('IDAT', deflateSync(raw)),
    chunk('IEND', Buffer.alloc(0))
  ])
}

/**
 * Whether a point is inside the flame: a circle plus a tip whose sides leave it as tangents.
 *
 * @param {number} x From 0 (left) to 1.
 * @param {number} y From 0 (top) to 1.
 * @returns {boolean}
 */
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

/**
 * Whether a point is inside the core, the amber ellipse within the flame.
 *
 * @param {number} x From 0 (left) to 1.
 * @param {number} y From 0 (top) to 1.
 * @returns {boolean}
 */
function inCore(x, y) {
  const dx = (x - 0.5) / 0.072
  const dy = (y - 0.63) / 0.11
  return dx * dx + dy * dy <= 1
}

/**
 * Draws the icon at one size.
 *
 * @param {number} size Side in pixels.
 * @returns {Buffer} The PNG file.
 */
function draw(size) {
  const rgba = Buffer.alloc(size * size * 4)
  // Several samples per pixel smooth the edges.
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
      // The core lies inside the flame, so the flame colour covers only the share `f - c`.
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
const master = join(build, 'icon.png')
const icns = join(build, 'icon.icns')
writeFileSync(master, draw(1024))

const iconset = join(build, 'icon.iconset')
rmSync(iconset, { recursive: true, force: true })
mkdirSync(iconset)
// The sizes macOS expects in an .icns file, each also at double density.
for (const size of [16, 32, 128, 256, 512]) {
  execFileSync('sips', ['-z', String(size), String(size), master, '--out', join(iconset, `icon_${size}x${size}.png`)])
  execFileSync('sips', [
    '-z',
    String(size * 2),
    String(size * 2),
    master,
    '--out',
    join(iconset, `icon_${size}x${size}@2x.png`)
  ])
}
execFileSync('iconutil', ['-c', 'icns', iconset, '-o', icns])
rmSync(iconset, { recursive: true, force: true })

// `setIcon` does not get the macOS mask. So a throwaway app is built with this icon and the system
// is asked for it already shaped (margin, rounded corners, shadow): that one goes in the Dock
// during development.
const bundle = join(tmpdir(), `lume-icon-${process.pid}.app`)
rmSync(bundle, { recursive: true, force: true })
mkdirSync(join(bundle, 'Contents', 'MacOS'), { recursive: true })
mkdirSync(join(bundle, 'Contents', 'Resources'), { recursive: true })
copyFileSync(icns, join(bundle, 'Contents', 'Resources', 'icon.icns'))
// The bundle needs an executable to count as an app: any one will do, it never runs.
copyFileSync('/bin/echo', join(bundle, 'Contents', 'MacOS', 'Fioca'))
chmodSync(join(bundle, 'Contents', 'MacOS', 'Fioca'), 0o755)
writeFileSync(
  join(bundle, 'Contents', 'Info.plist'),
  `<?xml version="1.0" encoding="UTF-8"?>
<!DOCTYPE plist PUBLIC "-//Apple//DTD PLIST 1.0//EN" "http://www.apple.com/DTDs/PropertyList-1.0.dtd">
<plist version="1.0">
<dict>
  <key>CFBundleIconFile</key>
  <string>icon.icns</string>
  <key>CFBundleIdentifier</key>
  <string>app.lume.icona</string>
  <key>CFBundleName</key>
  <string>Fioca</string>
  <key>CFBundlePackageType</key>
  <string>APPL</string>
  <key>CFBundleExecutable</key>
  <string>Fioca</string>
  <key>CFBundleShortVersionString</key>
  <string>1.0</string>
  <key>CFBundleVersion</key>
  <string>1</string>
</dict>
</plist>
`
)
// An ad hoc signature, with no certificate.
execFileSync('codesign', ['--force', '--sign', '-', bundle])
const dock = join(build, 'icon-dock.png')
execFileSync('swift', [join(root, 'scripts', 'dock.swift'), bundle, dock])
rmSync(bundle, { recursive: true, force: true })
console.log('build/icon.png')
console.log('build/icon.icns')
console.log('build/icon-dock.png')
