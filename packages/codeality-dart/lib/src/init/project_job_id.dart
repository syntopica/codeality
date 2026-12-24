import 'package:path/path.dart' as p;

/// The CI job id for a project: `dart-` plus its repository-relative path
/// with everything but ASCII letters, digits and `-` turned into `-`. GitHub
/// rejects the whole workflow when one id holds a space or a dot.
String projectJobId(String repoRoot, String projectRoot) {
  final relative = p.relative(projectRoot, from: repoRoot);
  if (relative == '.') return 'dart';
  return 'dart-${relative.replaceAll(RegExp('[^A-Za-z0-9-]'), '-')}';
}
