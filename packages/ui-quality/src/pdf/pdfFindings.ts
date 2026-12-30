import type { Finding } from '@/model/Finding.js'
import { fingerprintFinding } from '@/model/fingerprintFinding.js'
import { fontProblems } from '@/pdf/fontProblems.js'
import { leftDriftProblems } from '@/pdf/leftDriftProblems.js'
import { marginProblems } from '@/pdf/marginProblems.js'
import { overlapProblems } from '@/pdf/overlapProblems.js'
import type { PdfPage } from '@/pdf/PdfPage.js'

/** The findings of one document: the input is the route, the page the screen. */
export const pdfFindings = (
  input: string,
  pages: PdfPage[],
  margin: number,
): Finding[] =>
  pages.flatMap((page) =>
    [
      ...overlapProblems(page),
      ...marginProblems(page, margin, pages),
      ...leftDriftProblems(page),
      ...fontProblems(page),
    ].map((problem) => ({
      ...problem,
      severity: 'error' as const,
      route: input,
      screens: [`page ${String(page.number)}`],
      fingerprint: fingerprintFinding(
        problem.rule,
        input,
        '*',
        `${String(page.number)}|${problem.subject}`,
      ),
    })),
  )
