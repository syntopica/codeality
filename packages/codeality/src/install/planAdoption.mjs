import { readdir, readFile } from 'node:fs/promises'
import { resolve } from 'node:path'
import { fileURLToPath } from 'node:url'

import { readWorkflows } from '../conformance/readWorkflows.mjs'
import { defaultBranch } from '../git/defaultBranch.mjs'
import { findOtherHookManager } from '../hooks/findOtherHookManager.mjs'
import { PRE_PUSH_SECRET_SCAN } from '../hooks/prePushSecretScan.mjs'
import { extendsGeneratedTsConfig } from '../legacy/extendsGeneratedTsConfig.mjs'
import { TSCONFIG_PACKAGE } from '../legacy/tsconfigPackage.mjs'
import { REPOSITORY_PACKAGES } from '../npm/repositoryPackages.mjs'
import { baselineScripts } from '../scaffold/baselineScripts.mjs'
import { ciWorkflow } from '../scaffold/ciWorkflow.mjs'
import { collectDeps } from '../scaffold/collectDeps.mjs'
import { graphSources } from '../scaffold/graphSources.mjs'
import { hasTaduBacklog } from '../scaffold/hasTaduBacklog.mjs'
import { readManifest } from '../scaffold/readManifest.mjs'
import { assertPnpm } from './assertPnpm.mjs'
import { configTools } from './configTools.mjs'
import { fitNextScripts } from './fitNextScripts.mjs'
import { hasTestConfig } from './hasTestConfig.mjs'
import { inProject } from './inProject.mjs'
import { listsDefaultReporters } from './listsDefaultReporters.mjs'
import { planActionUpdater } from './planActionUpdater.mjs'
import { planAllowedBuild } from './planAllowedBuild.mjs'
import { planPrettierIgnore } from './planPrettierIgnore.mjs'
import { planServerTsConfig } from './planServerTsConfig.mjs'
import { planWiringFiles } from './planWiringFiles.mjs'
import { profileFor } from './profileFor.mjs'
import { readConfigTemplate } from './readConfigTemplate.mjs'
import { REPOSITORY_FILES } from './repositoryFiles.mjs'
import { vitestConfig } from './vitestConfig.mjs'

const TEMPLATES = fileURLToPath(new URL('../../templates/', import.meta.url))
const TEST_QUALITY = '@syntopica/test-quality'

// A template config is created only when the project has no file matching
// its pattern (and, for Prettier, no `prettier` key in package.json).
const CONFIGS = [
  // The Next.js config imports eslint.architecture.ts beside it.
  [
    'eslint.config.ts',
    /^eslint\.config\.[cm]?[jt]s$/,
    'eslint.architecture.ts',
  ],
  ['prettier.config.mjs', /^(?:prettier\.config\.|\.prettierrc)/],
  ['tsconfig.json', /^tsconfig\.json$/],
  ['commitlint.config.mjs', /^(?:commitlint\.config\.|\.commitlintrc)/],
]

/**
 * Everything a project that never adopted the baseline needs, from the
 * template of its framework: the catalog packages it does not declare, the
 * tools that the configs and scripts created here need and it lacks, the
 * ESLint, Prettier, TypeScript and commitlint configs it lacks, the scripts
 * it does not define, the gate wiring files and, at the repository root
 * with no workflow yet, the CI workflow. With a test runner it also gets the
 * suite audit. What belongs to the repository (hooks, commitlint, Renovate)
 * is planned for a project at its root only. Nothing that exists is replaced:
 * a repository with git hooks of its own gets no lefthook, and a line that
 * says what to add to them.
 * Throws for a project of another package manager than pnpm, and when the
 * framework has no single template: `--profile` decides.
 */
