import { modelNameAt } from '@/adapters/prisma/modelNameAt.js'
import type { PrismaLintReport } from '@/adapters/prisma/PrismaLintReport.js'
import type { PrismaViolation } from '@/adapters/prisma/PrismaViolation.js'
import type { DisableEntry } from '@/config/DisableEntry.js'
import { isDisabled } from '@/config/isDisabled.js'
import type { Finding } from '@/model/Finding.js'
import { fingerprintFinding } from '@/model/fingerprintFinding.js'

export const parsePrismaLintReport = (
  stderr: string,
  root: string,
  disabled: DisableEntry[],
): Finding[] => {
  if (!stderr.trim()) return []
  let violations: PrismaViolation[]
  try {
    violations = (JSON.parse(stderr) as PrismaLintReport).violations
  } catch {
    throw new Error(
      `prisma-lint produced no JSON report: ${stderr.slice(0, 200)}`,
    )
  }
  return violations.flatMap((violation) => {
    const code = `BDB200/${violation.ruleName}`
    if (isDisabled(code, disabled)) return []
    const partial = {
      code,
      severity: 'error' as const,
      path: violation.fileName,
      line: violation.location.startLine,
      message: violation.message,
      subject: /Field "([^"]+)"/.exec(violation.message)?.[1] ?? '',
    }
    // prisma-lint's message names the field only, so two models with a `userId`
    // would share one fingerprint.
    const model = modelNameAt(root, partial.path, partial.line)
    const context = model ? `${model}: ${violation.message}` : violation.message
    return [
      {
        ...partial,
        fingerprint: fingerprintFinding(partial, context),
      },
    ]
  })
}
