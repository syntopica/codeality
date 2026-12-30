import 'package:path/path.dart' as p;

import 'path_job_id.dart';

/// The CI job id a project asks for, from its repository-relative path.
String projectJobId(String repoRoot, String projectRoot) =>
    pathJobId(p.relative(projectRoot, from: repoRoot));
