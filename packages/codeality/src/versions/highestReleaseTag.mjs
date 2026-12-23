import { compareSemver } from './compareSemver.mjs'

/** The highest stable `v1.2.3` tag of a list, or null when it has none. */
export function highestReleaseTag(tags) {
  const bare = (tag) => tag.replace(/^v/, '')
  return (
    tags
      .filter((tag) => /^v?\d+\.\d+\.\d+$/.test(tag))
      .sort((left, right) => compareSemver(bare(left), bare(right)))
      .at(-1) ?? null
  )
}
