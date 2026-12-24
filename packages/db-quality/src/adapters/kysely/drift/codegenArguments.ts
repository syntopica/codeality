import { CodegenDriverOf } from '@/adapters/kysely/drift/CodegenDriverOf.js'

// typescript is named because kysely-codegen requires it and declares it in
// neither its dependencies nor its peers, so npx would not install it.
/** The npx arguments that make kysely-codegen write the live types to `outFile`; the URL goes in the environment. */
export const codegenArguments = (
  outFile: string,
  dialect: 'postgres' | 'mysql',
  camelCase: boolean,
): string[] => [
  '--yes',
  '--package',
  'kysely-codegen@0.20.0',
  '--package',
  'kysely@0',
  '--package',
  CodegenDriverOf[dialect],
  '--package',
  'typescript@5',
  'kysely-codegen',
  '--dialect',
  dialect,
  '--url',
  'env(CODEALITY_DB_URL)',
  '--out-file',
  outFile,
  '--log-level',
  'error',
  ...(camelCase ? ['--camel-case'] : []),
  ...(dialect === 'postgres' ? ['--include-pattern', 'public.*'] : []),
]
