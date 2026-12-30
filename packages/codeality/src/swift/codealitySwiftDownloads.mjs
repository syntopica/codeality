import { parseWorkflow } from '../ci/parseWorkflow.mjs'

/**
 * The codeality-swift versions whose release binary a `run:` step downloads,
 * in order; none when the workflow is not valid YAML.
 */
export function codealitySwiftDownloads(workflow) {
  try {
    const { jobs } = parseWorkflow({ name: 'codeality.yml', text: workflow })
    return Object.values(jobs)
      .flatMap((job) => job?.steps ?? [])
      .flatMap((step) => [
        ...String(step.run ?? '').matchAll(
          /syntopica\/codeality\/releases\/download\/codeality-swift-v(\d+\.\d+\.\d+)\//g,
        ),
      ])
      .map(([, version]) => version)
  } catch {
    return []
  }
}
