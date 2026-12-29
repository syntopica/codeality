import { codealityCheckout } from './codealityCheckout.mjs'

/**
 * The codeality-swift version the CI job checks out (`ref:
 * codeality-swift-v0.1.0` -> `0.1.0`), the raw ref when it is not a release
 * tag, or undefined when CI does not check out the codeality repository.
 */
export function swiftToolPin({ codealityWorkflow }) {
  const checkout = codealityCheckout(codealityWorkflow ?? '')
  if (!checkout) return undefined
  const ref = checkout.ref ? String(checkout.ref) : null
  return /^codeality-swift-v(\d+\.\d+\.\d+)$/.exec(ref ?? '')?.[1] ?? ref
}
