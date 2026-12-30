import { codealityCheckouts } from './codealityCheckouts.mjs'
import { codealitySwiftDownloads } from './codealitySwiftDownloads.mjs'

/**
 * The codeality-swift versions the CI jobs use, each once. A job downloads the
 * binary of a release or, as written before 0.3.0, checks out its tag (`ref:
 * codeality-swift-v0.1.0` -> `0.1.0`): the raw ref when it is not a release
 * tag, null without one.
 */
export function swiftToolPins({ codealityWorkflow }) {
  const pins = codealityCheckouts(codealityWorkflow ?? '').map((checkout) => {
    const ref = checkout.ref ? String(checkout.ref) : null
    return /^codeality-swift-v(\d+\.\d+\.\d+)$/.exec(ref ?? '')?.[1] ?? ref
  })
  return [
    ...new Set([...pins, ...codealitySwiftDownloads(codealityWorkflow ?? '')]),
  ]
}
