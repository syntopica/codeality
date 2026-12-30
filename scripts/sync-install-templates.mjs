#!/usr/bin/env node
/* eslint-disable security/detect-non-literal-fs-filename -- every path is under templates/ or packages/codeality/templates, or the --from/--to a test passes */
// `codeality install` adopts a project from the template of its framework,
// and a published package cannot read `templates/` at the repository root.
// This copies the files install creates (the ESLint, Prettier, TypeScript and
// commitlint configs), the scripts it adds and the devDependencies each of
// those needs (tools.json) from each template into
// packages/codeality/templates/<name>/, so there is still one source of truth.
//
// Usage:
//   node scripts/sync-install-templates.mjs          write the copies
//   node scripts/sync-install-templates.mjs --check  fail (exit 1) if any is stale; used in CI
//   --from <dir> --to <dir>                          other directories (tests)

import { readdir, readFile } from 'node:fs/promises'
import { dirname, resolve } from 'node:path'
import { argv } from 'node:process'
import { fileURLToPath } from 'node:url'

import { syncFiles } from './syncFiles.mjs'

const REPO_ROOT = resolve(dirname(fileURLToPath(import.meta.url)), '..')
const option = (name, fallback) =>
  argv.includes(name) ? resolve(argv[argv.indexOf(name) + 1]) : fallback
const from = option('--from', resolve(REPO_ROOT, 'templates'))
const to = option('--to', resolve(REPO_ROOT, 'packages/codeality/templates'))

const FILES = [
  'eslint.config.ts',
  // The Next.js config imports it; a config without it does not load.
  'eslint.architecture.ts',
  'prettier.config.mjs',
  'tsconfig.json',
  // Puts the server files of a Nuxt project in a program ESLint can read.
  'server/tsconfig.json',
  'commitlint.config.mjs',
]
const SCRIPTS = [
  'lint',
  'type-check',
  'type-coverage',
  'format',
  'format:check',
  'test',
]

// The template devDependencies each created config or script needs to run.
// Packages the version catalog already adds (workspace: here) are left out.
const ESLINT =
  /^(?:eslint$|eslint-|@eslint\/|globals$|typescript$|typescript-eslint$)|\/eslint(?:-plugin)?|-eslint-parser$/
const PRETTIER = /^prettier(?:$|-)/
const TYPES = /^(?:typescript$|@typescript\/native$|vue-tsc$|@astrojs\/check$)/
const TOOLS = {
  'eslint.config.ts': ESLINT,
  'prettier.config.mjs': PRETTIER,
  'tsconfig.json': /^@types\/(?:node|react|react-dom)$/,
  lint: /^(?:eslint|typescript)$/,
  'type-check': TYPES,
  format: /^prettier$/,
  'format:check': /^prettier$/,
  test: /^(?:vitest|@vitest\/coverage-v8)$/,
}

async function readOptional(path) {
  try {
    return await readFile(path, 'utf8')
  } catch (error) {
    if (error.code === 'ENOENT') return null
    throw error
  }
}

const wanted = new Map()
for (const entry of await readdir(from, { withFileTypes: true })) {
  if (!entry.isDirectory()) continue
  const manifest = await readOptional(resolve(from, entry.name, 'package.json'))
  if (manifest === null) continue
  for (const file of FILES) {
    const text = await readOptional(resolve(from, entry.name, file))
    // `.template`, so no tool takes a copy for a live config of the package:
    // ESLint resolves the nearest eslint.config.* to the file it lints.
    if (text !== null) wanted.set(`${entry.name}/${file}.template`, text)
  }
  const { scripts = {}, devDependencies = {} } = JSON.parse(manifest)
  const tools = Object.entries(TOOLS)
    .filter(
      ([name]) => scripts[name] || wanted.has(`${entry.name}/${name}.template`),
    )
    .map(([name, pattern]) => [
      name,
      Object.fromEntries(
        Object.entries(devDependencies).filter(
          ([dependency, range]) =>
            pattern.test(dependency) && !range.startsWith('workspace:'),
        ),
      ),
    ])
  wanted.set(
    `${entry.name}/tools.json`,
    `${JSON.stringify(Object.fromEntries(tools), null, 2)}\n`,
  )
  wanted.set(
    `${entry.name}/scripts.json`,
    `${JSON.stringify(
      Object.fromEntries(
        SCRIPTS.filter((name) => scripts[name]).map((name) => [
          name,
          scripts[name],
        ]),
      ),
      null,
      2,
    )}\n`,
  )
}

await syncFiles({ name: 'sync-install-templates', to, wanted })
