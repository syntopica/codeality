import { inProject } from '../install/inProject.mjs'
import { lockfilesOf } from '../install/lockfilesOf.mjs'

/**
 * Moves the pin of a baseline tool to the release the finding expects: the
 * lock through the project's manager, a version written in a workflow in
 * place. `finding.data` is `{ tool, from, to, written }`, `written` being a Dart
 * activation as the workflow has it, quotes and range included. Null for a pin with no
 * version to move.
 */
export async function planToolUpgrade({ project }, finding) {
  const base = {
    check: finding.id,
    subject: finding.subject,
    project: project.path,
  }
  const command = (argv, touches) => [
    { ...base, kind: 'command', action: 'upgrade', argv, touches },
  ]
  if (project.ecosystem === 'python') {
    const tool = 'syntopica-codeality-py'
    return command(
      ['uv', 'lock', '--upgrade-package', tool],
      lockfilesOf(project.path, ['uv.lock']),
    )
  }
  const { tool, from, to, written } = finding.data ?? {}
  if (!from || !to) return null
  if (tool === 'codeality_lints') {
    return command(
      ['dart', 'pub', 'upgrade', '--major-versions', tool],
      [
        inProject(project.path, 'pubspec.yaml'),
        ...lockfilesOf(project.path, ['pubspec.lock']),
      ],
    )
  }
  const pins = {
    dart: (version) => [`codeality_dart ${version}`],
    go: (version) => [`codeality-go@v${version}`],
    // The checkout, and the cache key of the binary built from it.
    swift: (version) => [`codeality-swift-v${version}`, `}}-v${version}`],
    rust: (version) => [`cargo-baseline-v${version}`],
  }[project.ecosystem]
  const targets = pins(to)
  return [
    {
      ...base,
      kind: 'file',
      path: finding.evidence[0]?.path ?? '.github/workflows/codeality.yml',
      edit: {
        type: 'replace',
        pairs: pins(written ?? from).map((text, index) => [
          text,
          targets[index],
        ]),
      },
    },
  ]
}
