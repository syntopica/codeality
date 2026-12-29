/**
 * The CI job id codeality-dart init gives a project: `dart-` plus its
 * repository-relative path with everything but ASCII letters, digits and `-`
 * turned into `-`, as `project_job_id.dart` of codeality-dart writes it.
 */
export function dartJobId(projectPath) {
  return projectPath === '' || projectPath === '.'
    ? 'dart'
    : `dart-${projectPath.replaceAll(/[^a-z0-9-]/gi, '-')}`
}
