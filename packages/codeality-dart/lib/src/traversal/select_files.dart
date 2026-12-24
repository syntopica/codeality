import 'dart:io';

import 'package:path/path.dart' as p;

import '../config/config_error.dart';
import 'is_within_any.dart';
import 'target_path.dart';

/// The [files] named by the path [arguments], or all of them without any.
///
/// Hooks pass staged files, so an existing `.dart` file the configuration
/// leaves out is reported through [warn] and skipped. Any other argument that
/// names no file is an error: a typo would otherwise check nothing and pass.
List<String> selectFiles(
  String projectRoot,
  List<String> files,
  List<String> arguments, {
  required void Function(String) warn,
}) {
  if (arguments.isEmpty) return files;
  final targets = <String>[];
  for (final argument in arguments) {
    final target = targetPath(projectRoot, argument);
    if (files.any((path) => isWithinAny(path, [target]))) {
      targets.add(target);
    } else if (argument.endsWith('.dart') &&
        File(p.join(projectRoot, argument)).existsSync()) {
      warn('$argument not checked: outside the configured roots or excluded');
    } else {
      throw ConfigError(
        'path "$argument" matches no Dart file under the configured roots; '
        'paths are relative to the project root',
      );
    }
  }
  return files.where((path) => isWithinAny(path, targets)).toList();
}
