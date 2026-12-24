/** The versions PyPI has of a package: `{ versions }`, or `{ error }`. */
export async function readPypiVersions(name) {
  try {
    const response = await fetch(`https://pypi.org/pypi/${name}/json`)
    if (response.status === 404) return { versions: new Set() }
    if (!response.ok) return { error: `HTTP ${response.status}` }
    const body = await response.json()
    return { versions: new Set(Object.keys(body.releases)) }
  } catch (err) {
    return { error: String(err.message) }
  }
}
