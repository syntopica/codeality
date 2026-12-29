import { publicRuntimeConfigSchema } from '../../app/publicRuntimeConfigSchema'

// Nitro runs its plugins once, before it listens, so a throw stops the start.
export default defineNitroPlugin(() => {
  publicRuntimeConfigSchema.parse(useRuntimeConfig().public)
})
