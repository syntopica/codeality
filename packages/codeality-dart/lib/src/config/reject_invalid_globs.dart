import '../roles/project_glob.dart';
import 'config_error.dart';

/// Throw when one of the [globs] listed under [key] does not parse, before any
/// file is matched against it.
void rejectInvalidGlobs(String key, List<String> globs) {
  for (final glob in globs) {
    try {
      projectGlob(glob);
    } on FormatException catch (error) {
      throw ConfigError(
        '"$key" holds the invalid glob "$glob": ${error.message}',
      );
    }
  }
}
