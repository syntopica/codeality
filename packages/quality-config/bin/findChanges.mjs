import { compareVersions } from './compareVersions.mjs'
import { parseChangelog } from './parseChangelog.mjs'
import { sectionsBetween } from './sectionsBetween.mjs'

const REPOSITORY = 'https://github.com/syntopica/codeality/blob/main'

// The installed packages that moved forward since `stamp` was written, each
// with the changelog sections it passed. A package absent from the stamp is
// new, not upgraded, and a downgrade has nothing to announce.
export function findChanges(installed, stamp) {
  return installed.flatMap(({ name, version, changelog, directory }) => {
    const from = stamp[name]
    if (!from || compareVersions(version, from) <= 0) return []
    const sections = changelog
      ? sectionsBetween(parseChangelog(changelog), from, version)
      : []
    const link = `${REPOSITORY}/${directory ?? 'packages'}/CHANGELOG.md`
    return [{ name, from, to: version, sections, link }]
  })
}
