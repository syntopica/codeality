use super::recorded_binary::RecordedBinary;

/// Print, as one JSON line, the test binary Cargo asked this runner to start,
/// with the directory and environment Cargo gave it. The binary is not run.
pub fn record_binary(argv: Vec<String>) -> anyhow::Result<()> {
    let binary = RecordedBinary {
        argv,
        dir: std::env::current_dir()?,
        env: std::env::vars_os()
            .filter_map(|(key, value)| Some((key.into_string().ok()?, value.into_string().ok()?)))
            .collect(),
    };
    println!("{}", serde_json::to_string(&binary)?);
    Ok(())
}
