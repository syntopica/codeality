/**
 * The plugin namespace of an ESLint rule id: `unicorn` for
 * `unicorn/filename-case`, `@typescript-eslint` for
 * `@typescript-eslint/no-explicit-any`, `@next/next` for
 * `@next/next/no-img-element`. Null for a core rule.
 */
export function ruleNamespace(rule) {
  const parts = rule.split('/')
  if (parts.length === 1) return null
  return rule.startsWith('@') && parts.length > 2
    ? `${parts[0]}/${parts[1]}`
    : parts[0]
}
