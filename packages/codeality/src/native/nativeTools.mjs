/**
 * The baseline tool of each ecosystem with an `init` of its own: the name
 * its registry knows it by, and how to get it. `codeality install` asks that
 * `init` what to write and never plans those files itself.
 */
export const NATIVE_TOOLS = {
  python: { name: 'syntopica-codeality-py' },
  dart: { name: 'codeality_dart' },
  go: { name: 'github.com/syntopica/codeality/packages/codeality-go' },
  // Neither has a registry with binaries, and building one takes minutes, so
  // these two have to be installed.
  swift: {
    name: 'codeality-swift',
    setup:
      'build codeality-swift from https://github.com/syntopica/codeality and put it on PATH',
  },
  rust: {
    name: 'cargo-baseline',
    setup:
      'cargo install --locked --git https://github.com/syntopica/codeality --tag cargo-baseline-v<version> cargo-baseline',
  },
}
