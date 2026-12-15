import { DOM_SETUP_MODULE } from '@/model/DOM_SETUP_MODULE.js'
import { STATIC_IMPORT } from '@/model/STATIC_IMPORT.js'

/** The DOM-only modules a setup file loads as soon as it runs. */
export const domSetupImports = (source: string): string[] =>
  [...source.matchAll(STATIC_IMPORT)]
    .map((match) => match[1] ?? match[2] ?? '')
    .filter((module) => DOM_SETUP_MODULE.test(module))
