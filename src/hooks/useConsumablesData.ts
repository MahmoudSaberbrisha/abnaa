import { useQuery, useMutation, useQueryClient } from "@tanstack/react-query"
import { supabase } from "@/integrations/supabase/client"
import { toast } from "@/components/ui/sonner"
import type { Consumable, DispenseRequest, ConsumptionRecord, ReorderAlert } from "@/utils/consumableHelpers"

// ====== Mapping Functions ======

function mapDbConsumable(row: any): Consumable {
  return {
    id: row.code || row.id,
    name: row.name,
    category: row.category || "مستلزمات مكتبية",
    unit: row.unit || "قطعة",
    monthlyRate: Number(row.monthly_rate) || 0,
    currentStock: Number(row.current_stock) || 0,
    reorderLevel: Number(row.reorder_level) || 0,
    maxStock: Number(row.max_stock) || 0,
    unitCost: Number(row.unit_cost) || 0,
    lastRefill: row.last_refill || "",
    supplier: row.supplier || "",
    location: row.location || "",
    barcode: row.barcode || "",
    expiryDate: row.expiry_date || undefined,
    batchNumber: row.batch_number || undefined,
    notes: row.notes || undefined,
  }
}

function mapDbDispenseRequest(row: any): DispenseRequest {
  return {
    id: row.request_number || row.id,
    consumableId: row.consumable_id || "",
    consumableName: row.consumable_name || "",
    department: row.department || "",
    requester: row.requester || "",
    quantity: Number(row.quantity) || 0,
    unit: row.unit || "قطعة",
    status: row.status || "جديد",
    requestDate: row.request_date || row.created_at,
    approvedBy: row.approved_by || undefined,
    approvedDate: row.approved_date || undefined,
    dispensedDate: row.dispensed_date || undefined,
    justification: row.justification || "",
    priority: row.priority || "عادي",
  }
}

function mapDbConsumptionRecord(row: any): ConsumptionRecord {
  return {
    month: row.month,
    category: row.category,
    planned: Number(row.planned) || 0,
    actual: Number(row.actual) || 0,
    variance: Number(row.variance) || 0,
  }
}

function mapDbReorderAlert(row: any): ReorderAlert {
  return {
    id: row.id,
    consumableId: row.consumable_id || "",
    consumableName: row.consumable_name || "",
    currentStock: Number(row.current_stock) || 0,
    reorderLevel: Number(row.reorder_level) || 0,
    maxStock: Number(row.max_stock) || 0,
    daysUntilStockout: Number(row.days_until_stockout) || 0,
    alertLevel: row.alert_level || "عادي",
    suggestedOrderQty: Number(row.suggested_order_qty) || 0,
    estimatedCost: Number(row.estimated_cost) || 0,
    supplier: row.supplier || "",
    leadTimeDays: Number(row.lead_time_days) || 0,
  }
}

// ====== Hooks ======

export function useConsumables() {
  return useQuery({
    queryKey: ["consumables"],
    queryFn: async () => {
      const { data, error } = await supabase.from("consumables").select("*").order("created_at", { ascending: false })
      if (error) throw error
      return (data || []).map(mapDbConsumable)
    },
  })
}

export function useDispenseRequests() {
  return useQuery({
    queryKey: ["consumable-dispense-requests"],
    queryFn: async () => {
      const { data, error } = await supabase.from("consumable_dispense_requests").select("*").order("created_at", { ascending: false })
      if (error) throw error
      return (data || []).map(mapDbDispenseRequest)
    },
  })
}

export function useConsumptionRecords() {
  return useQuery({
    queryKey: ["consumable-consumption-records"],
    queryFn: async () => {
      const { data, error } = await supabase.from("consumable_consumption_records").select("*")
      if (error) throw error
      return (data || []).map(mapDbConsumptionRecord)
    },
  })
}

export function useReorderAlertsConsumables() {
  return useQuery({
    queryKey: ["consumable-reorder-alerts"],
    queryFn: async () => {
      const { data, error } = await supabase.from("consumable_reorder_alerts").select("*").eq("is_active", true)
      if (error) throw error
      return (data || []).map(mapDbReorderAlert)
    },
  })
}

export function useAddConsumable() {
  const qc = useQueryClient()
  return useMutation({
    mutationFn: async (item: Partial<Consumable>) => {
      const { error } = await supabase.from("consumables").insert({
        code: item.id || `CSM-${Date.now()}`,
        name: item.name!,
        category: item.category,
        unit: item.unit,
        monthly_rate: item.monthlyRate,
        current_stock: item.currentStock,
        reorder_level: item.reorderLevel,
        max_stock: item.maxStock,
        unit_cost: item.unitCost,
        last_refill: item.lastRefill,
        supplier: item.supplier,
        location: item.location,
        barcode: item.barcode,
        expiry_date: item.expiryDate,
        batch_number: item.batchNumber,
        notes: item.notes,
      })
      if (error) throw error
    },
    onSuccess: () => { qc.invalidateQueries({ queryKey: ["consumables"] }); toast.success("تم إضافة المستهلك") },
    onError: () => toast.error("خطأ في إضافة المستهلك"),
  })
}

export function useUpdateConsumable() {
  const qc = useQueryClient()
  return useMutation({
    mutationFn: async ({ id, ...updates }: Partial<Consumable> & { id: string }) => {
      const { error } = await supabase.from("consumables").update({
        name: updates.name,
        category: updates.category,
        unit: updates.unit,
        monthly_rate: updates.monthlyRate,
        current_stock: updates.currentStock,
        reorder_level: updates.reorderLevel,
        max_stock: updates.maxStock,
        unit_cost: updates.unitCost,
        supplier: updates.supplier,
        location: updates.location,
        notes: updates.notes,
        updated_at: new Date().toISOString(),
      }).eq("code", id)
      if (error) throw error
    },
    onSuccess: () => { qc.invalidateQueries({ queryKey: ["consumables"] }); toast.success("تم تحديث المستهلك") },
    onError: () => toast.error("خطأ في تحديث المستهلك"),
  })
}

export function useDeleteConsumable() {
  const qc = useQueryClient()
  return useMutation({
    mutationFn: async (code: string) => {
      const { error } = await supabase.from("consumables").delete().eq("code", code)
      if (error) throw error
    },
    onSuccess: () => { qc.invalidateQueries({ queryKey: ["consumables"] }); toast.success("تم حذف المستهلك") },
    onError: () => toast.error("خطأ في حذف المستهلك"),
  })
}

export function useAddDispenseRequest() {
  const qc = useQueryClient()
  return useMutation({
    mutationFn: async (req: Partial<DispenseRequest>) => {
      const { error } = await supabase.from("consumable_dispense_requests").insert({
        request_number: req.id || `DSP-${Date.now()}`,
        consumable_name: req.consumableName!,
        consumable_id: null,
        department: req.department,
        requester: req.requester!,
        quantity: req.quantity,
        unit: req.unit,
        status: req.status || "جديد",
        justification: req.justification,
        priority: req.priority,
      })
      if (error) throw error
    },
    onSuccess: () => { qc.invalidateQueries({ queryKey: ["consumable-dispense-requests"] }); toast.success("تم إنشاء طلب الصرف") },
    onError: () => toast.error("خطأ في إنشاء طلب الصرف"),
  })
}
