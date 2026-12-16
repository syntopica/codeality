import { hashCommentReason } from '../../config/hashCommentReason.mjs'
import { lineOfEntry } from '../../config/lineOfEntry.mjs'
import { weakened } from '../../config/weakened.mjs'
import { analysisOptions } from '../../dart/analysisOptions.mjs'
import { planNativeFinding } from '../../native/planNativeFinding.mjs'

/**
 * What the analyzer runs: codeality_lints is included (directly or through a
 * local file), its strict modes stay on, and a diagnostic the project turns
 * down or a lint it turns off says why.
 */
export const dartConfigCheck = {
  id: 'dart:config',
  ecosystem: 'dart',
  scope: 'project',
  description:
    'analysis_options.yaml includes codeality_lints, keeps the strict language modes on and explains each diagnostic it ignores.',
  plan: planNativeFinding,
  applies: (ctx) => ctx.project.adopted,
  async inspect(ctx) {
    const files = await analysisOptions(ctx.repo.root, ctx.project.path)
    const findings = []
    const included = files.some(({ options }) =>
      [options.include ?? []]
        .flat()
        .some((include) => include.startsWith('package:codeality_lints/')),
    )
    if (!included) {
      findings.push({
        id: 'dart:config',
        subject: 'include',
        level: 'error',
        actual: files.length
          ? `${files[0].path} does not include codeality_lints`
          : 'no analysis_options.yaml',
        expected: 'include: package:codeality_lints/analysis_options.yaml',
        evidence: files.length ? [{ path: files[0].path, line: null }] : [],
        detail: '`codeality-dart init --apply` sets the include.',
      })
    }
    for (const { path, text, options } of files) {
      const weaker = (subject, entry, actual, expected) => {
        const line = lineOfEntry(text, entry)
        findings.push(
          weakened({
            id: 'dart:config',
            subject,
            path,
            line,
            actual,
            expected,
            reason: line && hashCommentReason(text, line),
          }),
        )
      }
      for (const [mode, value] of Object.entries(
        options.analyzer?.language ?? {},
      )) {
        if (value === false) weaker(mode, mode, `${mode} is off`, 'true')
      }
      for (const [code, severity] of Object.entries(
        options.analyzer?.errors ?? {},
      )) {
        if (severity === 'ignore' || severity === false) {
          weaker(code, code, `${code} is ignored`, 'its own severity')
        }
      }
      const rules = options.linter?.rules
      for (const [rule, value] of Object.entries(
        Array.isArray(rules) ? {} : (rules ?? {}),
      )) {
        if (value === false) weaker(rule, rule, `${rule} is off`, 'true')
      }
    }
    return findings
  },
}
