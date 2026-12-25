import { packageFilePath } from '@/tools/packageFilePath.js'

/** A file under the package's `assets/`. */
export const packageAssetPath = (name: string): string =>
  packageFilePath(`assets/${name}`)
