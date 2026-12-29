import tailwindcss from '@tailwindcss/vite'
import react from '@vitejs/plugin-react'
import path from 'node:path'
import { defineConfig, loadEnv } from 'vite'

import { envSchema } from './src/envSchema'

export default defineConfig({
  plugins: [
    react(),
    tailwindcss(),
    // A build inlines these values, so a missing one has to stop it here.
    {
      name: 'require-env',
      apply: 'build',
      config: (_, { mode }) => {
        const env = envSchema.parse(loadEnv(mode, import.meta.dirname))
        if (new URL(env.VITE_API_BASE_URL).hostname === 'api.example.com') {
          console.warn(
            'This build calls the example API: set VITE_API_BASE_URL.',
          )
        }
      },
    },
  ],
  server: {
    // The window opens `devUrl` of src-tauri/tauri.conf.json, so another port
    // would show whatever else is listening there.
    port: 5173,
    strictPort: true,
    // Cargo writes thousands of files under src-tauri/target.
    watch: { ignored: ['**/src-tauri/**'] },
  },
  resolve: {
    alias: {
      '@': path.resolve(import.meta.dirname, './src'),
    },
  },
})
