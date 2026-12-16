/**
 * The compiler options that decide how much TypeScript checks. Others in the
 * base preset (module format, target, emit) are a project's own business.
 */
export const STRICT_FLAGS = [
  'strict',
  'noImplicitAny',
  'strictNullChecks',
  'strictFunctionTypes',
  'strictBindCallApply',
  'strictPropertyInitialization',
  'noImplicitThis',
  'alwaysStrict',
  'useUnknownInCatchVariables',
  'noUncheckedIndexedAccess',
  'noImplicitReturns',
  'noFallthroughCasesInSwitch',
  'noPropertyAccessFromIndexSignature',
  'exactOptionalPropertyTypes',
  'noImplicitOverride',
  'allowUnreachableCode',
]
