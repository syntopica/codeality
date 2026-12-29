/**
 * A note when no project of a supported ecosystem was inspected, so that such
 * a run does not read like one that passed.
 */
export function noProjectFindings(projects) {
  if (projects.length) return []
  return [
    {
      id: 'projects:none',
      level: 'info',
      message:
        'no npm, Python, Rust, Go, Dart or Swift project found, so no project check ran',
    },
  ]
}
