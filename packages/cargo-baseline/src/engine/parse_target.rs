use std::path::PathBuf;

use serde_json::Value;

use super::package_target::PackageTarget;
use super::string_list::string_list;

/// One entry of a package's `targets` in `cargo metadata` output.
pub fn parse_target(target: &Value) -> Option<PackageTarget> {
    Some(PackageTarget {
        name: target.get("name")?.as_str()?.to_owned(),
        kinds: string_list(target.get("kind")?),
        src_path: PathBuf::from(target.get("src_path")?.as_str()?),
        doctest: target
            .get("doctest")
            .and_then(Value::as_bool)
            .unwrap_or(false),
    })
}
