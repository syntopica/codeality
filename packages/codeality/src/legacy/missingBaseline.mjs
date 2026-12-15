export function missingBaseline(deps, names) {
  return names.filter((name) => deps[name] == null)
}
