/** An open construct of a PL/pgSQL block: whether its statements may not run, and how many statements came before it. */
export type BlockFrame = { branch: boolean; start: number }
