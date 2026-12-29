import { describe, expect, it } from 'vitest'

import { backlogFormattersCheck } from '../../../src/checks/repository/backlogFormattersCheck.mjs'
import { instructionCommandsCheck } from '../../../src/checks/repository/instructionCommandsCheck.mjs'
import { renovateCheck } from '../../../src/checks/repository/renovateCheck.mjs'
import { gitRepo } from '../../gitRepo.mjs'
import { briefFindings } from '../briefFindings.mjs'
import { projectCtx } from '../projectCtx.mjs'

const run = async (check, files) => check.inspect(await projectCtx(files))

describe('renovate', () => {
  it.each([
    ['no config, since Renovate is optional', {}, []],
    [
      'no cooldown',
      { '.github/renovate.json': '{ "extends": ["config:recommended"] }' },
      ['minimumReleaseAge warn'],
    ],
    [
      'a preset that sets it',
      { 'renovate.json': '{ "extends": ["config:best-practices"] }' },
      [],
    ],
    [
      'baseline packages turned off',
      {
        'renovate.json':
          '{ "minimumReleaseAge": "3 days", "packageRules": [{ "matchPackageNames": ["@syntopica/**"], "enabled": false }] }',
      },
      ['baseline-packages warn'],
    ],
    [
      'only majors held back',
      {
        'renovate.json':
          '{ "minimumReleaseAge": "3 days", "packageRules": [{ "matchPackageNames": ["@syntopica/**"], "matchUpdateTypes": ["major"], "enabled": false }] }',
      },
      [],
    ],
    [
      'JSON5 it cannot read',
      { 'renovate.json5': "{ extends: ['config:recommended'] }" },
      ['config warn:unknown'],
    ],
  ])('%s', async (_name, files, expected) => {
    expect(briefFindings(await run(renovateCheck, files))).toEqual(expected)
  })
})

describe('backlog:formatters', () => {
  const repo = (folder, ignore) => ({
    [`${folder}/tadu.json`]: '{}',
    'package.json': '{ "devDependencies": { "prettier": "3" } }',
    ...(ignore === null ? {} : { '.prettierignore': ignore }),
  })
  it.each([
    ['.tadu', '.tadu/\n'],
    ['.tadu', '/.tadu\n'],
    ['.tadu', '.tadu/**\n'],
    ['.tadu', 'dist\n.tadu/open/*.json\n'],
    ['todo', 'todo/\n'],
    ['todo', 'dist\ntodo/open/*.json\n'],
  ])('accepts a backlog in %s with %j', async (folder, ignore) => {
    expect(await run(backlogFormattersCheck, repo(folder, ignore))).toEqual([])
  })
  it.each([
    ['.tadu', null],
    ['.tadu', 'todo/\n'],
    ['.tadu', 'xtadu/\n'],
    ['.tadu', '# .tadu/\n'],
    ['todo', 'todos/\n'],
    ['todo', '.tadu/\n'],
  ])('reports a backlog in %s with %j', async (folder, ignore) => {
    expect(
      briefFindings(await run(backlogFormattersCheck, repo(folder, ignore))),
    ).toEqual(['prettier warn'])
  })
  it('ignores a repository without a backlog or without Prettier', async () => {
    expect(await run(backlogFormattersCheck, { 'package.json': '{}' })).toEqual(
      [],
    )
    expect(
      await run(backlogFormattersCheck, {
        '.tadu/tadu.json': '{}',
        'package.json': '{}',
      }),
    ).toEqual([])
  })
})

describe('instructions:commands', () => {
  it('reports only scripts that no package.json has', async () => {
    const ctx = await projectCtx({
      'package.json':
        '{ "workspaces": ["packages/*"], "scripts": { "check:ci": "x" } }',
      'packages/a/package.json': '{ "scripts": { "db:gate": "x" } }',
      'CLAUDE.md': `Run \`pnpm check:ci\` and \`pnpm db:gate\`.
Then \`pnpm run gone\` and \`pnpm old:gate\`, or \`pnpm old:gate\` again.
\`pnpm vitest\`, \`pnpm install\` and \`pnpm lint:*\` are not scripts.
(cd other && pnpm their:script)
\`pnpm their:script --help\`
`,
    })
    await gitRepo(ctx.repo.root)
    const findings = await instructionCommandsCheck.inspect(ctx)
    expect(
      findings.map(({ subject, evidence }) => [subject, evidence[0].line]),
    ).toEqual([
      ['gone', 2],
      ['old:gate', 2],
    ])
  })
})

describe('instructions:commands with bun run <file>', () => {
  it('reports only a script that is really missing', async () => {
    const findings = await run(instructionCommandsCheck, {
      'package.json': '{ "scripts": {} }',
      serve: '#!/usr/bin/env bun\n',
      'CLAUDE.md':
        '`bun run index.ts`, `bun run src/cli.ts`, `bun run serve`, `bun run gone`',
    })
    expect(findings.map(({ subject }) => subject)).toEqual(['gone'])
  })
})
