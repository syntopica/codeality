import { access } from 'node:fs/promises'
import { resolve } from 'node:path'

export async function missingQualityConfigs(root) {
  const qualityConfigFiles = [
    'knip.config.ts',
    'knip.config.js',
    'lefthook.yml',
    'renovate.json',
  ]
  const missing = []
  for (const name of qualityConfigFiles) {
    try {
      await access(resolve(root, name))
    } catch {
      missing.push(name)
    }
  }
  // knip.config.ts and knip.config.js are alternatives: only report the pair
  // as missing if neither exists.
  const hasKnipConfig =
    !missing.includes('knip.config.ts') || !missing.includes('knip.config.js')
  const report = missing.filter(
    (name) => name !== 'knip.config.ts' && name !== 'knip.config.js',
  )
  if (!hasKnipConfig) report.unshift('knip.config.ts or knip.config.js')
  return report
}
