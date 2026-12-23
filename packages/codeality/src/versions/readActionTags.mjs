import { tmpdir } from 'node:os'

/**
 * Every tag of a GitHub action and the commit it points at, read with
 * `git ls-remote` (no token, no API rate limit). An annotated tag is listed
 * twice; its `^{}` line is the commit.
 */
export async function readActionTags(repository, { exec, timeoutMs }) {
  const { stdout } = await exec(
    'git',
    ['ls-remote', '--tags', `https://github.com/${repository}`],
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
    const [commit, ref] = line.split('\trefs/tags/')
    if (!ref) continue
    const tag = ref.replace(/\^\{\}$/, '')
    if (tag !== ref || !commits.has(tag)) commits.set(tag, commit)
  }
  return commits
}
