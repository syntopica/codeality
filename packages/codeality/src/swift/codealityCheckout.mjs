import { parseWorkflow } from '../ci/parseWorkflow.mjs'

/**
 * The `with:` map of the first step that checks out the codeality repository;
 * undefined when there is none or the workflow is not valid YAML.
 */
export function codealityCheckout(workflow) {
  try {
    const { jobs } = parseWorkflow({ name: 'codeality.yml', text: workflow })
    return Object.values(jobs)
      .flatMap((job) => job?.steps ?? [])
      .find((step) => step.with?.repository === 'syntopica/codeality')?.with
  } catch {
    return undefined
  }
}
