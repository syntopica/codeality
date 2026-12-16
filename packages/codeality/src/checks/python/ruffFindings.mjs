import { parse } from 'smol-toml'

import { hashCommentReason } from '../../config/hashCommentReason.mjs'
import { lineOfEntry } from '../../config/lineOfEntry.mjs'
import { readReference } from '../../config/readReference.mjs'
import { weakened } from '../../config/weakened.mjs'
import { ruffConfig } from '../../python/ruffConfig.mjs'
import { ruffCovers } from '../../python/ruffCovers.mjs'

/**
 * The Ruff rules a project really runs against the shipped `ruff.toml`:
 * every baseline rule is selected, and a rule ignored for the whole project
 * that the baseline keeps on says why. Per-file ignores are scoped
 * decisions and are not judged.
 */
export async function ruffFindings(repoRoot, project) {
  const found = await ruffConfig(repoRoot, project)
  const missing = (actual, path = null) => ({
    id: 'python:config',
    subject: 'ruff',
    level: 'error',
    actual,
    expected: 'one Ruff configuration with the baseline rules',
    evidence: path ? [{ path, line: null }] : [],
    detail: '`codeality-py init --apply` writes or merges it.',
  })
  if (!found) return [missing('no Ruff configuration')]
  const { path, text, config, shadowed } = found
  const findings = shadowed
    ? [missing(`${path} hides the [tool.ruff] table beside it`, path)]
    : []

  const reference = parse(await readReference('ruff')).lint
  // Ruff still reads these keys at the top level, where they used to live.
  const list = (key) => [
    ...(config.lint?.[key] ?? config[key] ?? []),
    ...(config.lint?.[`extend-${key}`] ?? config[`extend-${key}`] ?? []),
  ]
  const selected = list('select')
  if (config.extend !== undefined) {
    findings.push({
      ...missing(
        `${path} extends ${config.extend}, which is not followed`,
        path,
      ),
      level: 'warn',
      status: 'unknown',
    })
  } else {
    for (const code of reference.select) {
      if (selected.some((own) => ruffCovers(own, code))) {
        continue
      }
      findings.push({
        id: 'python:config',
        subject: `ruff:${code}`,
        level: 'error',
        actual: `${path} does not select ${code}`,
        expected: `${code} in lint.select`,
        evidence: [{ path, line: lineOfEntry(text, 'select') }],
        detail: '`codeality-py init --apply` adds the missing rules.',
      })
    }
  }
  for (const code of list('ignore')) {
    if (reference.ignore.includes(code)) continue
    const judged = reference.select.some(
      (own) => ruffCovers(own, code) || ruffCovers(code, own),
    )
    if (!judged) continue
    const line = lineOfEntry(text, code, /^\s*(?:extend-)?ignore\s*=/)
    findings.push(
      weakened({
        id: 'python:config',
        subject: `ruff:${code}`,
        path,
        line,
        actual: `${code} is ignored in the whole project`,
        expected: `${code} on, or ignored with a reason`,
        reason: line && hashCommentReason(text, line),
      }),
    )
  }
  return findings
}
