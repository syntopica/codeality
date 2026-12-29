/** A vitest run streamed to the terminal: its exit code and files executed, null without a report. */
export type SelectedRun = { exitCode: number; testFiles: number | null }
