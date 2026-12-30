import { highestReleaseTag } from '../packages/codeality/src/versions/highestReleaseTag.mjs'

/**
 * The pinned actions of `files` (`{ path, text }`) that need attention, as
 * `{ name, version, commit, paths, moved }`. `paths` are the files whose commit
 * is not the one of the highest release (`version` at `commit`). `moved` are
 * the pins, `path: tag`, whose noted exact version is now at another commit or
 * gone: that is what a hijacked action looks like. A major tag (`v7`) moves on
 * purpose, so it is not compared.
 *
 * `tags(name)` gives the action's tags as a map to commits, asked for once per
 * action. A lookup that fails rejects: an unread release is not a current pin.
 * `skip` names the actions that publish no release.
 */
export async function listStalePins(files, { tags, skip = [] }) {
  const pins = files.flatMap(({ path, text }) =>
    [
      ...text.matchAll(
        // The version is noted in a comment, or in the `tag` of actionPins.mjs.
        // Text inside a URL, such as a `git+https://` requirement, is no action.
        /(?<![\w./-])([\w.-]+\/[\w.-]+)(?:\/[\w./-]+)?@([0-9a-f]{40})\b(?:['"]?(?:\s*#\s*|,\s*tag: ')(v?\d[\w.-]*))?/g,
      ),
    ].map(([, name, commit, noted]) => ({ name, commit, noted, path })),
  )
  const names = [...new Set(pins.map(({ name }) => name))]
    .filter((name) => !skip.includes(name))
    .sort()
  const checked = await Promise.all(
    names.map(async (name) => {
      const commits = await tags(name)
      const version = highestReleaseTag([...commits.keys()])
      if (!version) throw new Error(`${name} has no release tag`)
      const own = pins.filter((pin) => pin.name === name)
      const unique = (list) => [...new Set(list)].sort()
      return {
        name,
        version,
        commit: commits.get(version),
        paths: unique(
          own
            .filter((pin) => pin.commit !== commits.get(version))
            .map(({ path }) => path),
        ),
        moved: unique(
          own
            .filter(
              ({ noted, commit }) =>
                /^v?\d+\.\d+\.\d+/.test(noted ?? '') &&
                (commits.get(noted) ?? commits.get(`v${noted}`)) !== commit,
            )
            .map(({ path, noted }) => `${path}: ${noted}`),
        ),
      }
    }),
  )
  return checked.filter(({ paths, moved }) => paths.length || moved.length)
}
