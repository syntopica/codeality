import type { Finding } from '@/model/Finding.js'
import type { InventoryError } from '@/tools/InventoryError.js'

/** The suite could not be listed, so nothing about it was checked. */
export const inventoryUnavailable = ({
  message,
  evidence,
}: InventoryError): Finding => ({
  rule: 'inventory-unavailable',
  severity: 'error',
  message,
  evidence,
})
