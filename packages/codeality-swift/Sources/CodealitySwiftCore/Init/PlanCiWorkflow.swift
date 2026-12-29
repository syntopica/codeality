import Foundation

/// Merge the job of this project into the repository's root `codeality.yml`, leaving
/// every other job byte-identical. A file the edit cannot be made in safely is
/// a conflict without content, which `--force` leaves alone too.
func planCiWorkflow(repoRoot: String, workingDirectory: String) -> PlannedFile {
  let path = URL(fileURLWithPath: repoRoot).appendingPathComponent(
    ".github/workflows/codeality.yml"
  ).path
  let read = try? String(contentsOfFile: path, encoding: .utf8)
  let jobId = swiftJobId(workflow: read ?? "", workingDirectory: workingDirectory)
  let jobText = renderSwiftJob(jobId: jobId, workingDirectory: workingDirectory)
  let unsafe = PlannedFile(
    path: path, disposition: .conflict,
    detail:
      "job \(jobId) cannot be written into this file safely; check that it is UTF-8 and valid YAML, "
      + "with a jobs: block, or write the job by hand")
  guard FileManager.default.fileExists(atPath: path) else {
    return PlannedFile(
      path: path, disposition: .create, detail: "not present",
      content: codealityWorkflowHeader + jobText)
  }
  guard let text = read, let expected = workflowJob("jobs:\n" + jobText, jobId) else {
    return unsafe
  }
  var planned = PlannedFile(path: path, disposition: .merge, detail: "add job \(jobId)")
  if let existing = workflowJob(text, jobId) {
    if existing == expected {
      return PlannedFile(path: path, disposition: .unchanged, detail: "job \(jobId) current")
    }
    planned = PlannedFile(
      path: path, disposition: .conflict,
      detail: "job \(jobId) was edited; use --force to replace it",
      content: insertJob(removeJob(text, jobId), jobText))
  } else {
    planned.content = insertJob(text, jobText)
  }
  return changesOnly(text, planned.content ?? "", jobId, expected) ? planned : unsafe
}
