import { join } from 'node:path'

import type { DeclaredProperty } from '@/adapters/kysely/drift/DeclaredProperty.js'
import { declaredPropertyOf } from '@/adapters/kysely/drift/declaredPropertyOf.js'
import type { ExportedTypePropertyOptions } from '@/adapters/kysely/drift/ExportedTypePropertyOptions.js'
import { rootRelativeOf } from '@/adapters/kysely/drift/rootRelativeOf.js'

// Where the exported Database type is written, for a table that has no
// declaration of its own. The probe imports it as `Hand`; following that alias
// reaches the module a re-export takes it from. A type that comes from outside
// the project's own files is located at the configured module instead.
export const exportedTypeProperty = ({
  tsModule,
  checker,
  probeFile,
  root,
  ref,
}: ExportedTypePropertyOptions): DeclaredProperty => {
  const imported = checker
    .getSymbolsInScope(probeFile, tsModule.SymbolFlags.Alias)
    .find((symbol) => symbol.name === 'Hand')
  const declaration =
    imported && checker.getAliasedSymbol(imported).declarations?.[0]
  const property = declaration && declaredPropertyOf(tsModule, declaration)
  const segments = property
    ? rootRelativeOf(root)(property.path).split('/')
    : ['..']
  return property && !segments.some((s) => s === '..' || s === 'node_modules')
    ? property
    : { path: join(root, ref.path), line: 0 }
}
