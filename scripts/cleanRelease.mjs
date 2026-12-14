// Removes the old installers from `release/`, keeping the newest two versions (the folders of the
// built app stay: `npm run installa` and `npm run dist` reuse them). Every version is on GitHub.
import { readdirSync, rmSync, statSync } from 'node:fs'
import { join } from 'node:path'

const KEEP = 2
const folder = join(import.meta.dirname, '..', 'release')

/**
 * Compares two "x.y.z" versions.
 *
 * @param {string} a - first version
 * @param {string} b - second version
 * @returns {number} negative, zero or positive, as for `sort`
 */
function byVersion(a, b) {
  const [x, y] = [a, b].map((v) => v.split('.').map(Number))
  return x[0] - y[0] || x[1] - y[1] || x[2] - y[2]
}

const files = readdirSync(folder).filter((name) => /^Fioca-\d+\.\d+\.\d+-.*\.(dmg|exe)(\.blockmap)?$/.test(name))
const versions = [...new Set(files.map((name) => name.match(/^Fioca-(\d+\.\d+\.\d+)-/)[1]))].sort(byVersion)
const old = new Set(versions.slice(0, -KEEP))
let freed = 0
for (const name of files) {
  if (!old.has(name.match(/^Fioca-(\d+\.\d+\.\d+)-/)[1])) continue
  freed += statSync(join(folder, name)).size
  rmSync(join(folder, name))
}
console.log(
  `Removed ${old.size} old versions, freed ${(freed / 1e6).toFixed(0)} MB. Kept: ${versions.slice(-KEEP).join(', ')}.`
)
