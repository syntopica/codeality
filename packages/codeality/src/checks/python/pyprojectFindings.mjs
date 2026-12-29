import { parse } from 'smol-toml'

import { readProjectFile } from '../../config/readProjectFile.mjs'
import { coverageFloorInIni } from './coverageFloorInIni.mjs'
import { pytestConfigured } from './pytestConfigured.mjs'

/**
 * The tables the gate reads from pyproject.toml are there: deptry, pytest
 * and a coverage floor, which codeality-py.toml may hold instead.
 */
export async function pyprojectFindings(root) {
  const tool =
    parse((await readProjectFile(root, 'pyproject.toml')) ?? '').tool ?? {}
  const own = await readProjectFile(root, 'codeality-py.toml')
  const gate = own === null ? null : parse(own)
  const present = {
    'codeality-py.toml': gate !== null,
    '[tool.deptry]': tool.deptry !== undefined,
    '[tool.pytest.ini_options]':
      tool.pytest !== undefined || (await pytestConfigured(root)),
    'a coverage floor':
      tool.coverage?.report?.fail_under > 0 ||
      gate?.['coverage-threshold'] > 0 ||
      (await coverageFloorInIni(root)),
  }
  return Object.entries(present)
    .filter(([, there]) => !there)
    .map(([name]) => ({
      id: 'python:config',
      subject: name,
      level: 'error',
      actual: `no ${name.replace(/^a /, '')}`,
      expected: name,
      evidence: [{ path: 'pyproject.toml', line: null }],
      detail: '`codeality-py init --apply` adds it.',
    }))
}
