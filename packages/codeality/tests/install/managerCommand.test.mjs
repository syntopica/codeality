import { describe, expect, it } from 'vitest'

import { managerCommand } from '../../src/install/managerCommand.mjs'

const argv = (manager, action, packages = [], workspaceRoot = false) =>
  managerCommand(manager, { action, packages }, { workspaceRoot })?.join(' ')

describe('managerCommand', () => {
  it.each([
    ['pnpm', 'add', 'pnpm add -D --ignore-scripts a@^1.0.0'],
    ['npm', 'add', 'npm install -D --ignore-scripts a@^1.0.0'],
    ['yarn', 'add', 'yarn add -D a@^1.0.0'],
    ['bun', 'add', 'bun add -d --ignore-scripts a@^1.0.0'],
  ])('%s %s', (manager, action, expected) => {
    expect(argv(manager, action, ['a@^1.0.0'])).toBe(expected)
  })

  it.each([
    ['pnpm', 'update', 'pnpm update --ignore-scripts a'],
    ['npm', 'update', 'npm update --ignore-scripts a'],
    ['yarn', 'update', 'yarn up a'],
    ['bun', 'update', 'bun update --ignore-scripts a'],
  ])('%s %s', (manager, action, expected) => {
    expect(argv(manager, action, ['a'])).toBe(expected)
  })

  it.each([
    ['pnpm', 'install', 'pnpm install --ignore-scripts'],
    ['npm', 'install', 'npm install --ignore-scripts'],
    ['yarn', 'install', 'yarn install'],
    ['bun', 'install', 'bun install --ignore-scripts'],
    ['pnpm', 'hooks', 'pnpm exec lefthook install'],
    ['npm', 'hooks', 'npx lefthook install'],
    ['yarn', 'hooks', 'yarn exec lefthook install'],
    ['bun', 'hooks', 'bunx lefthook install'],
  ])('%s %s', (manager, action, expected) => {
    expect(argv(manager, action)).toBe(expected)
  })

  it('adds -w only to pnpm add at a workspace root', () => {
    expect(argv('pnpm', 'add', ['a@^1.0.0'], true)).toBe(
      'pnpm add -D --ignore-scripts -w a@^1.0.0',
    )
    expect(argv('pnpm', 'install', [], true)).toBe(
      'pnpm install --ignore-scripts',
    )
    expect(argv('npm', 'add', ['a@^1.0.0'], true)).toBe(
      'npm install -D --ignore-scripts a@^1.0.0',
    )
  })

  it('knows no command for another manager', () => {
    expect(argv('deno', 'install')).toBeUndefined()
    expect(argv(null, 'install')).toBeUndefined()
  })
})
