import { useCallback, useRef } from "react"
import { useNotifications } from "@/contexts/NotificationsContext"
import { toast } from "@/components/ui/sonner"
import type { InventoryItem } from "@/utils/inventoryHelpers"

/** Tracks items that already fired an alert this session to avoid duplicates */
const alreadyAlerted = new Set<string>()

export interface AutoRequisition {
  id: string
  title: string
  itemId: string
  itemName: string
  itemSku: string
  currentStock: number
  reorderPoint: number
  suggestedQty: number
  unit: string
  unitCost: number
  createdAt: string
  status: "مسودة"
}

/**
 * Hook that checks reorder points after stock updates.
 * - Sends a notification via the global notification system
 * - Creates an auto-requisition entry returned to the caller
 * - Shows a sonner toast for immediate feedback
 */
export function useReorderAlerts() {
  const { addNotification } = useNotifications()
  const autoReqsRef = useRef<AutoRequisition[]>([])

  const checkReorderPoint = useCallback(
    (item: InventoryItem, newStock: number): AutoRequisition | null => {
      // Only trigger when stock drops to or below reorder point
      if (newStock > item.reorderPoint) return null
      // Skip if already alerted this session
      if (alreadyAlerted.has(item.id)) return null
      alreadyAlerted.add(item.id)

      const suggestedQty = Math.max(item.maxLevel - newStock, item.reorderPoint * 2)
      const isCritical = newStock <= item.minLevel

      // Global notification
      addNotification({
        title: isCritical ? "⚠️ نفاد وشيك - إعادة طلب تلقائية" : "📦 مستوى مخزون منخفض",
        message: `${item.name} (${item.sku}): الرصيد ${newStock} ${item.unit} ≤ نقطة إعادة الطلب ${item.reorderPoint}. تم إنشاء طلب احتياج تلقائي بكمية ${suggestedQty} ${item.unit}.`,
        type: isCritical ? "error" : "warning",
        link: "/procurement/requisitions",
        icon: isCritical ? "alert-triangle" : "package",
      })

      // Sonner toast for immediate feedback
      if (isCritical) {
        toast.error(`نفاد وشيك: ${item.name}`, `الرصيد ${newStock} - تم إنشاء طلب احتياج تلقائي`)
      } else {
        toast.warning(`مخزون منخفض: ${item.name}`, `الرصيد ${newStock} - تم إنشاء طلب احتياج تلقائي`)
      }

      // Auto-requisition object
      const autoReq: AutoRequisition = {
        id: `AUTO-PR-${Date.now().toString(36).toUpperCase()}`,
        title: `إعادة طلب تلقائي - ${item.name}`,
        itemId: item.id,
        itemName: item.name,
        itemSku: item.sku,
        currentStock: newStock,
        reorderPoint: item.reorderPoint,
        suggestedQty,
        unit: item.unit,
        unitCost: item.unitCost,
        createdAt: new Date().toISOString(),
        status: "مسودة",
      }

      autoReqsRef.current = [autoReq, ...autoReqsRef.current]
      return autoReq
    },
    [addNotification]
  )

  /** Batch-check multiple items (e.g. after stocktaking) */
  const checkMultipleItems = useCallback(
    (itemsWithNewStock: { item: InventoryItem; newStock: number }[]): AutoRequisition[] => {
      const results: AutoRequisition[] = []
      for (const { item, newStock } of itemsWithNewStock) {
        const req = checkReorderPoint(item, newStock)
        if (req) results.push(req)
      }
      return results
    },
    [checkReorderPoint]
  )

  return {
    checkReorderPoint,
    checkMultipleItems,
    autoRequisitions: autoReqsRef.current,
  }
}
