import type { ShellStep } from '@/inventory/ShellStep.js'

/** The commands of a script in order, and the directory the script ends in. */
export type ShellWalk = { steps: ShellStep[]; directory: string }
