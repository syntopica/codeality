import { parse } from 'smol-toml'

import { readProjectFile } from '../../config/readProjectFile.mjs'

/**
 * mypy runs strict, read from the file mypy loads: `mypy.ini`, `.mypy.ini`,
 * then `[tool.mypy]` of pyproject.toml.
 */
export async function mypyFindings(root) {
  let path
  let strict = false
  for (const name of ['mypy.ini', '.mypy.ini']) {
    const text = await readProjectFile(root, name)
    if (text === null) continue
    path = name
    // The global section ends where the first per-module one starts.
    const [, section = ''] = text.split(/^\[mypy\][^\n]*$/m)
    strict = /^\s*strict\s*[=:]\s*(?:true|yes|on|1)\s*$/im.test(
      section.split(/^\[/m)[0],
    )
    break
  }
  if (!path) {
    const table = parse((await readProjectFile(root, 'pyproject.toml')) ?? '')
      .tool?.mypy
    if (table) {
      path = 'pyproject.toml'
      strict = table.strict === true
    }
  }
  if (strict) return []
  return [
    {
      id: 'python:config',
      subject: 'mypy',
      level: 'error',
      actual: path ? `${path} does not set strict` : 'no mypy configuration',
      expected: 'strict = True',
      evidence: path ? [{ path, line: null }] : [],
      detail: path
        ? `Set strict = True in ${path}.`
        : '`codeality-py init --apply` writes mypy.ini.',
    },
  ]
}
