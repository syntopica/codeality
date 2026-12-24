import 'dart:io';

import 'package:path/path.dart' as p;

import '../gate/is_flutter_project.dart';
import 'included_packages.dart';
import 'plan_analysis_options.dart';
import 'plan_caller_workflow.dart';
import 'plan_ci_workflow.dart';
import 'plan_dart_config.dart';
import 'plan_pubspec.dart';
import 'planned_file.dart';
import 'project_job_id.dart';
import 'render_dart_job.dart';
import 'repository_root.dart';
import 'resulting_text.dart';

/// Everything init would do. It reads; it never writes. [ciSdkVersion] is
/// the Flutter version (Flutter projects) or Dart SDK version the CI job pins;
/// without it no CI job is planned. [force] plans for an apply that also
/// replaces the conflicts.
List<PlannedFile> planInit(
  String projectRoot, {
  required String profile,
  String? ciSdkVersion,
  bool force = false,
}) {
  final options = planAnalysisOptions(projectRoot);
  final planned = [
    options,
    planPubspec(
      projectRoot,
      keep: includedPackages(resultingText(options, force: force)),
    ),
    planDartConfig(projectRoot, profile),
  ];
  if (ciSdkVersion == null) return planned;
  // Resolved, so that a project reached through a symlink finds its repository.
  final resolved = Directory(projectRoot).resolveSymbolicLinksSync();
  final repoRoot = repositoryRoot(resolved);
  final jobId = projectJobId(repoRoot, resolved);
  final relative = p.relative(resolved, from: repoRoot);
  final jobText = renderDartJob(
    jobId: jobId,
    workingDirectory: relative,
    flutter: isFlutterProject(projectRoot),
    sdkVersion: ciSdkVersion,
  );
  return [
    ...planned,
    planCiWorkflow(repoRoot, jobId, jobText),
    ?planCallerWorkflow(repoRoot),
  ];
}
