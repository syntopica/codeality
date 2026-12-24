import type { DriftTypeScript } from '@/adapters/kysely/drift/DriftTypeScript.js'
import type { DatabaseTypeRef } from '@/config/DatabaseTypeRef.js'
import type ts from 'typescript'

/** Parameters for locating the type `kysely.databaseType` names. */
export type ExportedTypePropertyOptions = {
  tsModule: DriftTypeScript
  checker: ts.TypeChecker
  probeFile: ts.SourceFile
  root: string
  ref: DatabaseTypeRef
}
