import { readProjectFile } from '../config/readProjectFile.mjs'
import { PRE_PUSH_SECRET_SCAN } from '../hooks/prePushSecretScan.mjs'
import { readLefthookCommands } from '../hooks/readLefthookCommands.mjs'
import { findPackageManager } from './findPackageManager.mjs'

const EXEC = {
  pnpm: 'pnpm exec',
  npm: 'npx --no --',
  yarn: 'yarn exec',
  bun: 'bunx',
}

/**
 * A hook that is wired but not installed in this clone is installed through
 * lefthook, the manager the baseline ships. The full-history secret scan the
 * baseline used to write becomes the ranged one. A commit-msg or pre-push hook
 * that lefthook.yml does not have at all is appended to it. A hook of its
 * own that lacks the tool, and any hook of a repository without lefthook (a
 * custom dispatcher, another manager), is left alone and stays reported.
 */
export async function planHook(ctx, finding) {
  const root = ctx.repo.root
  if (!(await readLefthookCommands(root))) return null
  const base = { check: finding.id, subject: finding.subject, project: '.' }
  const install = { ...base, kind: 'command', action: 'hooks' }
  if (finding.subject === 'pre-push:range') {
    // Only the exact line the baseline wrote; any other command is the
    // project's own.
    const old = /^( +run: )gitleaks detect --no-banner --redact$/m.exec(
      (await readProjectFile(root, 'lefthook.yml')) ?? '',
    )
    if (!old) return null
    return [
      {
        ...base,
        kind: 'file',
        path: 'lefthook.yml',
        edit: {
          type: 'replace',
          pairs: [[old[0], `${old[1]}${PRE_PUSH_SECRET_SCAN}`]],
        },
      },
    ]
  }
  if (finding.severity === 'warn') return [install]

  const hook = finding.subject
  const text = await readProjectFile(root, 'lefthook.yml')
  // Present in any form, `skip: true` included, is the project's own.
  if (text === null || text.split('\n').some((l) => l.startsWith(`${hook}:`))) {
    return null
  }
  const exec = EXEC[(await findPackageManager(root, '.')).name]
  const blocks = {
    'commit-msg': exec && ['commitlint', `${exec} commitlint --edit {1}`],
    'pre-push': ['secrets', PRE_PUSH_SECRET_SCAN],
  }
  if (!blocks[hook]) return null
  const [name, run] = blocks[hook]
  return [
    {
      ...base,
      kind: 'file',
      path: 'lefthook.yml',
      edit: {
        type: 'append',
        content: `${hook}:\n  commands:\n    ${name}:\n      run: ${run}\n`,
      },
    },
    install,
  ]
}
