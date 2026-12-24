import 'dart:io';

import 'plan_disposition.dart';
import 'planned_file.dart';

/// What the file of [planned] holds after init applies the plan. A conflict
/// that is not [force]d keeps the file as it is.
String resultingText(PlannedFile planned, {required bool force}) {
  final content = planned.content;
  final kept = planned.disposition == PlanDisposition.conflict && !force;
  return content == null || kept
      ? File(planned.path).readAsStringSync()
      : content;
}
