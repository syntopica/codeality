import { access, readdir, readFile } from 'node:fs/promises'
import { fileURLToPath } from 'node:url'

import { describe, expect, it } from 'vitest'
import { parse } from 'yaml'

import { ciWorkflow } from '../src/scaffold/ciWorkflow.mjs'
import { DEPENDABOT_CONFIG } from '../src/scaffold/dependabotConfig.mjs'
import { readManifest } from '../src/scaffold/readManifest.mjs'

const TEMPLATES = fileURLToPath(new URL('../../../templates', import.meta.url))

// The templates ship the workflow so a copied template is gated from its first
// commit, and `create-baseline --write` renders the same file for a repository
// that already exists. Two producers of one file is two chances to drift, so
// the shipped copies are asserted against the renderer rather than trusted.
// Only the npm templates: python-package is gated by codeality-py's own
// scaffolded workflow, which the Python package asserts against its asset.
const names = []
for (const entry of await readdir(TEMPLATES, { withFileTypes: true })) {
  if (!entry.isDirectory()) continue
  try {
    await access(`${TEMPLATES}/${entry.name}/package.json`)
    names.push(entry.name)
  } catch {
    /* not an npm template */
  }
}

describe('templates ship the rendered CI workflow', () => {
  it.each(names)('%s', async (name) => {
    const dir = `${TEMPLATES}/${name}`
    const manifest = await readManifest(dir)
    const shipped = await readFile(`${dir}/.github/workflows/ci.yml`, 'utf8')
    const rendered = ciWorkflow({ hasBuild: Boolean(manifest.scripts?.build) })
    // The Rust crate has a job of its own, which no renderer writes.
    if (name === 'tauri-app') {
      const { rust, ...jobs } = parse(shipped).jobs
      expect(rust['runs-on']).toBe('ubuntu-latest')
      expect({ ...parse(shipped), jobs }).toEqual(parse(rendered))
    } else expect(shipped).toBe(rendered)
    expect(await readFile(`${dir}/.github/dependabot.yml`, 'utf8')).toBe(
      DEPENDABOT_CONFIG,
    )
  })
})
