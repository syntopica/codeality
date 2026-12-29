import { readProjectFile } from '../config/readProjectFile.mjs'
import { missingLefthookScripts } from '../hooks/missingLefthookScripts.mjs'
import { PRE_PUSH_SECRET_HOOK } from '../hooks/prePushSecretHook.mjs'
import { PRE_PUSH_SECRET_SCAN } from '../hooks/prePushSecretScan.mjs'
import { PRE_PUSH_SECRET_SCRIPT_PATH } from '../hooks/prePushSecretScriptPath.mjs'
import { readHookState } from '../hooks/readHookState.mjs'
import { readLefthookConfig } from '../hooks/readLefthookConfig.mjs'
import { redirectedHooksPath } from '../hooks/redirectedHooksPath.mjs'
import { findPackageManager } from './findPackageManager.mjs'
import { planScriptScan } from './planScriptScan.mjs'
import { planSecretScript } from './planSecretScript.mjs'

const EXEC = {
  pnpm: 'pnpm exec',
  npm: 'npx --no --',
  yarn: 'yarn exec',
  bun: 'bunx',
}

/**
 * A hook that is wired but not installed in this clone is installed through
 * lefthook, the manager the baseline ships. The full-history secret scan the
 * baseline used to write becomes the ranged one, and the scan it wrote under
 * `commands:` moves to a script, which is written again when only its entry was
 * committed. A commit-msg or pre-push hook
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
  if (finding.subject === 'pre-push:skippable') {
    return planScriptScan(ctx, lefthook, base)
  }
  if (finding.subject === 'pre-push:script') {
    // The entry the baseline writes, committed without its file.
    const entry = lefthook.config['pre-push']?.scripts?.['secrets.sh']
    const missing = await missingLefthookScripts(root, 'pre-push', lefthook)
    if (!entry || !missing.includes(PRE_PUSH_SECRET_SCRIPT_PATH)) return null
    const script = await planSecretScript(ctx, lefthook, base)
    return script && [script]
  }
  if (finding.subject.endsWith(':script')) return null
  if (finding.subject === 'pre-push:range') {
    const moved = await planScriptScan(ctx, lefthook, base)
    if (moved) return moved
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
    'commit-msg':
      exec &&
      `commit-msg:\n  commands:\n    commitlint:\n      run: ${exec} commitlint --edit {1}\n`,
    'pre-push': PRE_PUSH_SECRET_HOOK,
  }
  if (!blocks[hook]) return null
  const script =
    hook === 'pre-push' && (await planSecretScript(ctx, lefthook, base))
  if (hook === 'pre-push' && !script) return null
  return [
    ...(script ? [script] : []),
    {
      ...base,
      kind: 'file',
      path: 'lefthook.yml',
      edit: { type: 'append', content: blocks[hook] },
    },
    install,
  ]
}
