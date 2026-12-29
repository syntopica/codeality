import { describe, expect, it } from 'vitest'

import { pythonConfigCheck } from '../../../src/checks/python/pythonConfigCheck.mjs'
import { readReference } from '../../../src/config/readReference.mjs'
import { briefFindings } from '../briefFindings.mjs'
import { projectCtx } from '../projectCtx.mjs'

const wired = {
  'ruff.toml': await readReference('ruff'),
  'mypy.ini':
    '; Managed\n[mypy]\nstrict = True\n\n[mypy-x.*]\nignore_errors = True\n',
  'codeality-py.toml': 'schema-version = 1\ncoverage-threshold = 80\n',
  'pyproject.toml':
    '[tool.deptry]\n[tool.pytest.ini_options]\naddopts = "-ra"\n',
}
const run = async (files, options) =>
  pythonConfigCheck.inspect(await projectCtx({ ...wired, ...files }, options))

describe('python:config', () => {
  it('passes the configuration codeality-py ships', async () => {
    expect(await run({})).toEqual([])
  })

  it('reports rules not selected and unexplained project-wide ignores', async () => {
    const text = wired['ruff.toml']
      .replace(/^ {2}"UP",.*\n/m, '')
      .replace(
        'ignore = [',
        'ignore = [\n  "T201",\n\n  # Spanish text.\n  "RUF001",\n\n  "ANN",\n',
      )
    expect(briefFindings(await run({ 'ruff.toml': text }))).toEqual([
      'ruff:RUF001 info',
      'ruff:T201 error',
      'ruff:UP error',
    ])
  })

  it('accepts ALL and a family for its curated codes', async () => {
    expect(await run({ 'ruff.toml': '[lint]\nselect = ["ALL"]\n' })).toEqual([])
  })

  it('reports a ruff.toml that hides [tool.ruff]', async () => {
    const findings = await run({
      'pyproject.toml': `${wired['pyproject.toml']}[tool.ruff]\nline-length = 90\n`,
    })
    expect(findings.map((finding) => finding.actual)).toEqual([
      'ruff.toml hides the [tool.ruff] table beside it',
    ])
  })

  it('uses the configuration of a directory above the project', async () => {
    const files = Object.fromEntries(
      Object.entries(wired)
        .filter(([name]) => name !== 'ruff.toml')
        .map(([name, text]) => [`tools/x/${name}`, text]),
    )
    const ctx = await projectCtx(
      {
        ...files,
        'ruff.toml': '[lint]\nselect = ["ALL"]\nignore = ["D100"]\n',
      },
      { project: 'tools/x' },
    )
    const [finding] = await pythonConfigCheck.inspect(ctx)
    expect(finding.evidence).toEqual([{ path: '../../ruff.toml', line: 3 }])
  })

  it('needs mypy strict in the global section', async () => {
    expect(
      briefFindings(
        await run({
          'mypy.ini': '[mypy]\nstrict = False\n[mypy-x]\nstrict = True\n',
        }),
      ),
    ).toEqual(['mypy error'])
  })

  it('names the missing tables', async () => {
    expect(
      briefFindings(
        await run({ 'pyproject.toml': '', 'codeality-py.toml': '' }),
      ),
    ).toEqual([
      '[tool.deptry] error',
      '[tool.pytest.ini_options] error',
      'a coverage floor error',
    ])
  })

  it.each(['setup.cfg', 'tox.ini'])(
    'reads pytest and coverage settings from %s',
    async (name) => {
      const pytest = name === 'setup.cfg' ? 'tool:pytest' : 'pytest'
      expect(
        await run({
          'codeality-py.toml': 'schema-version = 1\n',
          'pyproject.toml': '[tool.deptry]\n',
          [name]: `[${pytest}]\naddopts = -ra\n\n[coverage:report]\nfail_under = 90\n`,
        }),
      ).toEqual([])
    },
  )

  it('reads mypy from setup.cfg when nothing before it configures it', async () => {
    const files = Object.fromEntries(
      Object.entries(wired).filter(([name]) => name !== 'mypy.ini'),
    )
    const inspect = async (setup) =>
      briefFindings(
        await pythonConfigCheck.inspect(
          await projectCtx({ ...files, 'setup.cfg': setup }),
        ),
      )
    expect(await inspect('[mypy]\nstrict = True\n')).toEqual([])
    expect(await inspect('[mypy]\nstrict = False\n')).toEqual(['mypy error'])
    expect(await inspect('[metadata]\nname = x\n')).toEqual(['mypy error'])
  })
})
