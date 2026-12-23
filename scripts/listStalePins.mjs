/**
 * The pinned actions of `files` (`{ path, text }`) whose commit is not the one
 * `latest(name)` resolves to (`{ version, commit }`), as `{ name, version,
 * commit, paths, moved }`. `moved` lists the files that note this same version
 * beside another commit: the tag was moved after it was pinned, which is what a
 * hijacked action looks like. Each action is asked about once. A lookup that fails
 * rejects: an unread release is not a current pin. `skip` names the actions
 * that publish no release.
 */
export async function listStalePins(files, { latest, skip = [] }) {
  const pins = files.flatMap(({ path, text }) =>
    [
      ...text.matchAll(
        /([\w.-]+\/[\w.-]+)(?:\/[\w./-]+)?@([0-9a-f]{40})\b(?:['"]?\s*#\s*(v?\d[\w.-]*))?/g,
      ),
    ].map(([, name, commit, noted]) => ({ name, commit, noted, path })),
  )
  const names = [...new Set(pins.map(({ name }) => name))]
    .filter((name) => !skip.includes(name))
    .sort()
  const checked = await Promise.all(
    names.map(async (name) => {
      const { version, commit } = await latest(name)
      const behind = pins.filter(
        (pin) => pin.name === name && pin.commit !== commit,
      )
      const pathsOf = (list) =>
        [...new Set(list.map(({ path }) => path))].sort()
      const moved = pathsOf(behind.filter(({ noted }) => noted === version))
      return { name, version, commit, paths: pathsOf(behind), moved }
    }),
  )
  return checked.filter(({ paths }) => paths.length)
}
