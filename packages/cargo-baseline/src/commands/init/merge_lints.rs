use toml::Table;

use super::{Disposition, PlannedFile};

/// The manifest `text` at `path` with `addition`, a lint table, appended in
/// CRLF when every line of the file ends so. A layout that cannot take one, such as
/// `workspace = { .. }` on one line, is left as it is: Cargo would no longer
/// read the project.
pub fn merge_lints(path: String, text: &str, addition: &str) -> PlannedFile {
    let mut merged = format!("{}\n{addition}", text.trim_end());
    let crlf = text.contains("\r\n") && !text.replace("\r\n", "").contains('\n');
    if crlf {
        merged = merged.replace("\r\n", "\n").replace('\n', "\r\n");
    }
    let readable = merged.parse::<Table>().is_ok();
    PlannedFile {
        path,
        disposition: if readable {
            Disposition::Merge
        } else {
            Disposition::Unchanged
        },
        detail: if readable {
            "adds the lint table"
        } else {
            "its layout takes no lint table; merge workspace-lints.toml by hand"
        }
        .to_owned(),
        content: readable.then_some(merged),
    }
}
