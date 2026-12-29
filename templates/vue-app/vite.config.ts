import tailwindcss from '@tailwindcss/vite'
import vue from '@vitejs/plugin-vue'
import path from 'node:path'
import { defineConfig, loadEnv } from 'vite'

import { envSchema } from './src/envSchema'

export default defineConfig({
  plugins: [
    vue(),
    tailwindcss(),
    // A build inlines these values, so a missing one has to stop it here.
    {
      name: 'require-env',
      apply: 'build',
      config: (_, { mode }) => {
        envSchema.parse(loadEnv(mode, import.meta.dirname))
      },
    },
  ],
  resolve: {
    alias: {
      '@': path.resolve(import.meta.dirname, './src'),
    },
  },
})
