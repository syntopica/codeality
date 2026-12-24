import type { DriftTypeScript } from '@/adapters/kysely/drift/DriftTypeScript.js'
import type ts from 'typescript'

/** True when the generated types import `postgres-interval` and the project does not resolve it. */
export const intervalIsUnresolved = (
  tsModule: DriftTypeScript,
  checker: ts.TypeChecker,
  liveFile: ts.SourceFile,
): boolean =>
  liveFile.statements.some(
    (statement) =>
      tsModule.isImportDeclaration(statement) &&
      tsModule.isStringLiteral(statement.moduleSpecifier) &&
      statement.moduleSpecifier.text === 'postgres-interval' &&
      checker.getSymbolAtLocation(statement.moduleSpecifier) === undefined,
  )
