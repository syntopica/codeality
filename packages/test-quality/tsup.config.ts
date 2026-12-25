import { cliTsupOptions } from '@syntopica/gate-kit/cliTsupOptions'
import { defineConfig } from 'tsup'

export default defineConfig({
  ...cliTsupOptions(import.meta.dirname),
  entry: {
    cli: 'src/cli.ts',
    'slow-tests': 'src/reporters/SlowTestReporter.ts',
  },
})
