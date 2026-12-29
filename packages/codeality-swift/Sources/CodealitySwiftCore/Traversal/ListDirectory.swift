import Foundation

/// The sorted entry names of the directory at [path], reported as [name] when
/// it cannot be read.
func listDirectory(_ path: String, named name: String) throws -> [String] {
  do {
    return try FileManager.default.contentsOfDirectory(atPath: path).sorted()
  } catch {
    throw InfrastructureError("cannot read directory \(name): \(error.localizedDescription)")
  }
}
