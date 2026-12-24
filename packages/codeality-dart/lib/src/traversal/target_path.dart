import 'package:path/path.dart' as p;

import '../gate/resolved_path.dart';

/// The project-relative POSIX spelling of the path [argument], which may be
/// absolute or start with `./`. A relative one is read from [projectRoot],
/// which itself is `.`.
String targetPath(String projectRoot, String argument) {
  final absolute = p.normalize(p.join(projectRoot, argument));
  if (p.equals(projectRoot, absolute) || p.isWithin(projectRoot, absolute)) {
    return p.posix.joinAll(p.split(p.relative(absolute, from: projectRoot)));
  }
  // The shell and the process may spell one directory differently through a
  // symlink, as macOS does for its temporary directories.
  final relative = p.relative(
    resolvedPath(absolute),
    from: resolvedPath(projectRoot),
  );
  return p.posix.joinAll(p.split(relative));
}
