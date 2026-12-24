import 'package:yaml/yaml.dart';
import 'package:yaml_edit/yaml_edit.dart';

import 'default_analyzer_excludes.dart';
import 'lints_include.dart';

/// Set the include and add missing excludes in [text], which parses to
/// [document], keeping everything else. Returns the edited text and what changed, or null when the include
/// is a list this cannot rewrite safely.
(String, List<String>)? mergeAnalysisOptions(
  String text,
  YamlMap document, {
  required bool flutter,
}) {
  final editor = YamlEditor(text);
  final changes = <String>[];
  final include = lintsInclude(flutter: flutter);
  final current = document['include'];
  if (current is YamlList) {
    if (!current.contains(include)) return null;
  } else if (current != include) {
    editor.update(['include'], include);
    changes.add(
      current == null ? 'include $include' : 'include $current -> $include',
    );
  }
  final analyzer = document['analyzer'];
  final existing = analyzer is YamlMap ? analyzer['exclude'] : null;
  final missing = [
    for (final glob in defaultAnalyzerExcludes(flutter: flutter))
      if (existing is! YamlList || !existing.contains(glob)) glob,
  ];
  if (missing.isNotEmpty) {
    if (analyzer is! YamlMap) {
      editor.update(['analyzer'], {'exclude': missing});
    } else if (existing is! YamlList) {
      editor.update(['analyzer', 'exclude'], missing);
    } else {
      for (final glob in missing) {
        editor.appendToList(['analyzer', 'exclude'], glob);
      }
    }
    changes.add('exclude ${missing.join(', ')}');
  }
  return (editor.toString(), changes);
}
