/**
 * The codeality-swift version the CI job checks out (`ref:
 * codeality-swift-v0.1.0` -> `0.1.0`), the raw ref when it is not a release
 * tag, or undefined when CI does not check out the codeality repository.
 */
export function swiftToolPin({ codealityWorkflow }) {
  const text = codealityWorkflow ?? ''
  const at = text.indexOf('repository: syntopica/codeality')
  if (at === -1) return undefined
  const ref = /ref:\s*['"]?([^\s'"#]+)/.exec(text.slice(at))?.[1] ?? null
  return /^codeality-swift-v(\d+\.\d+\.\d+)$/.exec(ref ?? '')?.[1] ?? ref
}
