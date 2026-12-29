/** The join types that return outer rows without a match, so read the outer input whatever the hash table holds. */
export const HASH_JOINS_KEEPING_OUTER = new Set(['Left', 'Full', 'Anti'])
