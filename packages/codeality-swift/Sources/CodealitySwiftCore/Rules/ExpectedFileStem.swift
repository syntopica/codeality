/// The stem BSW002 requires, or nil when the file has no single unit to be
/// named after.
func expectedFileStem(_ file: SourceFile) -> String? {
  if file.role == .extensionOnly {
    return file.units.first { $0.kind == .extension }.map { $0.name + "+" }
  }
  let declarations = file.units.filter { $0.kind == .declaration }
  guard declarations.count == 1, let only = declarations.first, !only.isOperator else { return nil }
  return only.name
}
