import 'dart:io';

import 'package:path/path.dart' as p;
import 'package:yaml/yaml.dart';
import 'package:yaml_edit/yaml_edit.dart';

import '../config/config_error.dart';
import '../config/load_yaml_file.dart';
import 'codeality_lints_constraint.dart';
import 'plan_disposition.dart';
import 'planned_file.dart';
import 'superseded_lint_packages.dart';

/// Add codeality_lints to `dev_dependencies` and drop the lint packages it
/// supersedes, except those in [keep], which analysis_options.yaml still
/// includes. An existing codeality_lints entry, whatever its source, is
/// left alone.
PlannedFile planPubspec(String projectRoot, {Set<String> keep = const {}}) {
  final path = p.join(projectRoot, 'pubspec.yaml');
  final file = File(path);
  if (!file.existsSync()) {
    throw ConfigError(
      'no pubspec.yaml in $projectRoot; run init in a Dart package, or pass '
      '--project',
    );
  }
  final document = loadYamlFile(file);
  if (document is! YamlMap) {
    throw const ConfigError('pubspec.yaml must be a mapping');
  }
  final text = file.readAsStringSync();
  final dev = document['dev_dependencies'];
  if (dev is YamlMap && dev.containsKey('codeality_lints')) {
    return PlannedFile(path, PlanDisposition.unchanged, 'already depends');
  }
  final editor = YamlEditor(text);
  final removed = <String>[];
  final kept = <String>[];
  if (dev is YamlMap) {
    // Add before removing: emptying a block map turns it into flow style.
    editor.update([
      'dev_dependencies',
      'codeality_lints',
    ], codealityLintsConstraint);
    for (final package in supersededLintPackages) {
      if (!dev.containsKey(package)) continue;
      if (keep.contains(package)) {
        kept.add(package);
        continue;
      }
      editor.remove(['dev_dependencies', package]);
      removed.add(package);
    }
  } else {
    editor.update(
      ['dev_dependencies'],
      {'codeality_lints': codealityLintsConstraint},
    );
  }
  return PlannedFile(
    path,
    PlanDisposition.merge,
    [
      'add codeality_lints $codealityLintsConstraint',
      if (removed.isNotEmpty) 'remove ${removed.join(', ')}',
      if (kept.isNotEmpty)
        'keep ${kept.join(', ')}, which analysis_options.yaml includes',
      'run pub get',
    ].join('; '),
    editor.toString(),
  );
}
