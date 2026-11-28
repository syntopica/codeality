/// Separates the `### Action required` subsection of a release from the rest
/// of its notes: what the person upgrading must do, and what merely changed.
pub fn split_action_required(body: &str) -> (String, String) {
    let mut action: Vec<&str> = Vec::new();
    let mut rest: Vec<&str> = Vec::new();
    let mut in_action = false;
    for line in body.lines() {
        let heading = line.trim_start_matches('#');
        let level = line.len() - heading.len();
        let is_heading = (1..=4).contains(&level) && heading.starts_with(' ');
        if is_heading && level >= 3 && heading.trim().eq_ignore_ascii_case("action required") {
            in_action = true;
            continue;
        }
        if is_heading {
            in_action = false;
        }
        if in_action {
            action.push(line);
        } else {
            rest.push(line);
        }
    }
    (
        action.join("\n").trim().to_string(),
        rest.join("\n").trim().to_string(),
    )
}

#[cfg(test)]
mod tests {
    use super::split_action_required;

    #[test]
    fn separates_the_action_subsection() {
        let body = "### Action required\n\n- do it\n\n### Changed\n\n- faster";
        let (action, rest) = split_action_required(body);
        assert_eq!(action, "- do it");
        assert_eq!(rest, "### Changed\n\n- faster");
    }

    #[test]
    fn no_action_subsection_leaves_the_notes_whole() {
        let (action, rest) = split_action_required("- plain");
        assert_eq!(action, "");
        assert_eq!(rest, "- plain");
    }
}
