import 'package:path/path.dart' as p;

/// [glob], written relative to [projectRoot], as one that matches only below
/// that root. jscpd matches `**/build/**` against absolute paths, so without
/// the anchor a checkout under a directory called `build` is ignored whole.
String anchoredGlob(String projectRoot, String glob) {
  // One-character classes, because a backslash is a separator on Windows.
  final literalRoot = p.posix
      .joinAll(p.split(projectRoot))
      .replaceAllMapped(RegExp(r'[*?\[\]{}]'), (match) => '[${match[0]}]');
  return p.posix.join(literalRoot, glob);
}
