/// [text] as a YAML value: plain when it can only be read as itself, else in
/// single quotes, so a path with `#`, `:` or a quote stays one string.
func yamlScalar(_ text: String) -> String {
  text.wholeMatch(of: #/[A-Za-z_.][A-Za-z0-9_.\/-]*(?: [A-Za-z0-9_.\/()-]+)*/#) != nil
    ? text : "'" + text.replacing("'", with: "''") + "'"
}
