// Copied into the profiling build by scripts/profileRenders.mjs. It is not part of the app:
// it installs the React DevTools hook before the bundle runs and counts fibers that rendered.
// The news key is set here so the "what's new" sheet does not cover the composer during the run.

const NEWS_KEY = 'lume-novita'
const NEWS_EDITION = '1.32.0'

/**
 * Display name of a fiber, when it is a component and not a DOM node.
 *
 * @param {object} fiber a React fiber
 * @returns {string} the name, or an empty string
 */
function componentName(fiber) {
  let type = fiber.type
  if (!type) return ''
  if (typeof type === 'function') return type.displayName || type.name || ''
  if (typeof type.render === 'function') return type.displayName || type.render.name || ''
  if (typeof type.type === 'function') return type.type.displayName || type.type.name || ''
  return ''
}

/**
 * Walks the tree that just committed and counts components that rendered.
 * A fiber rendered when React set the PerformedWork flag, or when the profiler
 * timer started on it: a bailed-out fiber has neither.
 *
 * @param {object | null} fiber root of the committed tree
 * @param {Record<string, number>} counts name to how many of that component rendered
 * @returns {void}
 */
function countRendered(fiber, counts) {
  while (fiber) {
    const tag = fiber.tag
    const isComponent = tag === 0 || tag === 1 || tag === 11 || tag === 14 || tag === 15
    const rendered = (fiber.flags & 1) !== 0 || fiber.actualStartTime >= 0
    if (isComponent && rendered) {
      const name = componentName(fiber) || '(anonymous)'
      counts[name] = (counts[name] || 0) + 1
    }
    if (fiber.child) countRendered(fiber.child, counts)
    fiber = fiber.sibling
  }
}

/** Commits seen so far, split by the phase the measurement script sets. */
const buckets = {
  boot: { commits: 0, byName: {} },
  stream: { commits: 0, byName: {} }
}

let phase = 'boot'

/**
 * Adds one commit to the current phase.
 *
 * @param {object} root FiberRoot passed by React, or the root fiber itself
 * @returns {void}
 */
function onCommit(root) {
  const fiber = root && root.current ? root.current : root
  if (!fiber) return
  const bucket = phase === 'stream' ? buckets.stream : buckets.boot
  const counts = {}
  countRendered(fiber, counts)
  bucket.commits += 1
  for (const [name, times] of Object.entries(counts)) {
    bucket.byName[name] = (bucket.byName[name] || 0) + times
  }
}

try {
  localStorage.setItem(NEWS_KEY, NEWS_EDITION)
} catch {
  /* the measurement still runs if storage is blocked */
}

window.__REACT_DEVTOOLS_GLOBAL_HOOK__ = {
  supportsFiber: true,
  isDisabled: false,
  renderers: new Map(),
  inject() {
    return 1
  },
  onCommitFiberRoot(_id, root) {
    try {
      onCommit(root)
    } catch {
      /* a broken counter must not break the commit */
    }
  },
  onCommitFiberUnmount() {},
  onPostCommitFiberRoot() {}
}

window.__fiocaProfile = {
  /**
   * Switches the bucket the next commits are added to.
   *
   * @param {'boot' | 'stream'} next the phase
   * @returns {void}
   */
  setPhase(next) {
    phase = next
  },
  /**
   * The counts collected so far.
   *
   * @returns {{ boot: object, stream: object }}
   */
  take() {
    return JSON.parse(JSON.stringify(buckets))
  }
}
