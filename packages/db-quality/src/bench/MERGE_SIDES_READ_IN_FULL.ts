/** The inputs a merge join returns rows of even without a match, by join type, so it reads them to the end. Any other input stops when the opposite one ends. */
export const MERGE_SIDES_READ_IN_FULL: Record<string, string[]> = {
  Left: ['Outer'],
  Anti: ['Outer'],
  Right: ['Inner'],
  'Right Anti': ['Inner'],
  Full: ['Outer', 'Inner'],
}
