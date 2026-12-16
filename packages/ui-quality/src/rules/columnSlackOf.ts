import type { ElementBox } from '@/model/ElementBox.js'
import { textSlackOf } from '@/rules/textSlackOf.js'

/**
 * The width `cell` leaves unused in every row of its list: the least slack
 * among the cells at its position in the rows beside its own. A column is as
 * wide as its longest entry needs, so room one short entry leaves is not room
 * to give away.
 */
export const columnSlackOf = (
  cell: ElementBox,
  elements: ElementBox[],
  children: Map<number, ElementBox[]>,
): number => {
  const row = elements.find((element) => element.id === cell.parent)
  if (!row) return textSlackOf(cell, children)
  const index = (children.get(row.id) ?? []).indexOf(cell)
  const rows =
    row.parent === null
      ? elements.filter((element) => element.parent === null)
      : (children.get(row.parent) ?? [])
  const peers = rows
    .filter((other) => other.tag === row.tag)
    .map((other) => children.get(other.id)?.[index])
    .filter((peer): peer is ElementBox => peer !== undefined)
  return Math.min(...peers.map((peer) => textSlackOf(peer, children)))
}
