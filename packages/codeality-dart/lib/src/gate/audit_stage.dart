import 'package:path/path.dart' as p;

import 'find_lockfile.dart';
import 'infrastructure_failure.dart';
import 'resolved_path.dart';
import 'run_tool.dart';
import 'stage_kind.dart';
import 'stage_result.dart';
import 'stage_status.dart';
import 'tool_run.dart';

/// `osv-scanner` over the project's `pubspec.lock`, the one at the root for a
/// workspace member: `dart pub` has no audit command.
Future<StageResult> auditStage(
  String projectRoot, {
  Map<String, String>? environment,
}) async {
  const name = 'audit';
  final root = resolvedPath(projectRoot);
  final lockfile = findLockfile(root);
  final shown = lockfile == null
      ? 'pubspec.lock'
      : p.relative(lockfile.path, from: root);
  if (lockfile == null || !lockfile.existsSync()) {
    return infrastructureFailure(
      name,
      StageKind.required,
      ToolRun(
        command: 'osv-scanner scan --lockfile $shown',
        exitCode: -1,
        stdout: '',
        stderr: lockfile == null
            ? 'pubspec.yaml has resolution: workspace, but no parent '
                  'pubspec.yaml lists this package under workspace'
            : '$shown is missing; run pub get',
      ),
    );
  }
  final run = await runTool(
    'osv-scanner',
    ['scan', '--lockfile', shown],
    workingDirectory: root,
    environment: environment,
  );
  if (run.missing || (run.exitCode != 0 && run.exitCode != 1)) {
    return infrastructureFailure(name, StageKind.required, run);
  }
  return StageResult(
    name: name,
    kind: StageKind.required,
    command: run.command,
    status: run.exitCode == 0 ? StageStatus.passed : StageStatus.findings,
    exitCode: run.exitCode,
    detail: run.exitCode == 0
        ? 'no known vulnerabilities'
        : run.stdout.trim().split('\n').take(20).join('\n'),
    newCount: run.exitCode == 0 ? 0 : 1,
  );
}
