import Foundation

/// A file init owns outright: created when absent, a conflict when it
/// differs from [content] or cannot be read as UTF-8.
func planManagedFile(_ path: String, _ content: String) -> PlannedFile {
  guard FileManager.default.fileExists(atPath: path) else {
    return PlannedFile(path: path, disposition: .create, detail: "not present", content: content)
  }
  return (try? String(contentsOfFile: path, encoding: .utf8)) == content
    ? PlannedFile(path: path, disposition: .unchanged, detail: "current")
    : PlannedFile(
      path: path, disposition: .conflict, detail: "differs; use --force to replace it",
      content: content)
}
