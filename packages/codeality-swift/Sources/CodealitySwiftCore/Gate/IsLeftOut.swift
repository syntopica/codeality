import Foundation

/// Whether [path], as a tool names it, is a file `check` leaves unjudged:
/// excluded or generated. A tool given whole roots reports those too.
func isLeftOut(_ path: String, projectRoot: String, config: SwiftConfig) -> Bool {
  let relative = targetPath(projectRoot, path)
  let url = URL(fileURLWithPath: projectRoot).appendingPathComponent(relative)
  var text = (try? String(contentsOf: url, encoding: .utf8)) ?? ""
  if text.hasPrefix("\u{FEFF}") { text.removeFirst() }
  let role = try? assignModuleRole(
    path: relative, text: text, extensionOnly: false, config: config)
  return role == .excluded || role == .generated
}
