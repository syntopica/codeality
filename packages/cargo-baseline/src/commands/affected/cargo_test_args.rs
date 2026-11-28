use super::affected_plan::AffectedPlan;

/// The `cargo` arguments that run the planned tests, or None when the plan
/// reaches no package. `extra` goes after them, so `-- --nocapture` works.
pub fn cargo_test_args(plan: &AffectedPlan, extra: &[String]) -> Option<Vec<String>> {
    let mut args = vec!["test".to_owned()];
    match plan {
        AffectedPlan::Full { .. } => args.push("--workspace".to_owned()),
        AffectedPlan::Packages { names, .. } => {
            for name in names {
                args.push("-p".to_owned());
                args.push(name.clone());
            }
        }
        AffectedPlan::None { .. } => return None,
    }
    args.extend(extra.iter().cloned());
    Some(args)
}

#[cfg(test)]
#[allow(clippy::unwrap_used)]
mod tests {
    use super::*;

    #[test]
    fn packages_become_dash_p_flags_and_extra_args_follow() {
        let plan = AffectedPlan::Packages {
            names: vec!["a".into(), "b".into()],
            ignored: Vec::new(),
        };
        let args = cargo_test_args(&plan, &["--".into(), "--nocapture".into()]);
        assert_eq!(
            args.unwrap(),
            vec!["test", "-p", "a", "-p", "b", "--", "--nocapture"]
        );
    }

    #[test]
    fn full_runs_the_workspace_and_none_runs_nothing() {
        let full = AffectedPlan::Full { reason: "x".into() };
        assert_eq!(
            cargo_test_args(&full, &[]).unwrap(),
            vec!["test", "--workspace"]
        );
        let none = AffectedPlan::None {
            ignored: Vec::new(),
        };
        assert!(cargo_test_args(&none, &[]).is_none());
    }
}
