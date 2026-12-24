import type { CommandIo } from '@/commands/CommandIo.js'

/** The two reads following an import needs. */
export type FileReader = Pick<CommandIo, 'readText' | 'realPath'>
