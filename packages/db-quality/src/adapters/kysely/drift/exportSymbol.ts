import type { ExportSymbolOptions } from '@/adapters/kysely/drift/ExportSymbolOptions.js'
import type ts from 'typescript'

// Looks up a named export of the compiled check probe module, so the caller
// can read its declared type off the checker.
export const exportSymbol = ({
  checker,
  sourceFile,
  name,
}: ExportSymbolOptions): ts.Symbol => {
  const moduleSymbol = checker.getSymbolAtLocation(sourceFile)
  if (moduleSymbol === undefined)
    throw new Error('check probe has no module symbol')
  const symbol = checker
    .getExportsOfModule(moduleSymbol)
    .find((candidate) => candidate.name === name)
  if (symbol === undefined)
    throw new Error(`check probe did not export ${name}`)
  return symbol
}
