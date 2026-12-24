import 'dart:io';

import 'infrastructure_error.dart';

/// Write [text] to [path] in one step, through a temporary file that is renamed
/// over the target: a write that fails half way, as on a full disk, leaves the
/// previous file whole. A symlink at [path] stays one: the file it names is
/// replaced, with the temporary file beside that, as a rename cannot cross file
/// systems.
void replaceFile(String path, String text) {
  final target = File(path).existsSync()
      ? File(path).resolveSymbolicLinksSync()
      : path;
  final temporary = File('$target.$pid.tmp');
  try {
    temporary
      ..writeAsStringSync(text, flush: true)
      ..renameSync(target);
  } on FileSystemException catch (error) {
    if (temporary.existsSync()) temporary.deleteSync();
    final reason = error.osError?.message ?? error.message;
    throw InfrastructureError('$path could not be written: $reason');
  }
}
