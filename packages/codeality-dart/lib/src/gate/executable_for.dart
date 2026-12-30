import 'dart:io';

import 'package:path/path.dart' as p;

/// What to start for [name] under [environment]. On macOS `Process.run` looks
/// the name up on the parent's `PATH`, not on the one it is given, so a given
/// `PATH` is searched here. Throws a [ProcessException], as starting a missing
/// tool does, when it does not hold [name].
String executableFor(String name, Map<String, String>? environment) {
  final path = environment?['PATH'];
  if (path == null) return name;
  for (final directory in path.split(Platform.isWindows ? ';' : ':')) {
    final candidate = p.join(directory, name);
    if (directory.isNotEmpty && File(candidate).existsSync()) return candidate;
  }
  throw ProcessException(name, const [], '$name is not on PATH');
}
