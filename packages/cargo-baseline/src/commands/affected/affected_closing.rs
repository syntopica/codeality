use super::affected_plan::AffectedPlan;

/// The last line: the full gate has not run, or nothing was tested.
pub fn affected_closing(plan: &AffectedPlan) -> &'static str {
    match plan {
        AffectedPlan::None { .. } => "affected: the changes are untested, no test was selected",
        AffectedPlan::Packages { .. } => {
            "affected: only the tests the changes reach ran, the full gate has not run"
        }
        AffectedPlan::Full { .. } => {
            "affected: tests ran on the whole workspace, the rest of the full gate has not run"
        }
    }
}

#[cfg(test)]
mod tests {
    use super::*;

    #[test]
    fn says_untested_when_no_test_was_selected() {
        let none = AffectedPlan::None {
            ignored: Vec::new(),
        };
        assert!(affected_closing(&none).contains("untested"));
        let full = AffectedPlan::Full {
            reason: String::new(),
        };
        assert!(affected_closing(&full).contains("full gate"));
    }
}
