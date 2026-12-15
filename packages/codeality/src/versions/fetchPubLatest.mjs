import { fetchJson } from './fetchJson.mjs'

/** The latest version pub.dev reports for a Dart package. */
export async function fetchPubLatest(name, options) {
  const document = await fetchJson(
    `https://pub.dev/api/packages/${name}`,
    options,
  )
  const version = document.latest?.version
  if (!version) throw new Error(`pub.dev has no latest for ${name}`)
  return version
}
