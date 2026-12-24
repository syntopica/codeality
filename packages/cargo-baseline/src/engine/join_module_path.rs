use std::path::{Component, Path, PathBuf};

/// `value`, as written in a `#[path]`, seen from `directory`, with its `./`
/// and `../` resolved so the result compares equal to the path the file was
/// found at. `directory` itself is kept as it is spelled.
pub fn join_module_path(directory: &Path, value: &str) -> PathBuf {
    let mut joined = directory.to_path_buf();
    for part in Path::new(value).components() {
        let steps_back = part == Component::ParentDir
            && matches!(joined.components().next_back(), Some(Component::Normal(_)));
        if steps_back {
            joined.pop();
        } else if part != Component::CurDir {
            joined.push(part);
        }
    }
    joined
}

#[cfg(test)]
mod tests {
    use super::*;

    #[test]
    fn resolves_the_steps_of_the_value_only() {
        let join = |value| join_module_path(Path::new("./a/../src/ops"), value);
        assert_eq!(join("x.rs"), Path::new("./a/../src/ops/x.rs"));
        assert_eq!(join("./t/../x.rs"), Path::new("./a/../src/ops/x.rs"));
        assert_eq!(join("../x.rs"), Path::new("./a/../src/x.rs"));
        assert_eq!(
            join_module_path(Path::new(""), "../x.rs"),
            Path::new("../x.rs")
        );
    }
}
