import { describe, expect, it } from 'vitest'

import { parseInstallArgs } from '../../src/cli/parseInstallArgs.mjs'

describe('parseInstallArgs', () => {
  it('is a dry run over the current directory by default', () => {
    expect(parseInstallArgs([])).toEqual({
      options: {
        paths: [],
        workspace: false,
        root: null,
        write: false,
        json: false,
        offline: false,
        allowDirty: false,
        only: null,
        profile: null,
      },
    })
  })

  it('reads every flag and several paths', () => {
    expect(
      parseInstallArgs([
        'a',
        '--write',
        'b',
        '--json',
        '--offline',
        '--allow-dirty',
        '--only',
        'npm',
        '--profile',
        'ts-package',
      ]).options,
    ).toMatchObject({
      paths: ['a', 'b'],
      write: true,
      json: true,
      offline: true,
      allowDirty: true,
      only: 'npm',
      profile: 'ts-package',
    })
    expect(parseInstallArgs(['--workspace', '/p']).options).toMatchObject({
      workspace: true,
      root: '/p',
    })
    expect(parseInstallArgs(['--workspace', '--write']).options).toMatchObject({
      workspace: true,
      root: null,
      write: true,
    })
  })

  it('rejects what it cannot read', () => {
    expect(parseInstallArgs(['--profile'])).toEqual({
      error: '--profile needs a value',
    })
    expect(parseInstallArgs(['--only', '--json'])).toEqual({
      error: '--only needs a value',
    })
    expect(parseInstallArgs(['--force'])).toEqual({
      error: 'unknown option --force',
    })
    expect(parseInstallArgs(['--workspace', '/p', 'a'])).toEqual({
      error: 'give the workspace root after --workspace, not a path',
    })
  })
})
