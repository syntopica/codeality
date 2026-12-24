import '../config/config_error.dart';
import 'is_within_any.dart';
import 'target_path.dart';

/// The [files] named by the path [arguments], or all of them without any. An
/// argument that names no file is an error: a typo would otherwise check
/// nothing and pass.
List<String> selectFiles(
  String projectRoot,
  List<String> files,
  List<String> arguments,
) {
  final targets = <String>[];
  for (final argument in arguments) {
    final target = targetPath(projectRoot, argument);
    if (!files.any((path) => isWithinAny(path, [target]))) {
      throw ConfigError(
        'path "$argument" matches no Dart file under the configured roots; '
        'paths are relative to the project root',
      );
    }
    targets.add(target);
  }
  return files.where((path) => isWithinAny(path, targets)).toList();
}
