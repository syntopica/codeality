import { ConfigError } from '@syntopica/gate-kit/ConfigError'

/**
 * The project's vitest could not list the suite. `check` reports it as a
 * finding with this evidence; other commands stop on it as a configuration
 * error.
 */
export class InventoryError extends ConfigError {
  readonly evidence: string[]

  constructor(message: string, evidence: string[]) {
    super(message)
    this.evidence = evidence
  }
}
