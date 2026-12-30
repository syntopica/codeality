import 'dart:io';

import '../baseline/infrastructure_error.dart';
import '../gate/executable_for.dart';
import '../gate/is_flutter_project.dart';
import 'flutter_framework_version.dart';

/// The installed Flutter version for a Flutter project, else the Dart SDK
/// version, so CI pins what the project was set up with. A project set up
/// with FVM may have only `fvm flutter`.
String localSdkVersion(String projectRoot, {Map<String, String>? environment}) {
  if (!isFlutterProject(projectRoot)) return Platform.version.split(' ').first;
  for (final command in const [
    ['flutter'],
    ['fvm', 'flutter'],
  ]) {
    try {
      final result = Process.runSync(
        executableFor(command.first, environment),
        [...command.skip(1), '--version', '--machine'],
        workingDirectory: projectRoot,
        environment: environment,
      );
      final version = flutterFrameworkVersion(result.stdout as String);
      if (result.exitCode == 0 && version != null) return version;
    } on ProcessException {
      // Not installed; the next command may be.
    }
  }
  // Never the Dart version instead: CI would ask for a Flutter release that
  // does not exist.
  throw const InfrastructureError(
    'init --ci pins the installed Flutter version, but neither '
    '`flutter --version --machine` nor `fvm flutter --version --machine` '
    'reported one; put flutter on PATH, or run init without --ci',
  );
}
