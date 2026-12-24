import 'dart:io';

import 'package:path/path.dart' as p;

import 'config_error.dart';
import 'config_reader.dart';
import 'dart_config.dart';
import 'load_yaml_file.dart';
import 'normalize_roots.dart';
import 'reject_duplicate_role_claims.dart';
import 'reject_invalid_globs.dart';
import 'reject_unknown_keys.dart';
import 'supported_schema_version.dart';

/// Load `codeality-dart.yaml` from [projectRoot], or the defaults when it is
/// absent.
DartConfig loadConfig(String projectRoot) {
  final parsed = loadYamlFile(File(p.join(projectRoot, 'codeality-dart.yaml')));
  if (parsed != null && parsed is! Map) {
    throw const ConfigError('codeality-dart.yaml must be a mapping');
  }
  final document = (parsed as Map?)?.cast<Object?, Object?>() ?? const {};
  rejectUnknownKeys(document);
  final read = ConfigReader(document);
  final schemaVersion = read.integer('schema-version', supportedSchemaVersion);
  if (schemaVersion != supportedSchemaVersion) {
    throw ConfigError(
      'codeality-dart.yaml has schema-version $schemaVersion; this release '
      'reads schema-version $supportedSchemaVersion',
    );
  }
  final roles = {
    'entrypoint': read.strings('roles.entrypoint', const [
      'lib/main.dart',
      'bin/*.dart',
    ]),
    'data': read.strings('roles.data', const []),
    'generated': read.strings('roles.generated', const []),
  };
  rejectDuplicateRoleClaims(roles);
  final sqlGlobs = read.strings('sql-globs', const ['**/*.drift', '**/*.sql']);
  for (final MapEntry(key: role, value: globs) in roles.entries) {
    rejectInvalidGlobs('roles.$role', globs);
  }
  rejectInvalidGlobs('sql-globs', sqlGlobs);
  return DartConfig(
    schemaVersion: schemaVersion,
    sourceRoots: normalizeRoots(
      projectRoot,
      read.strings('source-roots', const ['lib', 'bin']),
    ),
    testRoots: normalizeRoots(
      projectRoot,
      read.strings('test-roots', const ['test', 'integration_test']),
    ),
    respectGitignore: read.boolean('respect-gitignore', true),
    coverageThreshold: read.within(
      'coverage-threshold',
      read.integer('coverage-threshold', 80),
      0,
      100,
    ),
    testBudgetSeconds: read.within(
      'test-budget-seconds',
      read.integer('test-budget-seconds', 300),
      0,
    ),
    maxFileLines: read.within(
      'limits.max-file-lines',
      read.integer('limits.max-file-lines', 150),
      1,
    ),
    testMaxFileLines: read.within(
      'limits.test-max-file-lines',
      read.integer('limits.test-max-file-lines', 300),
      1,
    ),
    roles: roles,
    sqlGlobs: sqlGlobs,
    duplicatesMinTokens: read.within(
      'duplicates.min-tokens',
      read.optionalInteger('duplicates.min-tokens'),
      1,
    ),
    duplicatesThreshold: read.within(
      'duplicates.threshold',
      read.optionalNumber('duplicates.threshold'),
      0,
      100,
    ),
  );
}
