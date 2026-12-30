/// Whether [id] is [base] or [base] with a number after it: `swift-a`, `swift-a-2`.
func isNumberedJobId(_ id: String, _ base: String) -> Bool {
  if id == base { return true }
  guard id.hasPrefix(base + "-") else { return false }
  let number = id.dropFirst(base.count + 1)
  return !number.isEmpty && number.allSatisfy(\.isNumber)
}
