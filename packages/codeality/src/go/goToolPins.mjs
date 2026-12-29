import { jobRunScripts } from '../estate/jobRunScripts.mjs'
import { goInstallRefs } from './goInstallRefs.mjs'

/**
 * What CI installs codeality-go at for one module: the pin of its own job, or
 * every pin of codeality.yml when that job installs none. Empty when CI does
 * not install it.
 */
export function goToolPins({ codealityWorkflow, jobId }) {
  const text = codealityWorkflow ?? ''
  const own = goInstallRefs(jobRunScripts(text, jobId))
  return own.length ? own : goInstallRefs(text)
}
