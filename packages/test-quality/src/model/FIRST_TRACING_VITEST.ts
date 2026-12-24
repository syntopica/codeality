/**
 * The Vitest release line, as [major, minor], from which `related` always links
 * global setup, what the setup and the config import, and `__mocks__` files to
 * the tests. Late 5.0 patches do too; the whole suite is only slower there.
 */
export const FIRST_TRACING_VITEST = [5, 1] as const
