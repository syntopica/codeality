/// The third-party actions and tools the generated workflow pins, by commit
/// SHA with the release in a comment, as this repository's own CI does.
abstract final class ActionPins {
  static const String checkout =
      'actions/checkout@3d3c42e5aac5ba805825da76410c181273ba90b1 # v7.0.1';
  static const String flutter =
      'subosito/flutter-action@65e5822761c45b7f5db6a348c78e39e77e3ff2dc # v2.24.0';
  static const String dart =
      'dart-lang/setup-dart@cee4e449d4fea02e63936d7de06aebedcd436e91 # v1.9.0';
  static const String node =
      'actions/setup-node@8fccf151e3ba8038c300f83b40c8fd1e94f9c5ce # v7.2.0';
  static const String nodeVersion = '22';
  static const String osvScannerVersion = '2.7.0';
}
