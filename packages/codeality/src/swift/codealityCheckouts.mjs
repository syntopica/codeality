import { parseWorkflow } from '../ci/parseWorkflow.mjs'

/**
 * The `with:` map of every step that checks out the codeality repository;
 * none when the workflow is not valid YAML.
 */
export function codealityCheckouts(workflow) {
  try {
    const { jobs } = parseWorkflow({ name: 'codeality.yml', text: workflow })
    return Object.values(jobs)
      .flatMap((job) => job?.steps ?? [])
      .filter((step) => step.with?.repository === 'syntopica/codeality')
      .map((step) => step.with)
  } catch {
    return []
  }
}
