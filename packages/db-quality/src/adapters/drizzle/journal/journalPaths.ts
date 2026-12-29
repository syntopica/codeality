import type { CommandRunner } from '@/tools/CommandRunner.js'

/** The Drizzle journals under the root, tracked or new; none without git. */
export const journalPaths = (runner: CommandRunner, root: string): string[] => {
  const result = runner(
    'git',
    [
      'ls-files',
      '-z',
      '--cached',
      '--others',
      '--exclude-standard',
      '--',
      ':(glob)**/meta/_journal.json',
    ],
    { cwd: root, systemPathOnly: true },
  )
  return result.status === 0
    ? result.stdout
        .split('\0')
        .filter((path) => path.endsWith('meta/_journal.json'))
    : []
}
