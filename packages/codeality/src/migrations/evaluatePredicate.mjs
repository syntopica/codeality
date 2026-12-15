import { compareSemver } from '../versions/compareSemver.mjs'

/**
 * Whether a migration predicate holds for a project. The language is a
 * closed set - all, any, not, dependencyDeclared, dependencyAtLeast,
 * fileExists, scriptInvokes, manualReceipt - and nothing in it executes
 * project code; any other key throws, so the check reports `unknown`.
 * `facts` supplies `declared` (the manifest's own dependencies),
 * `installedVersion(name)`, `fileExists(path)`, `scriptText` (what CI
 * runs, scripts expanded) and `receipts` (record ids a waiver confirms).
 */
export async function evaluatePredicate(predicate, facts) {
  const [key, ...extra] = Object.keys(predicate ?? {})
  if (!key || extra.length) {
    throw new Error(`unknown predicate ${JSON.stringify(predicate)}`)
  }
  const value = predicate[key]
  switch (key) {
    case 'all': {
      for (const part of value) {
        if (!(await evaluatePredicate(part, facts))) return false
      }
      return true
    }
    case 'any': {
      for (const part of value) {
        if (await evaluatePredicate(part, facts)) return true
      }
      return false
    }
    case 'not':
      return !(await evaluatePredicate(value, facts))
    case 'dependencyDeclared':
      return Object.hasOwn(facts.declared, value)
    case 'dependencyAtLeast': {
      const installed = await facts.installedVersion(value.name)
      return installed !== null && compareSemver(installed, value.version) >= 0
    }
    case 'fileExists':
      return facts.fileExists(value)
    case 'scriptInvokes':
      // eslint-disable-next-line security/detect-non-literal-regexp -- patterns come from the shipped migrations catalog
      return new RegExp(value.pattern).test(facts.scriptText)
    case 'manualReceipt':
      return facts.receipts.has(value)
    default:
      throw new Error(`unknown predicate ${key}`)
  }
}
