import '../baseline/baseline_file.dart';
import '../config/dart_config.dart';
import '../traversal/require_source_root.dart';
import 'analyze_stage.dart';
import 'audit_stage.dart';
import 'duplicates_stage.dart';
import 'format_stage.dart';
import 'gate_stage.dart';
import 'structure_stage.dart';
import 'test_stage.dart';

/// The spec's stage order: format, analyze, structure, duplicates, test,
/// audit. Throws before the first one when no source root exists: without a
/// path `dart format` would read standard input instead.
List<GateStage> defaultGateStages(
  String projectRoot,
  DartConfig config,
  BaselineFile? baseline,
) {
  requireSourceRoot(projectRoot, config);
  return [
    () => formatStage(projectRoot, config),
    () => analyzeStage(projectRoot, baseline),
    () => structureStage(projectRoot, config, baseline),
    () => duplicatesStage(projectRoot, config, baseline),
    () => testStage(projectRoot, config),
    () => auditStage(projectRoot),
  ];
}
