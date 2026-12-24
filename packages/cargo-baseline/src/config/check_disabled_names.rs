use anyhow::bail;

use super::baseline_config::BaselineConfig;
use super::rule_names::RULE_NAMES;
use super::tip_names::TIP_NAMES;

/// Fails on an entry of `disabled_rules` or `disabled_tips` that names nothing.
/// Left alone it switches nothing off, and the rule it was meant for goes on
/// reporting.
pub fn check_disabled_names(cfg: &BaselineConfig) -> anyhow::Result<()> {
    let rules = (
        "disabled_rules",
        "rule",
        &cfg.disabled_rules,
        &RULE_NAMES[..],
    );
    let tips = ("disabled_tips", "tip", &cfg.disabled_tips, &TIP_NAMES[..]);
    for ((key, kind, entries, valid), (other_key, other_kind, _, other)) in
        [(rules, tips), (tips, rules)]
    {
        for name in entries.iter().map(String::as_str) {
            if valid.contains(&name) {
                continue;
            }
            if name == "parse-error" {
                bail!(
                    "{key}: `parse-error` cannot be disabled, a file that does not parse was not \
                     checked"
                );
            }
            if other.contains(&name) {
                bail!("{key}: `{name}` is a {other_kind}, so it goes in `{other_key}`");
            }
            bail!(
                "{key}: `{name}` is not a {kind}; the {kind}s are {}",
                valid.join(", ")
            );
        }
    }
    Ok(())
}

#[cfg(test)]
#[allow(clippy::unwrap_used)]
mod tests {
    use super::*;

    fn error(rules: &[&str], tips: &[&str]) -> Option<String> {
        let owned = |names: &[&str]| names.iter().map(|name| (*name).to_owned()).collect();
        let cfg = BaselineConfig {
            disabled_rules: owned(rules),
            disabled_tips: owned(tips),
            ..BaselineConfig::default()
        };
        check_disabled_names(&cfg).err().map(|err| err.to_string())
    }

    #[test]
    fn accepts_every_name_of_the_readme() {
        let readme = include_str!("../../README.md");
        let names = |title: &str| -> Vec<&str> {
            let (_, section) = readme.split_once(title).unwrap();
            section
                .lines()
                .skip(1)
                .take_while(|line| !line.starts_with('#'))
                .filter_map(|line| line.strip_prefix("| `")?.split('`').next())
                .collect()
        };
        let (rules, tips) = (names("### Rules"), names("### Tips"));
        assert_eq!(
            (rules.len(), tips.len()),
            (RULE_NAMES.len(), TIP_NAMES.len())
        );
        assert_eq!(error(&rules, &tips), None);
    }

    #[test]
    fn an_unknown_name_lists_the_valid_ones() {
        let rule = error(&["no-inline-sql", "one-primary-units"], &[]).unwrap();
        assert!(rule.contains("`one-primary-units` is not a rule"), "{rule}");
        assert!(rule.contains("one-primary-unit, "), "{rule}");
        let tip = error(&[], &["nope"]).unwrap();
        assert!(tip.contains("`nope` is not a tip"), "{tip}");
        assert!(tip.contains("unwrap-density"), "{tip}");
    }

    #[test]
    fn a_name_of_the_other_list_says_where_it_goes() {
        let tip = error(&["rusqlite"], &[]).unwrap();
        assert!(
            tip.contains("is a tip, so it goes in `disabled_tips`"),
            "{tip}"
        );
        let rule = error(&[], &["no-inline-sql"]).unwrap();
        assert!(
            rule.contains("is a rule, so it goes in `disabled_rules`"),
            "{rule}"
        );
    }

    #[test]
    fn a_parse_error_cannot_be_disabled() {
        assert!(
            error(&["parse-error"], &[])
                .unwrap()
                .contains("cannot be disabled")
        );
    }
}
