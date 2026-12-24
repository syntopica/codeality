import { describe, expect, it } from 'vitest'

import { parseCliError } from '@/adapters/supabase/parseCliError.js'

describe('parseCliError', () => {
  it('extracts the error document the CLI prints', () => {
    expect(
      parseCliError(
        'Initialising login role...\n{"_tag":"Error","error":{"code":"LegacyDbAdvisorsSecurityStatusError","message":"unexpected security advisors status 401: {\\"message\\":\\"Unauthorized\\"}"}}',
      ),
    ).toEqual({
      code: 'LegacyDbAdvisorsSecurityStatusError',
      message: expect.stringContaining('401') as string,
    })
  })
  it('stops at the document even when more output follows it', () => {
    expect(
      parseCliError(
        '{"_tag":"Error","error":{"code":"LegacyDbConnectError","message":"failed to connect: {}"}}\nTry again\n',
      ),
    ).toEqual({
      code: 'LegacyDbConnectError',
      message: 'failed to connect: {}',
    })
  })
  it('returns undefined for a normal document', () => {
    expect(parseCliError('{"results":[]}')).toBeUndefined()
  })
  it('keeps a truncated error document as unknown', () => {
    expect(parseCliError('{"_tag":"Error","error":{"code":"X"')).toEqual({
      code: 'unknown',
      message: '{"_tag":"Error","error":{"code":"X"',
    })
  })
  it('finds the error when other keys come before its tag', () => {
    expect(
      parseCliError(
        'Target: {project}\n{"target":{"kind":"linked"},"_tag":"Error","error":{"code":"DbConnectError","message":"bad } brace \\" quote","suggestion":"Run supabase link."}}\nbye',
      ),
    ).toEqual({
      code: 'DbConnectError',
      message: 'bad } brace " quote Run supabase link.',
    })
    expect(
      parseCliError('{"target":{"kind":"linked"},"_tag":"Error","error":{"co'),
    ).toEqual({ code: 'unknown', message: '"_tag":"Error","error":{"co' })
  })
  it('does not take a finding that mentions or holds an error tag for a failure', () => {
    const report = JSON.stringify({
      results: [
        { detail: 'writes {"_tag":"Error","error":{"code":"X"}}' },
        { metadata: { _tag: 'Error', error: { code: 'X' } } },
      ],
    })
    expect(parseCliError(`${report}\nConnected {`)).toBeUndefined()
  })
})
