import Yams

/// Whether [after] is the workflow [before] with job [jobId] set to
/// [expected] and every other job as it was. The edit works on lines, and a
/// workflow laid out in a way it did not foresee must not be broken.
func changesOnly(_ before: String, _ after: String, _ jobId: String, _ expected: Node) -> Bool {
  guard var want = workflowJobs(before) else { return false }
  want[jobId] = expected
  return workflowJobs(after) == want
}
