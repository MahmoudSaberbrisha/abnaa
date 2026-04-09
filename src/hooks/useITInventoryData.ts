import { useQuery, useMutation, useQueryClient } from "@tanstack/react-query"
import { supabase } from "@/integrations/supabase/client"
import { toast } from "@/components/ui/sonner"

export interface ITInventoryCampaign {
  id: string
  campaignNumber: string
  name: string
  description: string | null
  campaignDate: string
  startDate: string | null
  endDate: string | null
  scope: string
  department: string | null
  location: string | null
  assignedTo: string | null
  status: string
  totalItems: number
  matchedItems: number
  mismatchedItems: number
  missingItems: number
  surplusItems: number
  matchPercentage: number
  notes: string | null
  createdAt: string
  updatedAt: string
}

export interface ITInventoryItem {
  id: string
  campaignId: string
  deviceName: string
  deviceCategory: string | null
  serialNumber: string | null
  assetNumber: string | null
  barcode: string | null
  expectedLocation: string | null
  actualLocation: string | null
  expectedStatus: string | null
  actualStatus: string | null
  expectedCustodian: string | null
  actualCustodian: string | null
  condition: string | null
  matchStatus: string
  discrepancyType: string | null
  discrepancyNotes: string | null
  verifiedBy: string | null
  verifiedAt: string | null
  notes: string | null
  createdAt: string
  updatedAt: string
}

const mapCampaign = (r: any): ITInventoryCampaign => ({
  id: r.id,
  campaignNumber: r.campaign_number,
  name: r.name,
  description: r.description,
  campaignDate: r.campaign_date,
  startDate: r.start_date,
  endDate: r.end_date,
  scope: r.scope,
  department: r.department,
  location: r.location,
  assignedTo: r.assigned_to,
  status: r.status,
  totalItems: r.total_items || 0,
  matchedItems: r.matched_items || 0,
  mismatchedItems: r.mismatched_items || 0,
  missingItems: r.missing_items || 0,
  surplusItems: r.surplus_items || 0,
  matchPercentage: r.match_percentage || 0,
  notes: r.notes,
  createdAt: r.created_at,
  updatedAt: r.updated_at,
})

const mapItem = (r: any): ITInventoryItem => ({
  id: r.id,
  campaignId: r.campaign_id,
  deviceName: r.device_name,
  deviceCategory: r.device_category,
  serialNumber: r.serial_number,
  assetNumber: r.asset_number,
  barcode: r.barcode,
  expectedLocation: r.expected_location,
  actualLocation: r.actual_location,
  expectedStatus: r.expected_status,
  actualStatus: r.actual_status,
  expectedCustodian: r.expected_custodian,
  actualCustodian: r.actual_custodian,
  condition: r.condition,
  matchStatus: r.match_status || "غير محدد",
  discrepancyType: r.discrepancy_type,
  discrepancyNotes: r.discrepancy_notes,
  verifiedBy: r.verified_by,
  verifiedAt: r.verified_at,
  notes: r.notes,
  createdAt: r.created_at,
  updatedAt: r.updated_at,
})

export function useITInventoryCampaigns() {
  return useQuery({
    queryKey: ["it-inventory-campaigns"],
    queryFn: async () => {
      const { data, error } = await supabase.from("it_inventory_campaigns").select("*").order("created_at", { ascending: false })
      if (error) throw error
      return (data || []).map(mapCampaign)
    },
  })
}

export function useITInventoryItems(campaignId?: string) {
  return useQuery({
    queryKey: ["it-inventory-items", campaignId],
    queryFn: async () => {
      let q = supabase.from("it_inventory_items").select("*").order("created_at", { ascending: false })
      if (campaignId) q = q.eq("campaign_id", campaignId)
      const { data, error } = await q
      if (error) throw error
      return (data || []).map(mapItem)
    },
    enabled: !!campaignId,
  })
}

export function useCreateITInventoryCampaign() {
  const qc = useQueryClient()
  return useMutation({
    mutationFn: async (d: Partial<ITInventoryCampaign>) => {
      const { error } = await supabase.from("it_inventory_campaigns").insert({
        name: d.name!,
        description: d.description,
        campaign_date: d.campaignDate,
        start_date: d.startDate,
        end_date: d.endDate,
        scope: d.scope,
        department: d.department,
        location: d.location,
        assigned_to: d.assignedTo,
        status: d.status || "مسودة",
        notes: d.notes,
      })
      if (error) throw error
    },
    onSuccess: () => { qc.invalidateQueries({ queryKey: ["it-inventory-campaigns"] }); toast.success("تم إنشاء حملة الجرد بنجاح") },
    onError: () => toast.error("حدث خطأ أثناء إنشاء الحملة"),
  })
}

