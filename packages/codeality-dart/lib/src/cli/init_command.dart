import 'dart:io';

import 'package:args/command_runner.dart';
import 'package:path/path.dart' as p;

import '../gate/is_flutter_project.dart';
import '../init/apply_init.dart';
import '../init/local_sdk_version.dart';
import '../init/plan_disposition.dart';
import '../init/plan_init.dart';
import '../init/render_plan_json.dart';
import '../report/exit_code.dart';
import 'project_root.dart';
import 'reject_arguments.dart';

/// `codeality-dart init`: plan by default, merge on request, never shadow.
final class InitCommand extends Command<int> {
  InitCommand(this._out) {
    argParser
      ..addOption('project', help: 'Project root (default: current directory).')
      ..addFlag(
        'check',
        negatable: false,
        help: 'Write nothing, also with --apply or --force; exit 2 on a conflict.',
      )
      ..addFlag('apply', negatable: false, help: 'Write creates and merges.')
      ..addFlag('force', negatable: false, help: 'Also replace conflicts.')
      ..addFlag(
        'json',
        negatable: false,
        help: 'Print one JSON object per planned file.',
      )
      ..addFlag('ci', negatable: false, help: 'Also merge the CI job.')
      ..addOption(
        'profile',
        allowed: ['app', 'package'],
        help: 'Default: app for Flutter projects, package otherwise.',
      );
  }

  final IOSink _out;

  @override
  String get name => 'init';

  @override
  String get description => 'Merge codeality config into a project.';

  @override
  Future<int> run() async {
    rejectArguments(this);
    final results = argResults!;
    final root = projectRoot(results);
    final profile =
        results.option('profile') ??
        (isFlutterProject(root) ? 'app' : 'package');
    final force = results.flag('force');
    final plan = planInit(
      root,
      profile: profile,
      ciSdkVersion: results.flag('ci') ? localSdkVersion(root) : null,
      force: force,
    );
    final json = results.flag('json');
    for (final planned in plan) {
      if (json) {
        _out.writeln(renderPlanJson(planned, root));
        continue;
      }
      final shown = p.isWithin(root, planned.path)
          ? p.relative(planned.path, from: root)
          : planned.path;
      _out.writeln(
        '${planned.disposition.name.padLeft(9)}  $shown  (${planned.detail})',
      );
    }
    final check = results.flag('check');
    if (!check && (results.flag('apply') || force)) {
      final written = applyInit(plan, force: force);
      if (!json) _out.writeln('wrote ${written.length} files');
    }
    final conflict = plan.any((f) => f.disposition == PlanDisposition.conflict);
    if (conflict && check) return ExitCode.configuration.value;
    return ExitCode.ok.value;
  }
}
