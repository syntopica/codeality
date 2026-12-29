import { join } from 'node:path'

import { findLefthookConfig } from '../../hooks/findLefthookConfig.mjs'
import { PRE_PUSH_SECRET_SCAN } from '../../hooks/prePushSecretScan.mjs'
import { PRE_PUSH_SECRET_SCRIPT_PATH } from '../../hooks/prePushSecretScriptPath.mjs'
import { readHookRuns } from '../../hooks/readHookRuns.mjs'
import { readHookState } from '../../hooks/readHookState.mjs'
import { redirectedHooksPath } from '../../hooks/redirectedHooksPath.mjs'
import { scansWholeHistory } from '../../hooks/scansWholeHistory.mjs'
import { planHook } from '../../install/planHook.mjs'
import { readManifest } from '../../scaffold/readManifest.mjs'
import { staleCargoBaseline } from './staleCargoBaseline.mjs'

/**
 * What each git hook runs: lint or format on pre-commit (any baseline
 * ecosystem's tool), commitlint on
 * commit-msg, gitleaks on pre-push - read from the lefthook config when there
 * is one, otherwise from the installed hook file itself, following package
 * scripts and lint-staged to the tool. A hook that runs none of it is a wiring
 * error of the repository, or `unknown` when part of it is in a form that is
 * not read. A declared script that does not exist is an error, since lefthook
 * then fails the hook; a wired hook missing or not executable in this clone is a local
 * installation warning. Nothing is executed.
 */
export const hooksCheck = {
  id: 'hooks',
  ecosystem: 'repo',
  scope: 'repository',
  description:
    'pre-commit runs ESLint, oxlint or Prettier; commit-msg runs commitlint where there is a package.json; pre-push runs gitleaks, on the commits origin does not have yet, where lefthook cannot skip it; and each wired hook is installed and executable, with a cargo-baseline that has the commands it runs.',
  applies: (ctx) => ctx.adopted !== false,
  plan: planHook,
  async inspect(ctx) {
    const root = ctx.repo.root
    const state = await readHookState(root)
    const config = (await findLefthookConfig(root))?.path
    const redirected = redirectedHooksPath(root, state)
    const evidence = config ? [{ path: config, line: null }] : []
    let scripts = {}
    let npm = true
    try {
      scripts = (await readManifest(root)).scripts ?? {}
    } catch {
      npm = false
    }
    const expected = {
      // The lint and format tools of every ecosystem the baseline covers,
      // or a native gate that runs them; `affected` runs tests only.
      'pre-commit': [
        /\b(?:eslint|oxlint|prettier|ruff|golangci-lint|gofmt|swift-format|swiftlint)\b|\bdart\s+(?:format|analyze)\b|\bcargo\s+(?:fmt|clippy|baseline\s+check)\b|\bcodeality-(?:py|dart|go|swift)\s+gate\b/,
        'lint or format',
      ],
      // commitlint is an npm tool; a repository without a package.json has
      // nowhere to install it.
      ...(npm ? { 'commit-msg': [/\bcommitlint\b/, 'commitlint'] } : {}),
      'pre-push': [/\bgitleaks\b/, 'gitleaks'],
    }
    const findings = []
    const texts = []
    for (const [hook, [pattern, tool]] of Object.entries(expected)) {
      const installed = state.hooks[hook]
      const path = join(state.hooksDir, hook)
      const { defined, text, scripted, missing, unread } = await readHookRuns(
        root,
        hook,
        { state, scripts },
      )
      texts.push(text)
      if (missing.length) {
        findings.push({
          id: 'hooks',
          subject: `${hook}:script`,
          level: 'error',
          actual: `${config} ${hook} declares ${missing.join(', ')}, which does not exist: lefthook fails the hook`,
          expected: 'every script the hook declares exists',
          evidence,
          detail: `Commit the script, or remove its entry from ${config}.`,
        })
        continue
      }
      if (!pattern.test(text) && unread.length) {
        findings.push({
          id: 'hooks',
          subject: hook,
          level: 'warn',
          status: 'unknown',
          actual: `cannot tell whether ${hook} runs ${tool}: ${unread.join(', ')} is not read`,
          expected: `${hook} runs ${tool}`,
          evidence,
        })
        continue
      }
      if (!pattern.test(text)) {
        findings.push({
          id: 'hooks',
          subject: hook,
          level: 'error',
          actual: defined
            ? `${config ?? path} ${hook} does not run ${tool}`
            : `no ${hook} hook`,
          expected: `${hook} runs ${tool}`,
          evidence,
          detail: `Add ${tool} to the ${hook} hook${config ? ` in ${config}` : ''}.`,
        })
        continue
      }
      if (hook === 'pre-push' && scansWholeHistory(text)) {
        findings.push({
          id: 'hooks',
          subject: 'pre-push:range',
          level: 'warn',
          actual: 'pre-push scans the whole git history on every push',
          expected: PRE_PUSH_SECRET_SCAN,
          evidence,
          detail: 'Scan only the commits origin does not have yet.',
        })
      }
      if (hook === 'pre-push' && scripted !== null && !pattern.test(scripted)) {
        findings.push({
          id: 'hooks',
          subject: 'pre-push:skippable',
          level: 'warn',
          actual:
            'lefthook skips the pre-push gitleaks scan when a push only deletes, renames or moves files',
          expected: `gitleaks runs from a lefthook script, ${PRE_PUSH_SECRET_SCRIPT_PATH}`,
          evidence,
          detail: `Move the scan, and any other scan of the pushed commits, from \`commands:\` or \`jobs[].run\` to \`scripts:\` in ${config}.`,
        })
      }
      if (!installed.exists || !installed.executable) {
        findings.push({
          id: 'hooks',
          subject: hook,
          level: 'warn',
          actual: installed.exists
            ? `${path} is not executable`
            : `${path} is missing`,
          expected: 'installed and executable in this clone',
          detail: config
            ? redirected === null
              ? 'Run `lefthook install` (or the repository’s hooks install script).'
              : `core.hooksPath is ${redirected}, and lefthook refuses to install while it is set: run \`git config --unset core.hooksPath\`, then \`lefthook install\`.`
            : `chmod +x ${path}`,
        })
      }
    }
    return [...findings, ...(await staleCargoBaseline(texts.join('\n')))]
  },
}
