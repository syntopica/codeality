#!/usr/bin/env bash
# Builds the release binary of this host's platform and packs it as
# <output-directory>/codeality-swift-<linux|macos>-<uname -m>.tar.gz.
set -euo pipefail

if [ "$#" -ne 1 ]; then
  echo "usage: package-binary.sh <output-directory>" >&2
  exit 2
fi

package="$(cd "$(dirname "$0")/.." && pwd)"
platform=macos
build=(swift build -c release --package-path "$package")
if [ "$(uname -s)" = Linux ]; then
  platform=linux
  # A host that installs the binary need not have the Swift runtime.
  build+=(--static-swift-stdlib)
fi

"${build[@]}"
mkdir -p "$1"
tar -czf "$1/codeality-swift-$platform-$(uname -m).tar.gz" \
  -C "$("${build[@]}" --show-bin-path)" codeality-swift
