/// One structural rule violation. [subject] is what the finding is about
/// (a name, a count) when its line alone would not identify it.
public struct Finding: Equatable, Sendable {
  public let code: RuleCode
  public let message: String
  public let location: Location
  /// The last line of what is reported, when it spans several.
  public let endLine: Int?
  public let subject: String?
  /// What identifies the finding in its file when its first line does not.
  public let context: String?
  public let fingerprint: String
  public let baselineState: String?

  public init(
    code: RuleCode, message: String, location: Location, subject: String? = nil,
    fingerprint: String = "", baselineState: String? = nil, endLine: Int? = nil,
    context: String? = nil
  ) {
    self.code = code
    self.message = message
    self.location = location
    self.endLine = endLine
    self.subject = subject
    self.context = context
    self.fingerprint = fingerprint
    self.baselineState = baselineState
  }

  /// This finding with its baseline identity and state.
  public func withBaseline(_ fingerprint: String, _ state: String) -> Finding {
    Finding(
      code: code, message: message, location: location, subject: subject,
      fingerprint: fingerprint, baselineState: state, endLine: endLine,
      context: context)
  }
}
