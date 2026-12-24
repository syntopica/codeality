/** One command of a script line: the tool it runs and that tool's arguments. */
export type ToolCall = {
  tool: string
  args: string[]
  /** Run as `pnpm <tool>`, where a package script of that name wins. */
  byName: boolean
}
