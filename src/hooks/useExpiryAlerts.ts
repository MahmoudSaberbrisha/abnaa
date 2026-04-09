import { useMemo } from "react"
import type { InventoryItem } from "@/utils/inventoryHelpers"

export interface ExpiryAlert {
  item: InventoryItem
  daysUntilExpiry: number
  severity: "critical" | "warning" | "info"
}

/**
 * Scans inventory items for upcoming expiry dates.
 * Returns categorized alerts (30/60/90 days).
 */
export function useExpiryAlerts(items: InventoryItem[]) {
  const alerts = useMemo(() => {
    const now = new Date()
    const result: ExpiryAlert[] = []

    for (const item of items) {
      if (!item.expiryDate) continue
      const expiry = new Date(item.expiryDate)
      const diffMs = expiry.getTime() - now.getTime()
      const diffDays = Math.ceil(diffMs / (1000 * 60 * 60 * 24))

      if (diffDays > 90) continue

      let severity: ExpiryAlert["severity"] = "info"
      if (diffDays <= 0) severity = "critical"
      else if (diffDays <= 30) severity = "critical"
      else if (diffDays <= 60) severity = "warning"
      else severity = "info"

      result.push({ item, daysUntilExpiry: diffDays, severity })
    }

    return result.sort((a, b) => a.daysUntilExpiry - b.daysUntilExpiry)
  }, [items])

  const criticalCount = alerts.filter(a => a.severity === "critical").length
  const warningCount = alerts.filter(a => a.severity === "warning").length
  const expiredCount = alerts.filter(a => a.daysUntilExpiry <= 0).length

  return { alerts, criticalCount, warningCount, expiredCount }
}
