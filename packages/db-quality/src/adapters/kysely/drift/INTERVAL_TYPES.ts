/**
 * The declarations of `postgres-interval`, for a project whose node_modules
 * does not expose the package: it is a dependency of pg, not of the project.
 */
export const INTERVAL_TYPES = `export interface IPostgresInterval {
  years?: number
  months?: number
  days?: number
  hours?: number
  minutes?: number
  seconds?: number
  milliseconds?: number
  toPostgres(): string
  toISO(): string
  toISOString(): string
  toISOStringShort(): string
}
`
