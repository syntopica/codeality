import type { DriftTypeScript } from '@/adapters/kysely/drift/DriftTypeScript.js'
import type ts from 'typescript'

/** True when the generated types name `Buffer` and nothing the project loads declares it. */
export const bufferIsUnresolved = (
  tsModule: DriftTypeScript,
  checker: ts.TypeChecker,
  liveFile: ts.SourceFile,
): boolean =>
  /\bBuffer\b/.test(liveFile.text) &&
  !checker
    .getSymbolsInScope(liveFile, tsModule.SymbolFlags.Type)
    .some((symbol) => symbol.name === 'Buffer')
