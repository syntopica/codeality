import Yams

/// Job [jobId] of the workflow [text], or nil when it has none.
func workflowJob(_ text: String, _ jobId: String) -> Node? {
  workflowJobs(text)?[jobId]
}
