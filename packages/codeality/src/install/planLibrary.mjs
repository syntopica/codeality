import { posix } from 'node:path'

import { planTestAudit } from './planTestAudit.mjs'

/**
 * What install does for an `npm:libraries` finding, by its state: a lock
 * behind its range is updated, a missing optional package is added (the suite
 * audit with the script its gate then requires), and a node_modules that
 * differs from the lock is reinstalled, each in the importer that declares the
 * package. A pin left behind and a release
 * outside the range are the project's decision: no operation.
 */
export function planLibrary(ctx, finding) {
  const { state, importer } = finding.data ?? {}
  const command = (action, packages) => [
    {
      kind: 'command',
      check: finding.id,
      subject: finding.subject,
      project: posix.join(ctx.project.path, importer),
      action,
      ...(packages ? { packages } : {}),
    },
  ]
  if (state === 'lock-behind') return command('update', [finding.subject])
  if (state === 'optional-missing') {
    return [
      ...command('add', [`${finding.subject}@${finding.expected}`]),
      ...(finding.subject === '@syntopica/test-quality'
        ? planTestAudit(ctx, finding)
        : []),
    ]
  }
  if (state === 'installed-differs') return command('install')
  return null
}
