import { GATES } from '../conformance/gates.mjs'
import { inProject } from './inProject.mjs'
import { runScriptCommand } from './runScriptCommand.mjs'

const GATE = GATES.find(({ id }) => id === 'test-audit')

/**
 * The script the suite audit needs once a project declares
 * `@syntopica/test-quality`, which makes its gate required. `check:ci` is the
 * project's own, so running the script from there is planned as a conflict
 * that shows the proposed value. Nothing where a script runs the audit already.
 */
export function planTestAudit(ctx, finding) {
  const project = ctx.project.path
  const scripts = ctx.npm?.manifest.scripts ?? {}
  if (
    scripts[GATE.script] != null ||
    Object.values(scripts).some((script) => GATE.tool.test(script))
  ) {
    return []
  }
  const script = (name, value) => ({
    check: finding.id,
    subject: finding.subject,
    project,
    kind: 'file',
    path: inProject(project, 'package.json'),
    edit: {
      type: 'json-set',
      pointer: ['scripts', name],
      value,
      owned: false,
    },
  })
  return [
    script(GATE.script, 'codeality-test check'),
    ...(scripts['check:ci']
      ? [
          script(
            'check:ci',
            `${scripts['check:ci']} && ${runScriptCommand(ctx.manager, GATE.script)}`,
          ),
        ]
      : []),
  ]
}
