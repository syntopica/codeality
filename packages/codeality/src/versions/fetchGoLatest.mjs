import { fetchJson } from './fetchJson.mjs'

/**
 * The latest version of a Go module from the module proxy, without its `v`.
 * Upper-case letters in the path are escaped as `!` + lower case, as the
 * proxy protocol requires.
 */
export async function fetchGoLatest(module, options) {
  const escaped = module.replace(
    /[A-Z]/g,
    (letter) => `!${letter.toLowerCase()}`,
  )
  const document = await fetchJson(
    `https://proxy.golang.org/${escaped}/@latest`,
    options,
  )
  if (!document.Version) throw new Error(`proxy.golang.org has no ${module}`)
  return document.Version.replace(/^v/, '')
}
