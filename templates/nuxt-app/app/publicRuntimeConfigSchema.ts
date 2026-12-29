import { z } from 'zod'

export const publicRuntimeConfigSchema = z.object({
  apiBaseUrl: z.url('NUXT_PUBLIC_API_BASE_URL is missing or not a URL'),
})
