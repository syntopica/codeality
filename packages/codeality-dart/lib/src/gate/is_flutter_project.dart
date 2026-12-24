import 'dart:io';

import 'package:path/path.dart' as p;

import '../config/load_yaml_file.dart';

/// Whether the project's pubspec depends on the Flutter SDK.
bool isFlutterProject(String projectRoot) {
  final document = loadYamlFile(File(p.join(projectRoot, 'pubspec.yaml')));
  final dependencies = document is Map ? document['dependencies'] : null;
  final flutter = dependencies is Map ? dependencies['flutter'] : null;
  return flutter is Map && flutter['sdk'] == 'flutter';
}
