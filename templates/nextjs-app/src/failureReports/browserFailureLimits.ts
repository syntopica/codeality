export const browserFailureLimits = {
  /** Errors one page load may report. */
  perPage: 5,
  /** Stack positions one report carries, innermost first. */
  frames: 20,
  /** The largest body the server reads: 20 frames fit well within it. */
  bytes: 8192,
  /**
   * Reports one server process accepts from an address, and from everyone. Both
   * windows are an hour, so a flood hides real errors for no longer than that.
   */
  perAddress: { limit: 10, windowMs: 3_600_000 },
  everyone: { limit: 30, windowMs: 3_600_000 },
} as const
