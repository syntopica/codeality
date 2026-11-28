use super::affected_plan::AffectedPlan;

/// One line saying what the run covers and why.
pub fn affected_headline(plan: &AffectedPlan) -> String {
    match plan {
        AffectedPlan::Full { reason } => format!("affected: whole workspace ({reason})"),
        AffectedPlan::Packages { names, .. } => {
            format!("affected: {} package(s): {}", names.len(), names.join(", "))
        }
        AffectedPlan::None { ignored } => format!(
            "affected: no package reached ({} changed file(s) outside any crate)",
            ignored.len()
        ),
    }
}

#[cfg(test)]
mod tests {
    use super::*;

    #[test]
    fn names_the_packages_and_the_widening_reason() {
        let packages = AffectedPlan::Packages {
            names: vec!["a".into(), "b".into()],
            ignored: Vec::new(),
        };
        assert_eq!(affected_headline(&packages), "affected: 2 package(s): a, b");
        let full = AffectedPlan::Full {
            reason: "Cargo.lock can reach every test".into(),
        };
        assert!(affected_headline(&full).contains("Cargo.lock"));
    }
}
