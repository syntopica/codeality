/// The job id of one project in the root `codeality.yml`. Paths that differ only
/// in punctuation, such as `apps/a-b` and `apps/a/b`, ask for one id: the
/// project that comes second gets `-2`, so it does not replace the first. A
/// `swift` job that already runs in this project keeps its id, so a workflow
/// written by an earlier release is not given a second job.
func swiftJobId(workflow: String, workingDirectory: String) -> String {
  let jobs = workflowJobs(workflow) ?? [:]
  let owner = { (id: String) in jobs[id]?["defaults"]?["run"]?["working-directory"]?.string }
  if owner("swift") == workingDirectory { return "swift" }
  let base = pathJobId(workingDirectory)
  let own = jobs.keys.sorted().first {
    isNumberedJobId($0, base) && owner($0) == workingDirectory
  }
  if let own { return own }
  var id = base
  var number = 1
  // Taken only by a job whose own path asks for this id; any other is a conflict.
  while let other = owner(id), isNumberedJobId(id, pathJobId(other)) {
    number += 1
    id = "\(base)-\(number)"
  }
  return id
}
