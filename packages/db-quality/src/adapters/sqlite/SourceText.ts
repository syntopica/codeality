/** SQL whose sources a plan may show, a statement or the text of a view it reads, with the CTE names it defines. */
export type SourceText = { sql: string; ctes: Set<string> }
