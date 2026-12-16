import Foundation

/// One planned file as a JSON line, its path relative to [projectRoot].
public func renderPlanJson(_ planned: PlannedFile, projectRoot: String) throws -> String {
  // The planned paths are resolved; macOS temp and home paths are symlinks.
  let root = URL(fileURLWithPath: projectRoot).resolvingSymlinksInPath().pathComponents
  let path = URL(fileURLWithPath: planned.path).pathComponents
  let shared = zip(root, path).prefix { $0 == $1 }.count
  let relative = Array(repeating: "..", count: root.count - shared) + path.dropFirst(shared)
  let line: [String: Any] = [
    "path": relative.joined(separator: "/"),
    "disposition": planned.disposition.rawValue,
    "detail": planned.detail,
    "content": planned.content ?? NSNull(),
  ]
  let data = try JSONSerialization.data(
    withJSONObject: line, options: [.sortedKeys, .withoutEscapingSlashes])
  return String(decoding: data, as: UTF8.self)
}
