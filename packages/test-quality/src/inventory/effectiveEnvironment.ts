import { ENVIRONMENT_DOCBLOCK } from '@/model/ENVIRONMENT_DOCBLOCK.js'

/**
 * The environment a file runs in: its own docblock wins over its project's.
 * vitest reads `@jest-environment` too, for suites that come from jest, and
 * the first docblock of either spelling wins.
 */
export const effectiveEnvironment = (
  source: string,
  projectEnvironment: string,
): string =>
  ENVIRONMENT_DOCBLOCK.exec(
    source.replaceAll(/@jest-environment(?=\s)/g, '@vitest-environment'),
  )?.[1] ?? projectEnvironment
