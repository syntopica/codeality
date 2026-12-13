import type { PolicyClause } from '@/rules/PolicyClause.js'

export type EffectivePolicy = { using?: PolicyClause; check?: PolicyClause }
