import { hasJsxFiles } from '../../eslint/hasJsxFiles.mjs'
import { presetsForFramework } from '../../eslint/presetsForFramework.mjs'
import { readEslintConfig } from '../../eslint/readEslintConfig.mjs'
import { detectFramework } from '../../scaffold/detectFramework.mjs'

/**
 * The project's eslint.config spreads every `@syntopica/eslint-config`
 * preset its framework needs, read statically. A missing preset is an
 * error; when part of the config cannot be read statically (a spread of a
 * local module, a computed element) the preset may hide there, so it is
 * `unknown` instead. A project without a config is the legacy eslint
 * check's finding, not this one's.
 */
export const eslintPresetsCheck = {
  id: 'eslint:presets',
  ecosystem: 'npm',
  scope: 'project',
  description:
    'eslint.config spreads the @syntopica/eslint-config presets the framework needs (base, the framework layer, code-quality, and accessibility for React apps with JSX files).',
  applies: (ctx) => ctx.project.adopted,
  async inspect(ctx) {
    if (ctx.npmError) throw ctx.npmError
    const config = await readEslintConfig(ctx.project.abs)
    if (!config) return []
    const present = new Set(config.presets.map((preset) => preset.subpath))
    const factory = (subpath) =>
      `create${subpath.replace(/(?:^|-)(\w)/g, (_, letter) => letter.toUpperCase())}Config`
    // The project's own manifest: a monorepo root merges its members'
    // dependencies into ctx.npm.deps, which would make it a Vue app.
    const { dependencies = {}, devDependencies = {} } = ctx.npm.manifest ?? {}
    const missing = presetsForFramework(
      detectFramework({ ...devDependencies, ...dependencies }),
    ).filter((subpath) => !present.has(subpath))
    const jsx =
      !missing.includes('accessibility') || (await hasJsxFiles(ctx.project.abs))
    return missing
      .filter((subpath) => jsx || subpath !== 'accessibility')
      .map((subpath) => ({
        id: 'eslint:presets',
        subject: subpath,
        level: config.dynamic ? 'warn' : 'error',
        ...(config.dynamic ? { status: 'unknown' } : {}),
        actual: config.dynamic
          ? `${subpath} is not spread directly; part of ${config.path} cannot be read statically`
          : `${config.path} does not spread ${subpath}`,
        expected: `...${factory(subpath)}() from @syntopica/eslint-config/${subpath}`,
        evidence: [{ path: config.path, line: null }],
        detail: `Import ${factory(subpath)} from '@syntopica/eslint-config/${subpath}' and spread it into the exported array.`,
      }))
  },
}
