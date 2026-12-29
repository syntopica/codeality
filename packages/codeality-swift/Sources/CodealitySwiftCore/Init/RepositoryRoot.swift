import Foundation

/// The nearest directory at or above [projectRoot] that holds `.git`, a
/// directory or the file of a worktree or submodule; outside a repository,
/// [projectRoot] itself. Walked rather than asked of git, which may be absent
/// or refuse a checkout another user owns.
func repositoryRoot(_ projectRoot: String) -> String {
  var directory = URL(fileURLWithPath: projectRoot)
  while directory.path != "/" {
    if FileManager.default.fileExists(atPath: directory.appendingPathComponent(".git").path) {
      return directory.path
    }
    directory.deleteLastPathComponent()
  }
  return projectRoot
}
