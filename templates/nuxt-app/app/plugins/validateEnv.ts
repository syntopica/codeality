import { publicRuntimeConfigSchema } from '~/publicRuntimeConfigSchema'

// Checks the public runtime config the browser received. It also runs for every
// server-rendered request; the check that stops the server from starting is
// server/plugins/validateRuntimeConfig.ts.
export default defineNuxtPlugin(() => {
  const config = useRuntimeConfig()
  publicRuntimeConfigSchema.parse(config.public)
})
