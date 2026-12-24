// Only a B-tree serves a search on its leading columns, and a partial index
// does not hold every row.
/** True when the arguments of an index attribute describe a B-tree over every row. */
export const isWholeBtree = (args: string): boolean =>
  !/\btype\s*:\s*(?!BTree\b)\w/.test(args) && !/\bwhere\s*:/.test(args)
