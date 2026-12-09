/// Standard build flags with the same meaning for cargo test and nextest.
/// Target selectors, filters and harness arguments keep cargo test semantics.
pub fn shared_build_args(extra: &[String]) -> bool {
    let mut args = extra.iter().map(String::as_str);
    while let Some(arg) = args.next() {
        match arg {
            "-r"
            | "--release"
            | "--all-features"
            | "--no-default-features"
            | "--locked"
            | "--frozen"
            | "--offline" => {}
            "-F" | "--features" | "--target" | "--target-dir" if args.next().is_some() => {}
            _ if ["--features=", "--target=", "--target-dir="]
                .iter()
                .any(|prefix| arg.starts_with(prefix)) => {}
            _ => return false,
        }
    }
    true
}

#[cfg(test)]
mod tests {
    use super::*;
    #[test]
    fn separates_build_flags_from_harness_or_target_selection() {
        assert!(shared_build_args(&[
            "--features".into(),
            "x".into(),
            "--locked".into()
        ]));
        assert!(!shared_build_args(&["--features".into()]));
        assert!(!shared_build_args(&["--test".into(), "one".into()]));
        assert!(!shared_build_args(&["--".into(), "--nocapture".into()]));
    }
}
