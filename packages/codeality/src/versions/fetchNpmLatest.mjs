import { compareSemver } from './compareSemver.mjs'
import { fetchJson } from './fetchJson.mjs'

/**
 * The newest release of an npm package that is at least `minimumAge` minutes
 * old, never past the `latest` dist-tag. pnpm refuses younger ones, so
 * naming one would ask for an update that cannot be made. When nothing is old
 * enough, or the registry gives no dates, it is `latest` itself.
 */
export async function fetchNpmLatest(
  name,
  { minimumAge = 0, now = Date.now(), ...options },
) {
  const url = `https://registry.npmjs.org/${name.replace('/', '%2F')}`
  const document = await fetchJson(url, options)
  const latest = document['dist-tags']?.latest
  if (!latest) throw new Error(`registry.npmjs.org has no latest for ${name}`)
  const oldEnough = Object.entries(document.time ?? {})
    .filter(
      ([version, date]) =>
        /^\d+\.\d+\.\d+$/.test(version) &&
        compareSemver(version, latest) <= 0 &&
        now - Date.parse(date) >= minimumAge * 60_000,
    )
    .map(([version]) => version)
    .sort(compareSemver)
  return oldEnough.at(-1) ?? latest
}
