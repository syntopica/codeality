use std::path::PathBuf;

use serde::{Deserialize, Serialize};

/// A test binary as `cargo test` would have started it.
#[derive(Debug, Serialize, Deserialize)]
pub struct RecordedBinary {
    pub argv: Vec<String>,
    pub dir: PathBuf,
    pub env: Vec<(String, String)>,
}

impl RecordedBinary {
    pub fn program(&self) -> &str {
        self.argv.first().map_or("", String::as_str)
    }

    /// `package::target`, without the hash Cargo adds to the file name.
    pub fn name(&self) -> String {
        let file = std::path::Path::new(self.program())
            .file_stem()
            .map_or_else(String::new, |stem| stem.to_string_lossy().into_owned());
        let target = file
            .rsplit_once('-')
            .map_or(file.as_str(), |(name, _)| name);
        let package = self.env.iter().find(|(key, _)| key == "CARGO_PKG_NAME");
        package.map_or_else(
            || target.to_owned(),
            |(_, package)| format!("{package}::{target}"),
        )
    }
}

#[cfg(test)]
mod tests {
    use super::*;

    #[test]
    fn the_name_has_the_package_and_no_hash() {
        let mut binary = RecordedBinary {
            argv: vec!["/t/out/api_session-0a1b2c".into()],
            dir: "/p".into(),
            env: vec![("CARGO_PKG_NAME".into(), "app".into())],
        };
        assert_eq!(binary.name(), "app::api_session");
        binary.env.clear();
        assert_eq!(binary.name(), "api_session");
    }
}
