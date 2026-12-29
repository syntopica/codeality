import type { ListedAction } from '@/capture/ListedAction.js'

/** What one menu is opened once by: its place and name, figures aside. */
export const menuKeyOf = ({ name, place }: ListedAction): string =>
  `${place} ${name.replaceAll(/\d+/g, '#')}`
