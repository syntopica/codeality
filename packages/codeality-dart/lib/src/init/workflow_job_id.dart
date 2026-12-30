import 'package:yaml/yaml.dart';

import 'is_numbered_job_id.dart';
import 'path_job_id.dart';

/// The job id of the project at [workingDirectory] in [workflow]. Paths that
/// differ only in punctuation, such as `apps/a-b` and `apps/a/b`, ask for one
/// id: the project that comes second gets `-2`, so it does not replace the
/// first.
String workflowJobId(String workflow, String workingDirectory) {
  final document = loadYaml(workflow);
  final jobs = document is YamlMap ? document['jobs'] : null;
  String? owner(Object? id) => switch (jobs is YamlMap ? jobs[id] : null) {
    {'defaults': {'run': {'working-directory': final String path}}} => path,
    _ => null,
  };
  final base = pathJobId(workingDirectory);
  if (jobs is YamlMap) {
    for (final id in jobs.keys.whereType<String>()) {
      if (isNumberedJobId(id, base) && owner(id) == workingDirectory) return id;
    }
  }
  var id = base;
  var number = 1;
  // Taken only by a job whose own path asks for this id; any other is a
  // conflict.
  for (
    var other = owner(id);
    other != null && isNumberedJobId(id, pathJobId(other));
    other = owner(id)
  ) {
    id = '$base-${++number}';
  }
  return id;
}
