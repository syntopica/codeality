import '../config/config_error.dart';
import '../config/dart_config.dart';
import 'root_files.dart';

/// Throw when all the [roots] together hold no file to check: nothing was
/// read, so nothing may pass. One empty root beside a full one is normal.
void requireDartFiles(DartConfig config, List<RootFiles> roots) {
  if (roots.any((root) => root.visible.isNotEmpty)) return;
  final hidden = {for (final root in roots) ...root.hidden};
  final links = {for (final root in roots) ...root.linkedDirectories};
  final names = [...config.sourceRoots, ...config.testRoots].join(', ');
  final gitHint = hidden.isEmpty
      ? ''
      : '; git hides the ${hidden.length} found there, set '
            'respect-gitignore: false in codeality-dart.yaml to check them';
  final linkHint = links.isEmpty
      ? ''
      : '; linked directories are not followed (${links.join(', ')}), name '
            'one as a root to check it';
  throw ConfigError('no Dart file to check under $names$gitHint$linkHint');
}
