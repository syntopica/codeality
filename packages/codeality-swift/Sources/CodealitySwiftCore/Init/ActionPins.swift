/// The actions and image the generated job pins, by commit SHA or digest,
/// as codeality-dart's job does.
enum ActionPins {
  static let checkout = "actions/checkout@3d3c42e5aac5ba805825da76410c181273ba90b1 # v7.0.1"
  static let node = "actions/setup-node@8fccf151e3ba8038c300f83b40c8fd1e94f9c5ce # v7.2.0"
  static let nodeVersion = "22"
  static let swiftImage =
    "swift:6.4.1-noble@sha256:19cbe56bdaec1918f7cf5fdeba42b9bd55bdd8a6149c9990d0e0e3a89a127d63"
  /// gh verifies the build attestation; the image carries none.
  static let ghVersion = "2.108.0"
  static let ghSha256Amd64 = "09e70fd99387e52be0194131aafbac111d3404970ccc0a936f77654bba5f691e"
  static let ghSha256Arm64 = "46bb1b078dc84ce817b6a14dc1eeb3e1d7c7e6c16f61a84b73ed8a2f4466df02"
}
