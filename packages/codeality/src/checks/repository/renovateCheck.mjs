import { parse } from 'jsonc-parser'

import { readProjectFile } from '../../config/readProjectFile.mjs'
import { planRenovate } from '../../install/planRenovate.mjs'
import { RENOVATE_FILES } from '../../scaffold/renovateFiles.mjs'

/**
 * Renovate updates this repository, baseline packages included, and waits
 * before it offers a fresh release. Whether the app is installed on the
 * repository is not visible from its files.
 */
export const renovateCheck = {
  id: 'renovate',
  ecosystem: 'repo',
  scope: 'repository',
  description:
    'A Renovate config exists, sets minimumReleaseAge and does not ignore or disable the baseline packages.',
  applies: (ctx) => ctx.adopted !== false,
  plan: planRenovate,
  async inspect(ctx) {
    const finding = (subject, fields) => ({
      id: 'renovate',
      subject,
      level: 'warn',
      ...fields,
    })
    let path
    let text = null
    for (const name of RENOVATE_FILES) {
      text = await readProjectFile(ctx.repo.root, name)
      path = name
      if (text !== null) break
    }
    if (text === null) {
      return [
        finding('config', {
          data: { create: true },
          actual: 'no Renovate config',
          expected: 'renovate.json',
          evidence: [],
          detail: 'Create renovate.json; `codeality install --write` does it.',
        }),
      ]
    }
    const errors = []
    const config = parse(text, errors, { allowTrailingComma: true })
    const evidence = [{ path, line: null }]
    // A .json5 file may use syntax JSONC has not (bare keys, single quotes).
    if (errors.length || typeof config !== 'object' || config === null) {
      return [
        finding('config', {
          status: 'unknown',
          actual: `${path} cannot be read as JSON`,
          expected: 'a readable Renovate config',
          evidence,
        }),
      ]
    }
    const findings = []
    const presets = [config.extends ?? []].flat()
    if (
      config.minimumReleaseAge == null &&
      !presets.some((preset) =>
        /minimumReleaseAge|config:best-practices/.test(preset),
      )
    ) {
      findings.push(
        finding('minimumReleaseAge', {
          actual: `${path} sets no minimumReleaseAge`,
          expected: '"minimumReleaseAge": "3 days"',
          evidence,
          detail:
            'Without it a compromised release is offered the hour it is published.',
        }),
      )
    }
    const disabled = [
      ...(config.enabled === false ? ['every package'] : []),
      ...[
        ...(config.ignoreDeps ?? []),
        ...(config.packageRules ?? [])
          .filter((rule) => rule.enabled === false && !rule.matchUpdateTypes)
          .flatMap((rule) => rule.matchPackageNames ?? []),
      ].filter((name) => /@syntopica\b|eslint-plugin-code-policy/.test(name)),
    ]
    if (disabled.length) {
      findings.push(
        finding('baseline-packages', {
          actual: `${path} turns updates off for ${disabled.join(', ')}`,
          expected: 'baseline packages are updated',
          evidence,
          detail: 'Remove them from ignoreDeps or the disabled rule.',
        }),
      )
    }
    return findings
  },
}
