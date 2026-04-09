import { useCallback } from "react"
import { supabase } from "@/integrations/supabase/client"
import { toast } from "@/components/ui/sonner"

export interface MaterialItem {
  name: string
  qty: number
  cost?: number
}

/**
 * Hook to deduct materials/spare parts from inventory (consumables table)
 * when used in work orders (facilities, fleet, IT maintenance).
 */
export function useInventoryDeduction() {
  const deductMaterials = useCallback(async (
    materials: MaterialItem[],
    sourceRef: string, // e.g. "WO-001" or "IT-OP-001"
    sourceType: string  // e.g. "facility_work_order" or "it_maintenance"
  ) => {
    if (!materials || materials.length === 0) return { success: true, deducted: 0, skipped: 0 }

    let deducted = 0
    let skipped = 0

    for (const mat of materials) {
      if (!mat.name || !mat.qty || mat.qty <= 0) continue

      // Find matching consumable by name (case-insensitive partial match)
      const { data: items } = await supabase
        .from("consumables")
        .select("id, name, current_stock, unit_cost")
        .ilike("name", `%${mat.name}%`)
        .limit(1)

      if (!items || items.length === 0) {
        skipped++
        continue
      }

      const item = items[0]
      const newStock = Math.max(0, (item.current_stock || 0) - mat.qty)

      const { error } = await supabase
        .from("consumables")
        .update({ current_stock: newStock, updated_at: new Date().toISOString() })
        .eq("id", item.id)

      if (error) {
        console.error(`Inventory deduction error for ${mat.name}:`, error)
        skipped++
      } else {
        deducted++

        // Log the deduction in consumable_dispense_requests for audit trail
        await supabase.from("consumable_dispense_requests" as any).insert({
          consumable_id: item.id,
          consumable_name: item.name,
          quantity: mat.qty,
          department: sourceType,
          justification: `خصم تلقائي — ${sourceRef}`,
          status: "تم الصرف",
          request_date: new Date().toISOString().split("T")[0],
          dispensed_date: new Date().toISOString().split("T")[0],
          priority: "عادية",
        } as any)
      }
    }

    if (deducted > 0) {
      toast.success(`تم خصم ${deducted} صنف من المخزون`, {
        description: skipped > 0 ? `${skipped} أصناف لم يتم العثور عليها في المخزون` : undefined,
      })
    } else if (skipped > 0) {
      toast.info("لم يتم العثور على الأصناف المستخدمة في المخزون")
    }

    return { success: true, deducted, skipped }
  }, [])

  return { deductMaterials }
}
