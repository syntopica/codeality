import { posix, relative } from 'node:path'

import { findUvLock } from '../python/findUvLock.mjs'

/**
 * Moves the pin of a baseline tool to the release the finding expects: the
 * lock through the project's manager, a version written in a workflow in
 * place. `finding.data` is `{ tool, from, to }`. Null for a pin with no
 * version to move.
 */
export async function planToolUpgrade({ project }, finding) {
  const base = {
    check: finding.id,
    subject: finding.subject,
    project: project.path,
  }
  const command = (argv, files) => [
    {
      ...base,
      kind: 'command',
      action: 'upgrade',
      argv,
      touches: files.map((file) => posix.join(project.path, file)),
    },
  ]
  if (project.ecosystem === 'python') {
    const tool = 'syntopica-codeality-py'
    const lock = relative(project.abs, await findUvLock(project.abs))
    return command(['uv', 'lock', '--upgrade-package', tool], [lock])
  }
  const { tool, from, to } = finding.data ?? {}
  if (!from || !to) return null
  if (tool === 'codeality_lints') {
    return command(
      ['dart', 'pub', 'upgrade', '--major-versions', tool],
      ['pubspec.yaml', 'pubspec.lock'],
    )
  }
  const written = {
    dart: (version) => [`codeality_dart ${version}`],
    go: (version) => [`codeality-go@v${version}`],
    // The checkout, and the cache key of the binary built from it.
    swift: (version) => [`codeality-swift-v${version}`, `}}-v${version}`],
    rust: (version) => [`cargo-baseline-v${version}`],
  }[project.ecosystem]
  const targets = written(to)
  return [
    {
      ...base,
      kind: 'file',
      path: finding.evidence[0]?.path ?? '.github/workflows/codeality.yml',
      edit: {
        type: 'replace',
        pairs: written(from).map((text, index) => [text, targets[index]]),
      },
    },
  ]
}
