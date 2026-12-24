import 'package:glob/glob.dart';
import 'package:path/path.dart' as p;

/// [pattern] compiled for project-relative POSIX paths. Throws a
/// [FormatException] when it is not a glob.
Glob projectGlob(String pattern) => Glob(pattern, context: p.posix);
