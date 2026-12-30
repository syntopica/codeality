import { codealityCheckouts } from './codealityCheckouts.mjs'

/**
 * The codeality-swift versions the CI jobs check out (`ref:
 * codeality-swift-v0.1.0` -> `0.1.0`), each once: the raw ref when it is not a
 * release tag, null without one, none when CI does not check out the codeality
 * repository.
 */
export function swiftToolPins({ codealityWorkflow }) {
  const pins = codealityCheckouts(codealityWorkflow ?? '').map((checkout) => {
    const ref = checkout.ref ? String(checkout.ref) : null
    return /^codeality-swift-v(\d+\.\d+\.\d+)$/.exec(ref ?? '')?.[1] ?? ref
  })
  return [...new Set(pins)]
}
