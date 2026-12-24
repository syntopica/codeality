use std::path::{Component, Path};

/// `target` seen from `from`, both absolute and canonical, with `/` between
/// the parts and `../` for each step up. Empty when they are the same.
pub fn relative_path(from: &Path, target: &Path) -> String {
    let from: Vec<Component> = from.components().collect();
    let target: Vec<Component> = target.components().collect();
    let shared = from
        .iter()
        .zip(&target)
        .take_while(|(from, target)| from == target)
        .count();
    let up = from.iter().skip(shared).map(|_| "..".to_owned());
    let down = target
        .iter()
        .skip(shared)
        .map(|part| part.as_os_str().to_string_lossy().into_owned());
    up.chain(down).collect::<Vec<_>>().join("/")
}

#[cfg(test)]
mod tests {
    use super::*;

    #[test]
    fn goes_down_up_and_nowhere() {
        let from = |target| relative_path(Path::new("/w/app"), Path::new(target));
        assert_eq!(from("/w/app/crates/a"), "crates/a");
        assert_eq!(from("/w/shared/b"), "../shared/b");
        assert_eq!(from("/w/app"), "");
    }
}
