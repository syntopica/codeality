import Foundation

/// Merge the job of this project into the repository's root `codeality.yml`, leaving
/// every other job byte-identical.
func planCiWorkflow(repoRoot: String, workingDirectory: String) -> PlannedFile {
  let path = URL(fileURLWithPath: repoRoot).appendingPathComponent(
    ".github/workflows/codeality.yml"
  ).path
  let read = try? String(contentsOfFile: path, encoding: .utf8)
  let jobId = swiftJobId(workflow: read ?? "", workingDirectory: workingDirectory)
  let jobText = renderSwiftJob(jobId: jobId, workingDirectory: workingDirectory)
  guard let text = read else {
    return PlannedFile(
      path: path, disposition: .create, detail: "not present",
      content: codealityWorkflowHeader + jobText)
  }
  let expected = workflowJob("jobs:\n" + jobText, jobId)
  guard let existing = workflowJob(text, jobId) else {
    return PlannedFile(
      path: path, disposition: .merge, detail: "add job \(jobId)",
      content: insertJob(text, jobText))
  }
  if existing == expected {
    return PlannedFile(path: path, disposition: .unchanged, detail: "job \(jobId) current")
  }
  return PlannedFile(
    path: path, disposition: .conflict,
    detail: "job \(jobId) was edited; use --force to replace it",
    content: insertJob(removeJob(text, jobId), jobText))
}
