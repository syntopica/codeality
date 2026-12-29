import * as z from 'zod/mini'

import { envSchema } from '@/envSchema'

export const env = z.parse(envSchema, import.meta.env)
