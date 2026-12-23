import { execFile } from 'node:child_process'
import { basename } from 'node:path'
import { promisify } from 'node:util'

import { compareSemver } from './compareSemver.mjs'
import { fetchActionTag } from './fetchActionTag.mjs'
import { fetchGoLatest } from './fetchGoLatest.mjs'
import { fetchNpmLatest } from './fetchNpmLatest.mjs'
import { fetchPubLatest } from './fetchPubLatest.mjs'
import { fetchPypiLatest } from './fetchPypiLatest.mjs'
import { listCodealityTags } from './listCodealityTags.mjs'

/**
 * A lookup of the newest release of a baseline tool, one network call per
 * `(ecosystem, name)` per run. Each request has `timeoutMs` and one retry;
 * after that, and always when `offline`, the answer is the bundled catalog's
 * version with `status: 'unknown'` - never a pass. A registry that times out
 * or fails is skipped for the rest of the run, so an outage costs one
 * timeout per registry, not one per package. Tags for cargo-baseline
 * and codeality-swift come from one `git ls-remote` shared by both. A GitHub
 * action (`action`, `owner/repo@tag`) answers with the release and `commit`
 * of that tag. The third argument leaves out npm releases younger than that many minutes.
 */
export function createVersionLookup({
  offline,
  fetch = globalThis.fetch,
  exec = promisify(execFile),
  catalogs,
  timeoutMs = 5000,
}) {
  const cache = new Map()
  const down = new Map()
  let tags = null
  const options = { fetch, timeoutMs }
  const fromTags = (prefix) => async () => {
    // One ls-remote for every tag-released tool; a failure is not cached,
    // so the retry asks again.
    tags ??= listCodealityTags({ exec, timeoutMs })
    let names
    try {
      names = await tags
    } catch (error) {
      tags = null
      error.transient = true
      throw error
    }
    const versions = names
      .filter((tag) => tag.startsWith(prefix))
      .map((tag) => tag.slice(prefix.length))
      .filter((version) => /^\d+\.\d+\.\d+$/.test(version))
      .sort(compareSemver)
    if (!versions.length) throw new Error(`no ${prefix}* tag`)
    return versions.at(-1)
  }
  const sources = {
    npm: (name, minimumAge) => () =>
      fetchNpmLatest(name, { ...options, minimumAge }),
    python: (name) => () => fetchPypiLatest(name, options),
    dart: (name) => () => fetchPubLatest(name, options),
    go: (name) => () => fetchGoLatest(name, options),
    rust: (name) => fromTags(`${name}-v`),
    swift: (name) => fromTags(`${name}-v`),
    action: (name) => () => fetchActionTag(name, { exec, timeoutMs }),
  }
  const catalogVersion = (ecosystem, name) => {
    const catalog = catalogs?.[ecosystem] ?? {}
    const pinned = catalog[name] ?? catalog[basename(name)] ?? null
    return pinned == null ? null : pinned.replace(/^[\^~>=<\s]+/, '')
  }
  const resolve = async (ecosystem, name, minimumAge) => {
    const fallback = (reason) => ({
      version: catalogVersion(ecosystem, name),
      source: 'catalog',
      status: 'unknown',
      reason,
    })
    if (offline) return fallback('offline')
    // A registry that timed out or failed once in this run is not asked
    // again: every later lookup would wait out the same timeout.
    if (down.has(ecosystem)) return fallback(down.get(ecosystem))
    const source = sources[ecosystem]
    if (!source) return fallback(`no registry for ${ecosystem}`)
    const attempt = source(name, minimumAge)
    let lastError
    for (let tries = 0; tries < 2; tries += 1) {
      try {
        const found = await attempt()
        return {
          ...(typeof found === 'string' ? { version: found } : found),
          source: 'registry',
          status: 'ok',
        }
      } catch (error) {
        lastError = error
      }
    }
    const reason = String(lastError?.message ?? lastError)
    if (lastError?.transient) down.set(ecosystem, reason)
    return fallback(reason)
  }
  return (ecosystem, name, minimumAge = 0) => {
    const key = `${ecosystem}\u0000${name}\u0000${minimumAge}`
    if (!cache.has(key)) cache.set(key, resolve(ecosystem, name, minimumAge))
    return cache.get(key)
  }
}
