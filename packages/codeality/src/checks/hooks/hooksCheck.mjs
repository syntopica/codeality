import { readFile } from 'node:fs/promises'
import { join } from 'node:path'
import { planHook } from '../../install/planHook.mjs'

import { ciEntrypoints } from '../../conformance/ciEntrypoints.mjs'
import { expandScripts } from '../../conformance/expandScripts.mjs'
import { findLefthookConfig } from '../../hooks/findLefthookConfig.mjs'
import { PRE_PUSH_SECRET_SCAN } from '../../hooks/prePushSecretScan.mjs'
import { readHookState } from '../../hooks/readHookState.mjs'
import { readLefthookCommands } from '../../hooks/readLefthookCommands.mjs'
import { scansWholeHistory } from '../../hooks/scansWholeHistory.mjs'
import { readManifest } from '../../scaffold/readManifest.mjs'

/**
 * What each git hook runs: lint or format on pre-commit (any baseline
 * ecosystem's tool), commitlint on
 * commit-msg, gitleaks on pre-push - read from the lefthook config when there
 * is one, otherwise from the installed hook file itself, following package
 * scripts to the tool. A hook that runs none of it is a wiring error of the
 * repository; a wired hook missing or not executable in this clone is a
 * local installation warning. Nothing is executed.
 */
export const hooksCheck = {
  id: 'hooks',
  ecosystem: 'repo',
  scope: 'repository',
  description:
    'pre-commit runs ESLint, oxlint or Prettier; commit-msg runs commitlint where there is a package.json; pre-push runs gitleaks, on the commits origin does not have yet; and each wired hook is installed and executable.',
  applies: (ctx) => ctx.adopted !== false,
  plan: planHook,
  async inspect(ctx) {
    const root = ctx.repo.root
    const state = await readHookState(root)
    const lefthook = await readLefthookCommands(root)
    const config = (await findLefthookConfig(root))?.path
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
    for (const [hook, [pattern, tool]] of Object.entries(expected)) {
      const installed = state.hooks[hook]
      const path = join(state.hooksDir, hook)
      let sources = []
      if (lefthook) sources = lefthook[hook] ?? []
      else if (installed.exists) {
        // eslint-disable-next-line security/detect-non-literal-fs-filename
        sources = [await readFile(path, 'utf8')]
      }
      const text = sources
        .map((source) => {
          const entries = ciEntrypoints([{ name: hook, text: source }], scripts)
          return `${source}\n${expandScripts(scripts, entries).text}`
        })
        .join('\n')
      if (!pattern.test(text)) {
        findings.push({
          id: 'hooks',
          subject: hook,
          level: 'error',
          actual: sources.length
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
      if (!installed.exists || !installed.executable) {
        findings.push({
          id: 'hooks',
          subject: hook,
          level: 'warn',
          actual: installed.exists
            ? `${path} is not executable`
            : `${path} is missing`,
          expected: 'installed and executable in this clone',
          detail: lefthook
            ? 'Run `lefthook install` (or the repository’s hooks install script).'
            : `chmod +x ${path}`,
        })
      }
    }
    return findings
  },
}
