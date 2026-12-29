import { readProjectFile } from '../config/readProjectFile.mjs'
import { PRE_PUSH_SECRET_HOOK } from '../hooks/prePushSecretHook.mjs'
import { PRE_PUSH_SECRET_SCAN } from '../hooks/prePushSecretScan.mjs'
import { planSecretScript } from './planSecretScript.mjs'

// The scans the baseline has written under `commands:`.
const WRITTEN = [
  PRE_PUSH_SECRET_SCAN,
  'gitleaks git --no-banner --redact --log-opts="HEAD --branches --not --remotes=origin"',
  'gitleaks detect --no-banner --redact',
]

/**
 * Moves the pre-push scan the baseline wrote under `commands:` to the script.
 * Only that exact block: a pre-push hook with anything else is the project's
 * own, and stays reported. Null when there is nothing to move.
 */
export async function planScriptScan(ctx, lefthook, base) {
  if (lefthook.path !== 'lefthook.yml') return null
  const text = (await readProjectFile(ctx.repo.root, 'lefthook.yml')) ?? ''
  const hook = JSON.stringify(lefthook.config['pre-push'])
  for (const run of WRITTEN) {
    const block = `pre-push:\n  commands:\n    secrets:\n      run: ${run}\n`
    // `text` and the config are read before any edit, so two findings of one
    // plan give the same operations.
    if (hook !== JSON.stringify({ commands: { secrets: { run } } })) continue
    if (!text.includes(block)) continue
    const script = await planSecretScript(ctx, lefthook, base)
    return (
      script && [
        script,
        {
          ...base,
          kind: 'file',
          path: 'lefthook.yml',
          edit: { type: 'replace', pairs: [[block, PRE_PUSH_SECRET_HOOK]] },
        },
      ]
    )
  }
  return null
}
