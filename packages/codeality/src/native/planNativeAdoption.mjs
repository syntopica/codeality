import { nativeOperations } from './nativeOperations.mjs'
import { readNativePlan } from './readNativePlan.mjs'

/** Everything the ecosystem's `init` would write, for an unadopted project. */
export async function planNativeAdoption(ctx, finding, options) {
  return nativeOperations(ctx, finding, await readNativePlan(ctx, options))
}
