import { createRequire } from 'node:module'

import type { TypeScriptModule } from '@/postgrest/TypeScriptModule.js'
import { ToolMissingError } from '@/tools/ToolMissingError.js'

/**
 * The project's typescript, else the one installed next to this package.
 * An optional peer: only the PostgREST rules and the Kysely type drift audit
 * need it, so it is never imported statically and its absence is exit 3, not
 * a crash of every command.
 */
export const loadTypeScript = (
  bases: string[],
  hint = 'install typescript in the project to run the PostgREST rules',
): TypeScriptModule => {
  for (const base of bases) {
    try {
      const compiler = createRequire(base)(
        'typescript',
      ) as Partial<TypeScriptModule>
      if (!compiler.createSourceFile)
        throw new ToolMissingError(
          'a typescript with a compiler API',
          `typescript ${compiler.version ?? '7'} has none; install "typescript": "npm:@typescript/typescript6@^6.0.2" and keep the native compiler as "@typescript/native"`,
        )
      return compiler as TypeScriptModule
    } catch (error) {
      if ((error as NodeJS.ErrnoException).code !== 'MODULE_NOT_FOUND')
        throw error
    }
  }
  throw new ToolMissingError('typescript', hint)
}
