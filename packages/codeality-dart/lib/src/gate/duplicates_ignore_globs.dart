import '../assets/jscpd_defaults.dart';
import '../config/dart_config.dart';
import '../roles/default_generated_globs.dart';

/// The project-relative globs the duplicates stage does not scan: the shared
/// defaults and the generated files.
List<String> duplicatesIgnoreGlobs(DartConfig config) => [
  ...JscpdDefaults.ignore,
  ...defaultGeneratedGlobs,
  ...?config.roles['generated'],
];
