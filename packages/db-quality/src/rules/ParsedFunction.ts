import type { FunctionSignature } from '@/rules/FunctionSignature.js'

/** A signature and the text after it, bodies, strings and groups removed. */
export type ParsedFunction = { signature: FunctionSignature; options: string }
