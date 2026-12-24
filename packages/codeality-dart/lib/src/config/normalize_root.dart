import 'package:path/path.dart' as p;

import '../gate/resolved_path.dart';

/// [root] as a project-relative POSIX path when it lies in the project, however
/// it is written: paths enter fingerprints and are matched against role globs,
/// so an absolute one would differ on each machine. A root outside the project
/// keeps its spelling.
String normalizeRoot(String projectRoot, String root) {
  final absolute = p.normalize(p.join(projectRoot, root));
  for (final (project, path) in [
    (projectRoot, absolute),
    // One directory may have two absolute spellings, as macOS has for its
    // temporary directories.
    if (p.isAbsolute(root)) (resolvedPath(projectRoot), resolvedPath(absolute)),
  ]) {
    if (p.equals(project, path) || p.isWithin(project, path)) {
      return p.posix.joinAll(p.split(p.relative(path, from: project)));
    }
  }
  return p.posix.normalize(root);
}
