import { planNativeFinding } from '../../native/planNativeFinding.mjs'
import { mypyFindings } from './mypyFindings.mjs'
import { pyprojectFindings } from './pyprojectFindings.mjs'
import { ruffFindings } from './ruffFindings.mjs'

/** The configuration behind `codeality-py gate`: Ruff, mypy and pyproject. */
export const pythonConfigCheck = {
  id: 'python:config',
  ecosystem: 'python',
  scope: 'project',
  description:
    'The Ruff configuration Ruff loads selects every baseline rule and explains each project-wide ignore; mypy is strict; deptry, pytest and a coverage floor are configured.',
  plan: planNativeFinding,
  applies: (ctx) => ctx.project.adopted,
  async inspect(ctx) {
    return [
      ...(await ruffFindings(ctx.repo.root, ctx.project.path)),
      ...(await mypyFindings(ctx.project.abs)),
      ...(await pyprojectFindings(ctx.project.abs)),
    ]
  },
}
