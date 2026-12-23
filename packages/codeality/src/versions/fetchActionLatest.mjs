import { tmpdir } from 'node:os'

import { compareSemver } from './compareSemver.mjs'

/**
 * The highest stable release tag of a GitHub action and the commit it points
 * at, as `{ version, commit }`, read with `git ls-remote` (no token, no API
 * rate limit). An annotated tag is listed twice; its `^{}` line is the commit.
 */
export async function fetchActionLatest(name, { exec, timeoutMs }) {
  const { stdout } = await exec(
    'git',
    ['ls-remote', '--tags', `https://github.com/${name}`],
    // From the temp dir, like listCodealityTags; a private or missing
    // repository fails instead of asking for a password.
    {
      timeout: timeoutMs,
      cwd: tmpdir(),
      env: { ...process.env, GIT_TERMINAL_PROMPT: '0' },
      maxBuffer: 16 * 1024 * 1024,
    },
  )
  const commits = new Map()
  for (const line of stdout.split('\n')) {
    const match =
      /^([0-9a-f]{40})\trefs\/tags\/(v?\d+\.\d+\.\d+)(\^\{\})?$/.exec(line)
    if (match && (match[3] || !commits.has(match[2]))) {
      commits.set(match[2], match[1])
    }
  }
  const bare = (tag) => tag.replace(/^v/, '')
  const version = [...commits.keys()]
    .sort((left, right) => compareSemver(bare(left), bare(right)))
    .at(-1)
  if (!version) throw new Error(`${name} has no release tag`)
  return { version, commit: commits.get(version) }
}
