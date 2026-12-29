/// The debt was not recorded because some files do not parse: what else is
/// wrong in them is unknown. The CLI exits 1 on it.
public struct UnparsedSourcesError: Error {
  public let paths: [String]

  public var message: String {
    "nothing recorded: fix the parse error in \(paths.joined(separator: ", ")) first"
  }
}
