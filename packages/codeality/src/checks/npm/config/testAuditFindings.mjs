import { GATES } from '../../../conformance/gates.mjs'
import { collectDeps } from '../../../scaffold/collectDeps.mjs'

const GATE = GATES.find(({ id }) => id === 'test-audit')

/**
 * `@syntopica/test-quality` is declared and nothing runs its audit. `ci:gates`
 * says so too, but it is blocked while no workflow runs automatically, and the
 * missing script then came up only on the next install.
 */
export function testAuditFindings({ manifest, members, runners, workflows }) {
  if (!GATE.when(collectDeps(manifest))) return []
  const commands = [
    ...[manifest.scripts ?? {}, ...members].flatMap((scripts) =>
      Object.values(scripts),
    ),
    ...Object.values(runners),
    ...workflows.map(({ text }) => text),
  ]
  if (commands.some((command) => GATE.tool.test(command))) return []
  return [
    {
      id: 'npm:config',
      subject: 'test-audit',
      level: 'warn',
      data: { testAudit: true },
      actual: '@syntopica/test-quality is declared and nothing runs its audit',
      expected: `a ${GATE.script} script that runs codeality-test check`,
      evidence: [{ path: 'package.json', line: null }],
      detail: `Add a ${GATE.script} script that runs \`codeality-test check\` and call it from check:ci.`,
    },
  ]
}
