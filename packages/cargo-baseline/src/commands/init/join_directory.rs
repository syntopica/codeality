/// `path` as a shell or workflow would read it from `base`, both relative to
/// the repository root, which is the empty string. `None` when it cannot be
/// told: a variable, a workflow expression, or a place outside the repository.
pub fn join_directory(base: Option<&str>, path: &str) -> Option<String> {
    if path.contains('$') || path.starts_with(['/', '~', '-']) {
        return None;
    }
    let mut parts: Vec<&str> = base?.split('/').filter(|part| !part.is_empty()).collect();
    for part in path.split('/') {
        match part {
            "" | "." => {}
            ".." => {
                parts.pop()?;
            }
            _ => parts.push(part),
        }
    }
    Some(parts.join("/"))
}

#[cfg(test)]
mod tests {
    use super::*;

    #[test]
    fn resolves_what_it_can_tell() {
        let join = |path| join_directory(Some("apps/one"), path);
        assert_eq!(join("./").as_deref(), Some("apps/one"));
        assert_eq!(join("../two/").as_deref(), Some("apps/two"));
        assert_eq!(join("../..").as_deref(), Some(""));
        assert_eq!(join("../../.."), None);
        assert_eq!(join("/srv"), None);
        assert_eq!(join("${{ matrix.crate }}"), None);
        assert_eq!(join_directory(None, "apps"), None);
    }
}
