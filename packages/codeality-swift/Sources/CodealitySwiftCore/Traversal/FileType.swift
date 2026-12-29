import Foundation

/// What the entry at [path] is, without following a link. It fails in a
/// directory that may be listed but not entered.
func fileType(_ path: String, named name: String) throws -> FileAttributeType? {
  do {
    return try FileManager.default.attributesOfItem(atPath: path)[.type] as? FileAttributeType
  } catch {
    throw InfrastructureError("cannot read \(name): \(error.localizedDescription)")
  }
}
