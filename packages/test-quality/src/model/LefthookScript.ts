/** A script file a lefthook hook runs, as the config names it. */
export type LefthookScript = {
  name: string
  runner: string | undefined
  /** The `root:` it runs in, `.` without one. */
  directory: string
}
