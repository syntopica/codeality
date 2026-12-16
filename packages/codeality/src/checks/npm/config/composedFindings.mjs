import { readProjectFile } from '../../../config/readProjectFile.mjs'
import { COMPOSED_CONFIGS } from './composedConfigs.mjs'

/**
 * A finding for each tool config that is missing or does not build on the
 * baseline's. A config that only re-exports a local module may compose it
 * there, which static reading does not follow: that is `unknown`.
 */
export async function composedFindings({ root, names, manifest, nested }) {
  const findings = []
  for (const config of COMPOSED_CONFIGS) {
    if (nested && config.repositoryOnly) continue
    const name = names.find((candidate) => config.files.test(candidate))
    const inline = config.key ? manifest[config.key] : undefined
    const base = {
      id: 'npm:config',
      subject: config.subject,
      expected: `a ${config.subject} config that builds on the baseline's`,
    }
    if (!name && inline === undefined) {
      findings.push({
        ...base,
        level: 'error',
        data: { create: config.create },
        actual: `no ${config.subject} config`,
        evidence: [],
        detail: `Create ${config.create}; \`codeality install --write\` does it.`,
      })
      continue
    }
    const text = name
      ? ((await readProjectFile(root, name)) ?? '')
      : JSON.stringify(inline)
    if (config.composes.test(text)) continue
    const path = name ?? 'package.json'
    const local = /(?:from|import|require\()\s*['"]\.{1,2}\//.test(text)
    findings.push({
      ...base,
      level: local ? 'warn' : 'error',
      ...(local ? { status: 'unknown' } : {}),
      actual: local
        ? `${path} builds on a local module that is not followed`
        : `${path} does not build on the baseline config`,
      evidence: [{ path, line: null }],
      detail: `Extend the shared config in ${path} and keep only what differs.`,
    })
  }
  return findings
}
