/// One top-level declaration of a source file.
public struct Unit: Equatable, Sendable {
  public let name: String
  public let kind: UnitKind
  public let line: Int
  /// Marked `@main`.
  public let isMain: Bool
  /// A top-level `let` or `var`.
  public var isVariable = false
  /// The first component of an extended type: `Foo` in `Foo.Kind`.
  public var outerName: String? = nil
  /// An operator function, which no file can be named after.
  public var isOperator = false
}
