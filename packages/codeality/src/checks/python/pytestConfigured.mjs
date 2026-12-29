import { readProjectFile } from '../../config/readProjectFile.mjs'
import { iniSection } from './iniSection.mjs'

// A file of pytest's own counts even when empty; a shared one needs the section.
const OWN = ['pytest.toml', '.pytest.toml', 'pytest.ini', '.pytest.ini']
const SHARED = { 'tox.ini': 'pytest', 'setup.cfg': 'tool:pytest' }

/** Whether a file beside pyproject.toml configures pytest. */
export async function pytestConfigured(root) {
  for (const name of OWN) {
    if ((await readProjectFile(root, name)) !== null) return true
  }
  for (const [name, section] of Object.entries(SHARED)) {
    const text = await readProjectFile(root, name)
    if (text !== null && iniSection(text, section) !== null) return true
  }
  return false
}
