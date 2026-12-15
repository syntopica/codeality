import { tmpdir } from 'node:os'

/**
 * The tag names of the public codeality repository, read with
 * `git ls-remote` (no token, no API rate limit). cargo-baseline and
 * codeality-swift are released only as tags, so this is their registry.
 */
export async function listCodealityTags({ exec, timeoutMs }) {
  const { stdout } = await exec(
    'git',
    ['ls-remote', '--tags', 'https://github.com/syntopica/codeality'],
    // From the temp dir: no repository's config (url.insteadOf, an ssh
    // command) can redirect or run anything.
    { timeout: timeoutMs, cwd: tmpdir() },
  )
  const tags = new Set()
  for (const line of stdout.split('\n')) {
    const match = /\trefs\/tags\/(.+?)(?:\^\{\})?$/.exec(line)
    if (match) tags.add(match[1])
  }
  return [...tags]
}
