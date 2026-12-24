import 'dart:io';

import 'package:path/path.dart' as p;

import '../config/config_error.dart';
import '../config/dart_config.dart';

/// Throw when no configured source root exists: after a rename the check
/// would read nothing and pass. A project that only has tests says so with an
/// empty `source-roots`, and then one of its test roots must exist.
void requireSourceRoot(String projectRoot, DartConfig config) {
  final (kind, roots) = config.sourceRoots.isEmpty
      ? ('test', config.testRoots)
      : ('source', config.sourceRoots);
  if (roots.any((root) => Directory(p.join(projectRoot, root)).existsSync())) {
    return;
  }
  throw ConfigError(
    'no $kind root exists (${roots.join(', ')}); set $kind-roots in '
    'codeality-dart.yaml'
    '${kind == 'source' ? ', to [] for a project with only tests' : ''}',
  );
}
