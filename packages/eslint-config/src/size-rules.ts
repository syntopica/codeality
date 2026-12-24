/** File and function budgets of the code-quality preset. */
export const SIZE_RULES = {
  'max-lines': [
    'error',
    { max: 100, skipBlankLines: true, skipComments: true },
  ],
  'max-lines-per-function': [
    'warn',
    { max: 50, skipBlankLines: true, skipComments: true, IIFEs: true },
  ],
  complexity: ['warn', { max: 10 }],
  'max-depth': ['warn', { max: 4 }],
  'max-params': ['warn', { max: 4 }],
} as const
