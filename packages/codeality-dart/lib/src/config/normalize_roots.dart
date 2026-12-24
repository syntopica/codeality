import 'normalize_root.dart';

/// The configured [roots] spelled the way collected paths are, so `test/`
/// and `./test` mean `test`, each named once.
List<String> normalizeRoots(String projectRoot, List<String> roots) =>
    roots.map((root) => normalizeRoot(projectRoot, root)).toSet().toList();
