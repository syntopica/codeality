/**
 * The tag names of the public codeality repository, read with
 * `git ls-remote` (no token, no API rate limit). cargo-baseline and
 * codeality-swift are released only as tags, so this is their registry.
 */
export async function listCodealityTags({ exec, timeoutMs }) {
  const { stdout } = await exec(
    'git',
    ['ls-remote', '--tags', 'https://github.com/syntopica/codeality'],
    { timeout: timeoutMs },
  )
  const tags = new Set()
  for (const line of stdout.split('\n')) {
    const match = /\trefs\/tags\/(.+?)(?:\^\{\})?$/.exec(line)
    if (match) tags.add(match[1])
  }
  return [...tags]
}
