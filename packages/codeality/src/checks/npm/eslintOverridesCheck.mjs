import { BASELINE_RULE_NAMESPACES } from '../../eslint/baselineRuleNamespaces.mjs'
import { readEslintConfig } from '../../eslint/readEslintConfig.mjs'
import { ruleNamespace } from '../../eslint/ruleNamespace.mjs'

/**
 * A baseline rule turned `off` or `warn` in the project's eslint.config.
 * With a comment right above the entry, its `rules` or its config object, or
 * first inside that object, saying why, it is reported as info; without one it is an error, because an
 * unexplained override is how a gate quietly stops gating.
 */
export const eslintOverridesCheck = {
  id: 'eslint:overrides',
  ecosystem: 'npm',
  scope: 'project',
  description:
    'Every baseline ESLint rule turned off or down to warn has a comment right above it, or above or at the top of its config object, saying why.',
  applies: (ctx) => ctx.project.adopted,
  async inspect(ctx) {
    const config = await readEslintConfig(ctx.project.abs)
    if (!config) return []
    // Overrides may hide in what cannot be read statically: say so once
    // rather than pass.
    const hidden = config.dynamic
      ? [
          {
            id: 'eslint:overrides',
            subject: null,
            level: 'warn',
            status: 'unknown',
            actual: `part of ${config.path} cannot be read statically`,
            expected:
              'every turned-down baseline rule visible, with its reason',
            evidence: [{ path: config.path, line: null }],
          },
        ]
      : []
    return [
      ...hidden,
      ...config.overrides
        .filter(({ rule }) => {
          const namespace = ruleNamespace(rule)
          return namespace === null || BASELINE_RULE_NAMESPACES.has(namespace)
        })
        .map((override) => ({
          id: 'eslint:overrides',
          subject: override.rule,
          level: override.reason ? 'info' : 'error',
          actual: override.reason
            ? `${override.rule} is ${override.severity}: ${override.reason}`
            : `${override.rule} is ${override.severity} with no reason`,
          expected: 'the baseline severity, or a comment saying why not',
          evidence: [{ path: override.path, line: override.line }],
          detail: override.reason
            ? null
            : `Add a comment above the ${override.rule} entry saying why it is ${override.severity}, or remove the override.`,
        })),
    ]
  },
}
