import 'dart:convert';

/// The framework version `flutter --version --machine` printed, or null when
/// [stdout] holds no such document. Flutter and FVM may print a banner first,
/// so the JSON starts at the first line that opens an object.
String? flutterFrameworkVersion(String stdout) {
  final start = stdout.indexOf(RegExp(r'^\s*\{', multiLine: true));
  final end = stdout.lastIndexOf('}');
  if (start < 0 || end < start) return null;
  try {
    final document = jsonDecode(stdout.substring(start, end + 1));
    final version = document is Map ? document['frameworkVersion'] : null;
    return version is String ? version : null;
  } on FormatException {
    return null;
  }
}
