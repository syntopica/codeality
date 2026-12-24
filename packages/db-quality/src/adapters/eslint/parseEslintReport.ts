import { existsSync, readFileSync } from 'node:fs'
import { relative } from 'node:path'

import { assertEslintParsed } from '@/adapters/eslint/assertEslintParsed.js'
import type { EslintFamily } from '@/adapters/eslint/EslintFamily.js'
import type { EslintFileResult } from '@/adapters/eslint/EslintFileResult.js'
import { reportedSource } from '@/adapters/eslint/reportedSource.js'
import type { DisableEntry } from '@/config/DisableEntry.js'
import { isDisabled } from '@/config/isDisabled.js'
import type { Finding } from '@/model/Finding.js'
import { fingerprintFinding } from '@/model/fingerprintFinding.js'

export const parseEslintReport = (
  stdout: string,
  root: string,
  disabled: DisableEntry[],
  family: EslintFamily,
): Finding[] => {
  const prefix = `${family.plugin}/`
  if (!stdout.trim()) return []
  let files: EslintFileResult[]
  try {
    files = JSON.parse(stdout) as EslintFileResult[]
  } catch {
    throw new Error(`eslint produced no JSON report: ${stdout.slice(0, 200)}`)
  }
  assertEslintParsed(files)
  return files.flatMap((file) => {
    const source =
      file.messages.length > 0 && existsSync(file.filePath)
        ? readFileSync(file.filePath, 'utf8')
        : ''
    return file.messages.flatMap((message) => {
      if (!message.ruleId?.startsWith(prefix)) return []
      const rule = message.ruleId.slice(prefix.length)
      const code = `${family.code}/${rule}`
      if (isDisabled(code, disabled)) return []
      const partial = {
        code,
        severity: 'error' as const,
        path: relative(root, file.filePath).replaceAll('\\', '/'),
        line: message.line ?? 0,
        message: message.message,
        subject: rule,
      }
      return [
        {
          ...partial,
          fingerprint: fingerprintFinding(
            partial,
            reportedSource(source, message) ?? message.message,
          ),
        },
      ]
    })
  })
}
