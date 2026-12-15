import { compareSemver } from './compareSemver.mjs'
import { fetchJson } from './fetchJson.mjs'

/**
 * The newest final release of a PyPI project: prereleases (`rc`, `a`, `b`,
 * `dev`) and releases whose every file is yanked are skipped, so the answer
 * is what `uv lock --upgrade-package` would pick.
 */
export async function fetchPypiLatest(name, options) {
  const document = await fetchJson(
    `https://pypi.org/pypi/${name}/json`,
    options,
  )
  const finals = Object.entries(document.releases ?? {})
    .filter(([version]) => /^\d+(?:\.\d+)*$/.test(version))
    .filter(([, files]) => files.length && files.some((file) => !file.yanked))
    .map(([version]) => version)
    .sort(compareSemver)
  if (!finals.length)
    throw new Error(`pypi.org has no final release of ${name}`)
  return finals.at(-1)
}
