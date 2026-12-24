import type { FunctionState } from '@/rules/FunctionState.js'

/** True for a function that runs as its owner with the caller's search_path. */
export const isOpenDefiner = ({
  definer,
  pinned,
}: Pick<FunctionState, 'definer' | 'pinned'>): boolean => definer && !pinned
