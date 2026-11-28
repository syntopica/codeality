use super::release_section::ReleaseSection;
use super::split_action_required::split_action_required;

/// Puts what must be done first, then the notes of each release passed.
pub fn format_upgrade_notice(
    name: &str,
    old: &str,
    new: &str,
    sections: &[ReleaseSection],
    link: &str,
) -> String {
    let mut actions: Vec<String> = Vec::new();
    let mut notes = vec![format!("{name} {old} -> {new}")];
    if sections.is_empty() {
        notes.push(format!("  no changelog entries shipped, see {link}"));
    }
    for section in sections {
        let (action, rest) = split_action_required(&section.body);
        if !action.is_empty() {
            actions.push(format!("{name} {}\n{action}", section.label));
        }
        if !rest.is_empty() {
            let indented: Vec<String> = rest
                .lines()
                .map(|line| {
                    if line.is_empty() {
                        String::new()
                    } else {
                        format!("    {line}")
                    }
                })
                .collect();
            notes.push(format!("  {}\n{}", section.label, indented.join("\n")));
        }
    }
    let head = if actions.is_empty() {
        String::new()
    } else {
        format!("ACTION REQUIRED\n\n{}\n\n", actions.join("\n\n"))
    };
    format!("{head}Changes\n\n{}", notes.join("\n"))
}
