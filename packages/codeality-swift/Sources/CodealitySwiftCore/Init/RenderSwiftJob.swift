/// The gate job, as text indented to sit under `jobs:`. It installs the Linux
/// binary of its release, checked against that release's checksums, and keeps
/// the toolchain image for `swift format`.
func renderSwiftJob(jobId: String, workingDirectory: String) -> String {
  let release =
    "https://github.com/syntopica/codeality/releases/download/codeality-swift-v\(packageVersion)"
  return """
      \(jobId):
        name: \(yamlScalar("codeality-swift (\(workingDirectory))"))
        runs-on: ubuntu-latest
        container: \(ActionPins.swiftImage)
        defaults:
          run:
            working-directory: \(yamlScalar(workingDirectory))
        steps:
          - uses: \(ActionPins.checkout)
            with:
              persist-credentials: false
          - uses: \(ActionPins.node)
            with:
              node-version: \(ActionPins.nodeVersion)
              package-manager-cache: false
          - name: Install codeality-swift
            run: |
              apt-get update -qq
              apt-get install -qq -y --no-install-recommends ca-certificates curl
              cd "$RUNNER_TEMP"
              file="codeality-swift-linux-$(uname -m).tar.gz"
              curl -fsSL --retry 3 --remote-name-all "\(release)/$file" "\(release)/SHA256SUMS"
              sha256sum --check --ignore-missing SHA256SUMS
              tar -xzf "$file"
          - name: Run the gate
            run: '"$RUNNER_TEMP/codeality-swift" gate'

    """
}
