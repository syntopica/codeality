import 'project_glob.dart';

/// Whether the project-relative [path] matches any of [globs].
bool matchesAnyGlob(String path, Iterable<String> globs) =>
    globs.any((glob) => projectGlob(glob).matches(path));
