/**
 * How many days ago GitHub published a release, or null when the tag has no
 * release. Any other failure, a rate limit included, rejects.
 * The date is GitHub's: the date of a commit is whatever its author wrote.
 */
export async function releaseAgeDays(
  name,
  version,
  { fetch = globalThis.fetch, now = Date.now() } = {},
) {
  const response = await fetch(
    `https://api.github.com/repos/${name}/releases/tags/${version}`,
    { signal: AbortSignal.timeout(30_000) },
  )
  if (response.status === 404) return null
  if (!response.ok) {
    throw new Error(`${name} ${version}: GitHub answered ${response.status}`)
  }
  const published = Date.parse((await response.json()).published_at)
  return Number.isNaN(published) ? null : (now - published) / 86_400_000
}
