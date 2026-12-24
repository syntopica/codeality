import '../assets/jscpd_defaults.dart';
import '../config/dart_config.dart';
import 'anchored_glob.dart';
import 'duplicates_ignore_globs.dart';

/// The jscpd configuration for the Dart project at [projectRoot]: the shared
/// defaults, the project's overrides, and the generated globs. [projectRoot]
/// has its symlinks resolved, as jscpd resolves the paths it matches.
Map<String, Object?> jscpdConfig(
  DartConfig config, {
  required String projectRoot,
  required String outputDirectory,
}) => {
  'minTokens': config.duplicatesMinTokens ?? JscpdDefaults.minTokens,
  'format': ['dart'],
  'noGitignore': !config.respectGitignore,
  // Absolute names, made project-relative by parseJscpdReport: jscpd
  // otherwise names files relative to the root it scanned.
  'absolute': true,
  'ignore': [
    for (final glob in duplicatesIgnoreGlobs(config))
      anchoredGlob(projectRoot, glob),
  ],
  'reporters': ['json'],
  'output': outputDirectory,
  'silent': true,
};
