import { skipForeach } from './skipForeach.mjs'

// Per package manager: the flags that take the next word, the ones that run the
// script in workspace members, and the ones that run it in another directory.
const MANAGERS = {
  pnpm: {
    valued: [
      '--filter',
      '-F',
      '-C',
      '--dir',
      '--workspace-concurrency',
      '--reporter',
      '--loglevel',
    ],
    members: ['-r', '--recursive', '--filter', '-F'],
    moved: ['-C', '--dir'],
  },
  npm: {
    valued: ['-w', '--workspace', '--prefix', '--loglevel'],
    members: ['-w', '-ws', '--workspace', '--workspaces'],
    moved: ['--prefix'],
  },
  yarn: { valued: ['--cwd'], members: [], moved: ['--cwd'] },
  bun: {
    valued: ['--cwd', '--filter'],
    members: ['--filter'],
    moved: ['--cwd'],
  },
}
const SCRIPT = /^[a-z][\w:-]*/

/**
 * The script a `pnpm`, `npm`, `yarn` or `bun` word at `start` runs, as a list
 * of at most one call: `root` when it is the script of this directory,
 * `members` when workspace members run theirs.
 */
export function packageManagerCall(words, start) {
  const manager = MANAGERS[words[start]]
  if (!manager) return []
  const flags = []
  let workspaces = false
  let index = start + 1
  for (; index < words.length; index++) {
    const word = words[index]
    if (word.startsWith('-')) {
      const [flag] = word.split('=')
      flags.push(flag)
      if (manager.valued.includes(flag) && !word.includes('=')) index++
    } else if (words[start] === 'yarn' && word === 'workspaces') {
      workspaces = true
      index = skipForeach(words, index + 1) - 1
    } else if (word !== 'run') break
  }
  const task = SCRIPT.exec(words[index] ?? '')?.[0]
  if (!task) return []
  // npm also reads its own flags after the script name.
  if (words[start] === 'npm') {
    const end = words.indexOf('--', index)
    for (const word of words.slice(index + 1, end < 0 ? undefined : end)) {
      if (word.startsWith('-')) flags.push(word.split('=')[0])
    }
  }
  const members =
    workspaces || flags.some((flag) => manager.members.includes(flag))
  const moved = flags.some((flag) => manager.moved.includes(flag))
  return [{ task, members, root: !members && !moved }]
}
