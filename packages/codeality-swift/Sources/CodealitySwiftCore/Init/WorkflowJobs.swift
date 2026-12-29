import Yams

/// The jobs of the workflow [text] by id, or nil when it is not YAML or its
/// `jobs` is not a mapping.
func workflowJobs(_ text: String) -> [String: Node]? {
  do {
    guard let jobs = try Yams.compose(yaml: text)?["jobs"], jobs.null == nil else { return [:] }
    guard let mapping = jobs.mapping else { return nil }
    return Dictionary(
      mapping.map { ($0.key.string ?? "", $0.value) }, uniquingKeysWith: { _, last in last })
  } catch {
    return nil
  }
}
