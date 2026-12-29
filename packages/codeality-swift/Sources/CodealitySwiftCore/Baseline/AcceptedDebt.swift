/// The [recorded] structure debt without the parse errors among [findings]. A
/// baseline accepts broken policies, never a file that was not checked, so an
/// entry an older release recorded for one covers nothing.
public func acceptedDebt(_ recorded: [String: Int], _ findings: [Finding]) -> [String: Int] {
  let parseErrors = Set(findings.filter { $0.code == .bsw000 }.map(\.fingerprint))
  return recorded.filter { !parseErrors.contains($0.key) }
}
