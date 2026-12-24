/** Rules the base preset adds to strictTypeChecked. Several need type information. */
export const TYPESCRIPT_RULES = {
  '@typescript-eslint/no-explicit-any': 'error',
  '@typescript-eslint/no-non-null-assertion': 'error',
  '@typescript-eslint/no-floating-promises': 'error',
  '@typescript-eslint/no-misused-promises': 'error',
  '@typescript-eslint/consistent-type-imports': [
    'error',
    { prefer: 'type-imports', fixStyle: 'separate-type-imports' },
  ],
  '@typescript-eslint/switch-exhaustiveness-check': 'error',
  // Prefer `type` over `interface` — consistent with the types-in-own-file convention
  '@typescript-eslint/consistent-type-definitions': ['error', 'type'],
  // Class properties that are never reassigned should be readonly
  '@typescript-eslint/prefer-readonly': 'error',
  // A function that returns a promise on one path and a value on
  // another is awaited correctly by accident. Marking it `async`
  // makes both paths a promise, which is what every caller assumes.
  '@typescript-eslint/promise-function-async': 'error',
  'no-unused-vars': 'off',
} as const
