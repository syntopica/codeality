import 'dart:convert';
import 'dart:io';

import '../baseline/infrastructure_error.dart';
import '../gate/executable_for.dart';
import 'git_location_variables.dart';
import 'is_in_git_work_tree.dart';

/// The paths under [directory], relative to it, that git does not ignore, or
/// null when no repository holds it. Git lists only what lies under the
/// directory it runs in, so ask once for each root.
Set<String>? gitVisibleFiles(
  String directory, {
  Map<String, String>? environment,
}) {
  if (!isInGitWorkTree(directory)) return null;
  // Checking everything instead would make the findings depend on the machine.
  Never fail(String reason) => throw InfrastructureError(
    'git could not list the files in $directory: $reason; install or repair '
    'git, or set respect-gitignore: false in codeality-dart.yaml',
  );
  final ProcessResult result;
  try {
    result = Process.runSync(
      executableFor('git', environment),
      ['ls-files', '--cached', '--others', '--exclude-standard', '-z'],
      workingDirectory: directory,
      environment: {...environment ?? Platform.environment}
        ..removeWhere((name, _) => gitLocationVariables.contains(name)),
      includeParentEnvironment: false,
      stdoutEncoding: const Utf8Codec(allowMalformed: true),
    );
  } on ProcessException catch (error) {
    fail(error.message);
  }
  if (result.exitCode != 0) fail((result.stderr as String).trim());
  return (result.stdout as String)
      .split('\u0000')
      .where((path) => path.isNotEmpty)
      .toSet();
}
