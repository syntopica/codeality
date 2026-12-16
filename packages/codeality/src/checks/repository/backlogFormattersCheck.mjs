import { access } from 'node:fs/promises'
import { resolve } from 'node:path'

import { readProjectFile } from '../../config/readProjectFile.mjs'

// `todo`, `todo/`, `todo/**`, or only the task files: `todo/open/*.json`.
const IGNORES_TASKS = /^\/?(?:\*\*\/)?todo(?:\/(?:\*\*?|open(?:\/\S*)?)?)?\s*$/m

/**
 * tadu writes the layout of its task files itself, and `tadu doctor` rejects
 * a reformatted one, so Prettier has to leave `todo/` alone.
 */
export const backlogFormattersCheck = {
  id: 'backlog:formatters',
  ecosystem: 'repo',
  scope: 'repository',
  description:
    'A repository with a tadu backlog and Prettier lists todo/ in .prettierignore.',
  applies: (ctx) => ctx.adopted !== false,
  async inspect(ctx) {
    const root = ctx.repo.root
    try {
      // `todo` may link to a backlog kept in another repository.
      await access(resolve(root, 'todo/tadu.json'))
    } catch {
      return []
    }
    const manifest = await readProjectFile(root, 'package.json')
    if (!/"prettier"|@syntopica\/prettier-config/.test(manifest ?? '')) {
      return []
    }
    const ignored = await readProjectFile(root, '.prettierignore')
    if (IGNORES_TASKS.test(ignored ?? '')) return []
    return [
      {
        id: 'backlog:formatters',
        subject: 'prettier',
        level: 'warn',
        actual:
          ignored === null ? 'no .prettierignore' : 'todo/ is not ignored',
        expected: 'todo/ in .prettierignore',
        evidence: [{ path: '.prettierignore', line: null }],
        detail: 'Add a `todo/` line to .prettierignore.',
      },
    ]
  },
}
