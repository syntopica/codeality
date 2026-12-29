/// Run every structural rule over the project, fingerprinting each finding.
/// [only] restricts the files, and [skipped] hears of each one named there
/// that the configuration leaves out; [failFast] stops after the first file
/// with findings.
public func checkProject(
  projectRoot: String, config: SwiftConfig, only: [String] = [], failFast: Bool = false,
  skipped: (String) -> Void = { _ in }
)
  throws -> CheckResult
{
  try requireSourceRoot(projectRoot: projectRoot, config: config)
  var warnings: [String] = []
  let paths = try selectFiles(
    projectRoot: projectRoot, config: config,
    files: try collectSourceFiles(root: projectRoot, config: config) { warnings.append($0) },
    arguments: only, warn: skipped)
  var findings: [Finding] = []
  for path in paths {
    let file = try parseSourceFile(projectRoot: projectRoot, path: path, config: config)
    for finding in try checkSourceFile(file, config, warn: { warnings.append($0) }) {
      let identity = fingerprint(
        section: "structure", code: finding.code.code, path: path,
        context: fingerprintContext(finding, file.text))
      findings.append(finding.withBaseline(identity, "new"))
    }
    if failFast && !findings.isEmpty { break }
  }
  return CheckResult(
    roots: config.roots + config.testRoots, scannedFiles: paths.count,
    findings: findings.sorted(by: findingOrder), warnings: warnings)
}
