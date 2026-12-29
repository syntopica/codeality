/// The job id of one project in the root `codeality.yml`: `swift` at the git
/// root, else `swift-` plus its path, with what GitHub rejects in an id turned
/// into `-`. A `swift` job that already runs in this project keeps its id, so
/// a workflow written by an earlier release is not given a second job.
func swiftJobId(workflow: String, workingDirectory: String) -> String {
  let owner =
    workflowJob(workflow, "swift")?["defaults"]?["run"]?["working-directory"]?.string
  if workingDirectory == "." || owner == workingDirectory { return "swift" }
  return "swift-"
    + workingDirectory.map { $0.isASCII && ($0.isLetter || $0.isNumber) ? String($0) : "-" }
    .joined()
}
