import 'dart:io';

import 'package:path/path.dart' as p;

/// Write a shell script that stands in for the tool [name] in [directory],
/// which a test then puts on `PATH`.
void stubTool(String directory, String name, String body) {
  final file = File(p.join(directory, name))
    ..parent.createSync(recursive: true)
    ..writeAsStringSync('#!/bin/sh\n$body\n');
  Process.runSync('chmod', ['+x', file.path]);
}
