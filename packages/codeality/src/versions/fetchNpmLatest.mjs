import { fetchJson } from './fetchJson.mjs'

/** The `latest` dist-tag of an npm package. */
export async function fetchNpmLatest(name, options) {
  const url = `https://registry.npmjs.org/${name.replace('/', '%2F')}`
  const document = await fetchJson(url, options)
  const latest = document['dist-tags']?.latest
  if (!latest) throw new Error(`registry.npmjs.org has no latest for ${name}`)
  return latest
}
