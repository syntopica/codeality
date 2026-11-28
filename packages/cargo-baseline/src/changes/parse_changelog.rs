use super::parse_version::parse_version;
use super::release_section::ReleaseSection;

/// Splits a changelog into versioned sections. `Unreleased` and any heading
/// without a version end the previous section and start none.
pub fn parse_changelog(text: &str) -> Vec<ReleaseSection> {
    let mut sections: Vec<(ReleaseSection, Vec<&str>)> = Vec::new();
    let mut open = false;
    for line in text.lines() {
        if let Some(heading) = line.strip_prefix("## ") {
            let label: String = heading
                .trim_start_matches('[')
                .chars()
                .take_while(|c| c.is_ascii_digit() || *c == '.')
                .collect();
            let version = parse_version(&label);
            open = version.is_some();
            if let Some(version) = version {
                let section = ReleaseSection {
                    version,
                    label,
                    body: String::new(),
                };
                sections.push((section, Vec::new()));
            }
        } else if open {
            if let Some((_, lines)) = sections.last_mut() {
                lines.push(line);
            }
        }
    }
    sections
        .into_iter()
        .map(|(mut section, lines)| {
            section.body = lines.join("\n").trim().to_string();
            section
        })
        .collect()
}

#[cfg(test)]
mod tests {
    use super::parse_changelog;

    #[test]
    fn keeps_versioned_sections_only() {
        let text = "# Log\n\n## [Unreleased]\n\n- soon\n\n## [0.2.0] - 2026-01-01\n\n- two\n\n## 0.1.0\n\n- one\n";
        let sections = parse_changelog(text);
        let labels: Vec<&str> = sections.iter().map(|s| s.label.as_str()).collect();
        assert_eq!(labels, ["0.2.0", "0.1.0"]);
        assert_eq!(sections[0].body, "- two");
    }
}
