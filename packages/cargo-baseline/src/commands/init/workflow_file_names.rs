/// The names init may give the workflow of the project in `directory`, in
/// order of preference. `baseline.yml` belongs to the first project of a
/// repository; the next ones are named after their directory, with a number
/// when two directories read the same (`a/b` and `a-b`).
pub fn workflow_file_names(directory: &str) -> impl Iterator<Item = String> {
    let kept = |c: char| c.is_alphanumeric() || matches!(c, '_' | '.');
    let words: Vec<&str> = directory
        .split(|c| !kept(c))
        .filter(|word| !word.is_empty())
        .collect();
    let name = if words.is_empty() {
        "root".to_owned()
    } else {
        words.join("-")
    };
    let numbered = name.clone();
    ["baseline.yml".to_owned(), format!("baseline-{name}.yml")]
        .into_iter()
        .chain((2..).map(move |number: u32| format!("baseline-{numbered}-{number}.yml")))
}

#[cfg(test)]
mod tests {
    use super::*;

    #[test]
    fn names_the_later_projects_after_their_directory() {
        let names = |directory| workflow_file_names(directory).take(3).collect::<Vec<_>>();
        assert_eq!(
            names("apps/@two"),
            [
                "baseline.yml",
                "baseline-apps-two.yml",
                "baseline-apps-two-2.yml"
            ]
        );
        assert!(names("").contains(&"baseline-root.yml".to_owned()));
    }
}
