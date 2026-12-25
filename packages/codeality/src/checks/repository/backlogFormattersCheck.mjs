import { readProjectFile } from '../../config/readProjectFile.mjs'
import { taduFolder } from '../../scaffold/taduFolder.mjs'

// For each folder a backlog can be in (`todo` before `tadu migrate`): the folder,
// `folder/`, `folder/**`, or only the task files: `folder/open/*.json`.
const IGNORES_TASKS = {
  '.tadu': /^\/?(?:\*\*\/)?\.tadu(?:\/(?:\*\*?|open(?:\/\S*)?)?)?\s*$/m,
  todo: /^\/?(?:\*\*\/)?todo(?:\/(?:\*\*?|open(?:\/\S*)?)?)?\s*$/m,
}

/**
 * tadu writes the layout of its task files itself, and `tadu doctor` rejects
 * a reformatted one, so Prettier has to leave them alone.
 */
export const backlogFormattersCheck = {
  id: 'backlog:formatters',
  ecosystem: 'repo',
  scope: 'repository',
  description:
    'A repository with a tadu backlog and Prettier lists its folder in .prettierignore.',
  applies: (ctx) => ctx.adopted !== false,
  async inspect(ctx) {
    const root = ctx.repo.root
    const folder = await taduFolder(root)
    if (folder === null) return []
    const manifest = await readProjectFile(root, 'package.json')
    if (!/"prettier"|@syntopica\/prettier-config/.test(manifest ?? '')) {
      return []
    }
    const ignored = await readProjectFile(root, '.prettierignore')
    if (IGNORES_TASKS[folder].test(ignored ?? '')) return []
    return [
      {
        id: 'backlog:formatters',
        subject: 'prettier',
        level: 'warn',
        actual:
          ignored === null ? 'no .prettierignore' : `${folder}/ is not ignored`,
        expected: `${folder}/ in .prettierignore`,
        evidence: [{ path: '.prettierignore', line: null }],
        detail: `Add a \`${folder}/\` line to .prettierignore.`,
      },
    ]
  },
}
