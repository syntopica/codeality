/** The parts of the workflow that depend on the package manager. */
export type WorkflowSteps = {
  /** The step that makes the manager available; npm comes with Node. */
  setup?: string
  /** The `cache` input of actions/setup-node; absent when it does not know the manager. */
  cache?: string
  install: string
  gate: string
}
