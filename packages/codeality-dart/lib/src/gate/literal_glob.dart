import 'package:path/path.dart' as p;

/// A glob that matches only [path], in POSIX form.
String literalGlob(String path) =>
    // One-character classes, because a backslash is a separator on Windows.
    p.posix
        .joinAll(p.split(path))
        .replaceAllMapped(RegExp(r'[*?\[\]{}]'), (match) => '[${match[0]}]');