export function useUpdateITInventoryCampaign() {
  const qc = useQueryClient()
  return useMutation({
    mutationFn: async ({ id, ...d }: Partial<ITInventoryCampaign> & { id: string }) => {
      const updates: any = { updated_at: new Date().toISOString() }
      if (d.name !== undefined) updates.name = d.name
      if (d.description !== undefined) updates.description = d.description
      if (d.campaignDate !== undefined) updates.campaign_date = d.campaignDate
      if (d.startDate !== undefined) updates.start_date = d.startDate
      if (d.endDate !== undefined) updates.end_date = d.endDate
      if (d.scope !== undefined) updates.scope = d.scope
      if (d.department !== undefined) updates.department = d.department
      if (d.location !== undefined) updates.location = d.location
      if (d.assignedTo !== undefined) updates.assigned_to = d.assignedTo
      if (d.status !== undefined) updates.status = d.status
      if (d.totalItems !== undefined) updates.total_items = d.totalItems
      if (d.matchedItems !== undefined) updates.matched_items = d.matchedItems
      if (d.mismatchedItems !== undefined) updates.mismatched_items = d.mismatchedItems
      if (d.missingItems !== undefined) updates.missing_items = d.missingItems
      if (d.surplusItems !== undefined) updates.surplus_items = d.surplusItems
      if (d.matchPercentage !== undefined) updates.match_percentage = d.matchPercentage
      if (d.notes !== undefined) updates.notes = d.notes
      const { error } = await supabase.from("it_inventory_campaigns").update(updates).eq("id", id)
      if (error) throw error
    },
    onSuccess: () => { qc.invalidateQueries({ queryKey: ["it-inventory-campaigns"] }); toast.success("تم تحديث الحملة بنجاح") },
    onError: () => toast.error("حدث خطأ أثناء التحديث"),
  })
}

export function useDeleteITInventoryCampaign() {
  const qc = useQueryClient()
  return useMutation({
    mutationFn: async (id: string) => {
      const { error } = await supabase.from("it_inventory_campaigns").delete().eq("id", id)
      if (error) throw error
    },
    onSuccess: () => { qc.invalidateQueries({ queryKey: ["it-inventory-campaigns"] }); toast.success("تم حذف الحملة بنجاح") },
    onError: () => toast.error("حدث خطأ أثناء الحذف"),
  })
}

export function useCreateITInventoryItem() {
  const qc = useQueryClient()
  return useMutation({
    mutationFn: async (d: Partial<ITInventoryItem>) => {
      const { error } = await supabase.from("it_inventory_items").insert({
        campaign_id: d.campaignId!,
        device_name: d.deviceName!,
        device_category: d.deviceCategory,
        serial_number: d.serialNumber,
        asset_number: d.assetNumber,
        barcode: d.barcode,
        expected_location: d.expectedLocation,
        actual_location: d.actualLocation,
        expected_status: d.expectedStatus,
        actual_status: d.actualStatus,
        expected_custodian: d.expectedCustodian,
        actual_custodian: d.actualCustodian,
        condition: d.condition,
        match_status: d.matchStatus || "غير محدد",
        discrepancy_type: d.discrepancyType,
        discrepancy_notes: d.discrepancyNotes,
        verified_by: d.verifiedBy,
        notes: d.notes,
      })
      if (error) throw error
    },
    onSuccess: () => { qc.invalidateQueries({ queryKey: ["it-inventory-items"] }); toast.success("تم إضافة العنصر بنجاح") },
    onError: () => toast.error("حدث خطأ أثناء الإضافة"),
  })
}

export function useUpdateITInventoryItem() {
  const qc = useQueryClient()
  return useMutation({
    mutationFn: async ({ id, ...d }: Partial<ITInventoryItem> & { id: string }) => {
      const updates: any = { updated_at: new Date().toISOString() }
      if (d.deviceName !== undefined) updates.device_name = d.deviceName
      if (d.deviceCategory !== undefined) updates.device_category = d.deviceCategory
      if (d.serialNumber !== undefined) updates.serial_number = d.serialNumber
      if (d.assetNumber !== undefined) updates.asset_number = d.assetNumber
      if (d.barcode !== undefined) updates.barcode = d.barcode
      if (d.expectedLocation !== undefined) updates.expected_location = d.expectedLocation
      if (d.actualLocation !== undefined) updates.actual_location = d.actualLocation
      if (d.expectedStatus !== undefined) updates.expected_status = d.expectedStatus
      if (d.actualStatus !== undefined) updates.actual_status = d.actualStatus
      if (d.expectedCustodian !== undefined) updates.expected_custodian = d.expectedCustodian
      if (d.actualCustodian !== undefined) updates.actual_custodian = d.actualCustodian
      if (d.condition !== undefined) updates.condition = d.condition
      if (d.matchStatus !== undefined) updates.match_status = d.matchStatus
      if (d.discrepancyType !== undefined) updates.discrepancy_type = d.discrepancyType
      if (d.discrepancyNotes !== undefined) updates.discrepancy_notes = d.discrepancyNotes
      if (d.verifiedBy !== undefined) updates.verified_by = d.verifiedBy
      if (d.verifiedAt !== undefined) updates.verified_at = d.verifiedAt
      if (d.notes !== undefined) updates.notes = d.notes
      const { error } = await supabase.from("it_inventory_items").update(updates).eq("id", id)
      if (error) throw error
    },
    onSuccess: () => { qc.invalidateQueries({ queryKey: ["it-inventory-items"] }); toast.success("تم تحديث العنصر") },
    onError: () => toast.error("حدث خطأ أثناء التحديث"),
  })
}

export function useDeleteITInventoryItem() {
  const qc = useQueryClient()
  return useMutation({
    mutationFn: async (id: string) => {
      const { error } = await supabase.from("it_inventory_items").delete().eq("id", id)
      if (error) throw error
    },
    onSuccess: () => { qc.invalidateQueries({ queryKey: ["it-inventory-items"] }); toast.success("تم حذف العنصر") },
    onError: () => toast.error("حدث خطأ"),
  })
}
