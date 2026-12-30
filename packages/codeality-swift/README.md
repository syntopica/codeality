# codeality-swift

Strict quality gate for Swift sources: one unit per file, file-size caps, banned
grab-bag names, no inline SQL, `swift format`, optional `swiftlint`, and
duplicate detection, with a debt baseline so an existing codebase can adopt it
without a rewrite. Works on plain directories of `.swift` files; no
`Package.swift` is needed in the project it checks. Runs on macOS and Linux.

Every directory listed under `roots` in `codeality-swift.yaml` must exist, or
the check exits 2 and names it. A missing `test-roots` entry is only a warning.

## Install

Each release tagged `codeality-swift-v<version>` carries binaries for Linux
(x86_64 and aarch64, no Swift runtime needed) and macOS (arm64), with a
`SHA256SUMS` file. Releases before 0.3.1 are source only.

The Linux binaries need glibc 2.38 or later and the libstdc++ of GCC 13 or
later: Ubuntu 24.04 and Debian 13 run them, Ubuntu 22.04 and Debian 12 do not.
On an older system, build from source.

```sh
version=0.3.1
file="codeality-swift-linux-$(uname -m).tar.gz" # macos-arm64 on a Mac
release="https://github.com/syntopica/codeality/releases/download/codeality-swift-v$version"
curl -fsSLO "$release/$file" -O "$release/SHA256SUMS"
sha256sum --check --ignore-missing SHA256SUMS # shasum -a 256 on a Mac
tar -xzf "$file"
./codeality-swift --version
```

The checksums come from the same release, so they catch a damaged download and
not a replaced binary. The binaries also carry a build attestation, which the
GitHub CLI (2.49 or later, signed in) verifies:

```sh
gh attestation verify "$file" --repo syntopica/codeality \
  --signer-workflow syntopica/codeality/.github/workflows/publish-swift.yml \
  --source-ref "refs/tags/codeality-swift-v$version"
```

The `format` stage of `gate` still needs `swift format`, which comes with a
Swift 6 toolchain. The CI job `codeality-swift init --ci` writes installs the
binary of its own version, and fails unless its attestation verifies.

## Releasing

Set `packageVersion` and date the `CHANGELOG.md` entry. Rehearse with
`gh workflow run publish-swift.yml`, which tests, builds and runs each binary on
a clean host and publishes nothing. Once it is green, push the tag
`codeality-swift-v<version>`: the same workflow then attests the binaries and
attaches them to the release.

The full surface is described as it lands; see `CHANGELOG.md`.
