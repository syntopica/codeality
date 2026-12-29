import { parse } from 'smol-toml'

import { readProjectFile } from '../../config/readProjectFile.mjs'
import { iniSection } from './iniSection.mjs'

/**
 * mypy runs strict, read from the file mypy loads: `mypy.ini`, `.mypy.ini`,
 * then `[tool.mypy]` of pyproject.toml, then `[mypy]` of setup.cfg.
 */
export async function mypyFindings(root) {
  let path
  let strict = false
  const readIni = async (name) => {
    const text = await readProjectFile(root, name)
    return text === null ? null : { name, section: iniSection(text, 'mypy') }
  }
  let ini = (await readIni('mypy.ini')) ?? (await readIni('.mypy.ini'))
  if (!ini) {
    const table = parse((await readProjectFile(root, 'pyproject.toml')) ?? '')
      .tool?.mypy
    if (table) {
      path = 'pyproject.toml'
      strict = table.strict === true
    } else {
      const shared = await readIni('setup.cfg')
      if (shared && shared.section !== null) ini = shared
    }
  }
  if (ini) {
    path = ini.name
    // The global section ends where the first per-module one starts.
    strict = /^\s*strict\s*[=:]\s*(?:true|yes|on|1)\s*$/im.test(
      ini.section ?? '',
    )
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
