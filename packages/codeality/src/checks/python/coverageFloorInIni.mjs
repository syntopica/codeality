import { readProjectFile } from '../../config/readProjectFile.mjs'
import { iniSection } from './iniSection.mjs'

const SECTIONS = {
  '.coveragerc': 'report',
  'setup.cfg': 'coverage:report',
  'tox.ini': 'coverage:report',
}

/** Whether one of the INI files coverage reads sets a floor above zero. */
export async function coverageFloorInIni(root) {
  for (const [name, section] of Object.entries(SECTIONS)) {
    const text = await readProjectFile(root, name)
    const body = text === null ? null : iniSection(text, section)
    if (/^\s*fail_under\s*[=:]\s*[1-9]/m.test(body ?? '')) return true
  }
  return false
}
