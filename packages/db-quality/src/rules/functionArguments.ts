import { argumentType } from '@/rules/argumentType.js'
import { splitTopLevel } from '@/sql/splitTopLevel.js'

/** The types that identify a function; names, defaults, modes and `out` arguments do not count. */
export const functionArguments = (list: string): string[] =>
  splitTopLevel(list)
    .filter(
      (argument) => !/^(?:(?:(?:"[^"]*")+|[^\s"(),.;]+) )?out /.test(argument),
    )
    .map(argumentType)
