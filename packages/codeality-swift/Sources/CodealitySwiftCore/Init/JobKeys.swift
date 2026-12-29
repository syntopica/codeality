import Yams

/// The key nodes of the jobs of the workflow [text], in order, each with the
/// position the parser found it at.
func jobKeys(_ text: String) -> [Node] {
  (try? Yams.compose(yaml: text))?["jobs"]?.mapping?.map(\.key) ?? []
}
