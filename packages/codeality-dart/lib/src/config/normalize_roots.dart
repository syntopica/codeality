import 'package:path/path.dart' as p;

/// The configured [roots] spelled the way collected paths are, so `test/`
/// and `./test` mean `test`, each named once.
List<String> normalizeRoots(List<String> roots) =>
    roots.map(p.posix.normalize).toSet().toList();
