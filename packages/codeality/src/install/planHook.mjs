import { readProjectFile } from '../config/readProjectFile.mjs'
import { PRE_PUSH_SECRET_SCAN } from '../hooks/prePushSecretScan.mjs'
import { readHookState } from '../hooks/readHookState.mjs'
import { readLefthookConfig } from '../hooks/readLefthookConfig.mjs'
import { redirectedHooksPath } from '../hooks/redirectedHooksPath.mjs'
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
 * custom dispatcher, another manager), is left alone and stays reported. So
 * is every hook where `core.hooksPath` is set: `lefthook install` fails there.
 */
export async function planHook(ctx, finding) {
  const root = ctx.repo.root
  const lefthook = await readLefthookConfig(root)
  if (!lefthook || finding.status === 'unknown') return null
  if (finding.subject === 'cargo-baseline') return null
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
  if (redirectedHooksPath(root, await readHookState(root)) !== null) return null
  if (finding.severity === 'warn') return [install]

  const hook = finding.subject
  // Present in any form, `skip: true` included, is the project's own.
  if (
    lefthook.path !== 'lefthook.yml' ||
    Object.hasOwn(lefthook.config, hook)
  ) {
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
