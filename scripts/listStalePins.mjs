/**
 * The pinned actions of `files` (`{ path, text }`) whose commit is not the one
 * `latest(name)` resolves to (`{ version, commit }`), as `{ name, version,
 * commit, paths }`. Each action is asked about once. A lookup that fails
 * rejects: an unread release is not a current pin. `skip` names the actions
 * that publish no release.
 */
export async function listStalePins(files, { latest, skip = [] }) {
  const pins = files.flatMap(({ path, text }) =>
    [
      ...text.matchAll(/([\w.-]+\/[\w.-]+)(?:\/[\w./-]+)?@([0-9a-f]{40})\b/g),
    ].map(([, name, commit]) => ({ name, commit, path })),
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
      const paths = [...new Set(behind.map(({ path }) => path))].sort()
      return { name, version, commit, paths }
    }),
  )
  return checked.filter(({ paths }) => paths.length)
}
