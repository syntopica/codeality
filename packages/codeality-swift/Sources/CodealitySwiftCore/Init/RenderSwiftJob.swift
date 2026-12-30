/// The gate job, as text indented to sit under `jobs:`. It installs the Linux
/// binary of its release, checked against that release's checksums and against
/// the build attestation of the publish workflow at the release tag, so a binary
/// replaced afterwards fails the job. It keeps the toolchain image for
/// `swift format`.
func renderSwiftJob(jobId: String, workingDirectory: String) -> String {
  let release =
    "https://github.com/syntopica/codeality/releases/download/codeality-swift-v\(packageVersion)"
  let notVerified =
    "::error::$file of codeality-swift-v\(packageVersion) was not verified: gh found no build "
    + "attestation of publish-swift.yml for it, or could not ask. A binary replaced after the "
    + "release, or a release published without attestations, ends here; see the gh error above."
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
            env:
              GH_TOKEN: ${{ github.token }}
            run: |
              apt-get update -qq
              apt-get install -qq -y --no-install-recommends ca-certificates curl
              cd "$RUNNER_TEMP"
              file="codeality-swift-linux-$(uname -m).tar.gz"
              curl -fsSL --retry 3 --remote-name-all "\(release)/$file" "\(release)/SHA256SUMS"
              sha256sum --check --ignore-missing SHA256SUMS
              case "$(uname -m)" in
                x86_64) gh="gh_\(ActionPins.ghVersion)_linux_amd64" sum=\(ActionPins.ghSha256Amd64) ;;
                *) gh="gh_\(ActionPins.ghVersion)_linux_arm64" sum=\(ActionPins.ghSha256Arm64) ;;
              esac
              curl -fsSL --retry 3 -O "https://github.com/cli/cli/releases/download/v\(ActionPins.ghVersion)/$gh.tar.gz"
              echo "$sum  $gh.tar.gz" | sha256sum --check
              tar -xzf "$gh.tar.gz"
              "$gh/bin/gh" attestation verify "$file" --repo syntopica/codeality \\
                --signer-workflow syntopica/codeality/.github/workflows/publish-swift.yml \\
                --source-ref "refs/tags/codeality-swift-v\(packageVersion)" \\
                --deny-self-hosted-runners || { echo "\(notVerified)"; exit 1; }
              tar -xzf "$file"
          - name: Run the gate
            run: '"$RUNNER_TEMP/codeality-swift" gate'

    """
}
