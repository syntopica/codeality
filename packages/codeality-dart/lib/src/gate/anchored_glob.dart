import 'package:path/path.dart' as p;

import 'literal_glob.dart';

/// [glob], written relative to [projectRoot], as one that matches only below
/// that root. jscpd matches `**/build/**` against absolute paths, so without
/// the anchor a checkout under a directory called `build` is ignored whole.
String anchoredGlob(String projectRoot, String glob) =>
    p.posix.join(literalGlob(projectRoot), glob);