export async function planAdoption(ctx, finding, { profile } = {}) {
  const root = ctx.repo.root
  const project = ctx.project.path
  const directory = ctx.project.abs
  assertPnpm(ctx.manager, 'adoption')
  const manifest = await readManifest(directory)
  const deps = collectDeps(manifest)
  const chosen = profileFor(deps, profile)
  if (chosen.candidates) {
    throw new Error(
      `ambiguous profile: ${chosen.candidates.join(', ')}; pass --profile <template>`,
    )
  }
  const base = { check: finding.id, subject: finding.subject, project }
  const templates = resolve(TEMPLATES, chosen.template)
  const operations = []
  const nested = project !== '.'
  const otherHooks = nested ? null : await findOtherHookManager(root, manifest)

  // eslint-disable-next-line security/detect-non-literal-fs-filename -- the project directory
  const present = await readdir(directory)
  // The configs and scripts planned below; each names its tools in tools.json.
  const created = []
  const contents = {}
  for (const [name, pattern, companion] of CONFIGS) {
    if (present.some((file) => pattern.test(file))) continue
    if (nested && REPOSITORY_FILES.has(name)) continue
    if (name === 'prettier.config.mjs' && manifest.prettier != null) continue
    created.push(name)
    for (const file of companion ? [name, companion] : [name]) {
      const content = await readConfigTemplate(chosen.template, file, directory)
      if (content === null || present.includes(file)) continue
      if (file === name) contents[name] = content
      operations.push({
        ...base,
        kind: 'file',
        path: inProject(project, file),
        edit: { type: 'create', content },
      })
    }
  }

  if (created.includes('eslint.config.ts')) {
    operations.push(
      ...(await planServerTsConfig(chosen.template, directory, base)),
    )
  }

  const testAudit =
    manifest.scripts?.test == null || Boolean(deps.vitest ?? deps.jest)
  const shipped = {
    ...baselineScripts({
      testAudit,
      sources: await graphSources(directory, chosen.framework),
    }),
    // eslint-disable-next-line security/detect-non-literal-fs-filename -- a file this package ships
    ...JSON.parse(await readFile(resolve(templates, 'scripts.json'), 'utf8')),
  }
  const scripts = fitNextScripts(shipped, deps.next)
  for (const [name, value] of Object.entries(scripts)) {
    // A script the project already defines is its own, whatever it runs.
    if (manifest.scripts?.[name] != null) continue
    if ((nested || otherHooks) && name === 'prepare') continue
    created.push(name)
    operations.push({
      ...base,
      kind: 'file',
      path: inProject(project, 'package.json'),
      edit: {
        type: 'json-set',
        pointer: ['scripts', name],
        value,
        owned: false,
      },
    })
  }

  // The lockfile lies at the repository root.
  if (!nested && created.includes('format:check')) {
    operations.push(...(await planPrettierIgnore(root, base)))
  }

  const runsVitest = /\bvitest\b/.test(manifest.scripts?.test ?? shipped.test)
  if (runsVitest && !(await hasTestConfig(root, project))) {
    operations.push({
      ...base,
      kind: 'file',
      path: inProject(project, 'vitest.config.ts'),
      edit: {
        type: 'create',
        content: vitestConfig(testAudit && listsDefaultReporters(deps.vitest)),
      },
    })
  }

  const generated = await extendsGeneratedTsConfig(directory)
  const tools = JSON.parse(
    // eslint-disable-next-line security/detect-non-literal-fs-filename -- a file this package ships
    await readFile(resolve(templates, 'tools.json'), 'utf8'),
  )
  const wanted = {
    ...Object.assign(
      {},
      ...created.map((name) => configTools(tools[name], contents[name] ?? '')),
    ),
    ...ctx.catalogs.npm,
    ...(testAudit
      ? { [TEST_QUALITY]: ctx.catalogs['npm-optional'][TEST_QUALITY] }
      : {}),
  }
  const packages = Object.entries(wanted)
    .filter(
      ([name]) =>
        deps[name] == null &&
        !(generated && name === TSCONFIG_PACKAGE) &&
        !(nested && REPOSITORY_PACKAGES.has(name)) &&
        !(otherHooks && name === 'lefthook'),
    )
    .map(([name, range]) => `${name}@${range}`)
    .sort()
  if (packages.length) {
    operations.push({ ...base, kind: 'command', action: 'add', packages })
    if (packages.some((spec) => spec.startsWith('lefthook@'))) {
      operations.push(...(await planAllowedBuild(root, base)))
    }
  }

  const tadu = await hasTaduBacklog(root)
  const wiring = (
    await planWiringFiles(
      { root, project, framework: chosen.framework, tadu },
      base,
    )
  ).filter(({ path }) => !(otherHooks && /^\.?lefthook[./]/.test(path)))
  operations.push(...wiring)
  if (wiring.some(({ path }) => path === 'lefthook.yml')) {
    operations.push({ ...base, kind: 'command', action: 'hooks' })
  }
  if (otherHooks) {
    operations.push({
      ...base,
      kind: 'manual',
      text: `${otherHooks}, so install left the git hooks as they are and did not add lefthook. By hand: lint or format on pre-commit, \`commitlint --edit "$1"\` on commit-msg and \`${PRE_PUSH_SECRET_SCAN}\` on pre-push`,
    })
  }
  // GitHub reads workflows at the repository root only, and a repository
  // that has any is wired by hand: a second pipeline would run beside it.
  if (project === '.' && !(await readWorkflows(root)).length) {
    operations.push({
      ...base,
      kind: 'file',
      path: '.github/workflows/ci.yml',
      edit: {
        type: 'create',
        content: ciWorkflow({
          hasBuild: Boolean(manifest.scripts?.build),
          tadu,
          branch: await defaultBranch(root),
        }),
      },
    })
    const updater = { id: base.check, subject: base.subject }
    operations.push(...((await planActionUpdater(ctx, updater)) ?? []))
  }
  return operations
}
