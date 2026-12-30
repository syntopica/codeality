import type { getResolvedPDFJS } from 'unpdf'

export type PdfOperatorCodes = Awaited<
  ReturnType<typeof getResolvedPDFJS>
>['OPS']
