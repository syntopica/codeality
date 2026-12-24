import type { EslintMessage } from '@/adapters/eslint/EslintMessage.js'

export type EslintFileResult = { filePath: string; messages: EslintMessage[] }
