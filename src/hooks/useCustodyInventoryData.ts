import { useQuery, useMutation, useQueryClient } from "@tanstack/react-query"
import { supabase } from "@/integrations/supabase/client"
import { toast } from "@/components/ui/sonner"

// ========== CAMPAIGNS ==========
export function useCustodyInventoryCampaigns() {
  return useQuery({
    queryKey: ["custody_inventory_campaigns"],
    queryFn: async () => {
      const { data, error } = await supabase
        .from("custody_inventory_campaigns")
        .select("*")
        .order("created_at", { ascending: false })
      if (error) throw error
      return data
    }
  })
}

export function useCreateCustodyInventoryCampaign() {
  const qc = useQueryClient()
  return useMutation({
    mutationFn: async (campaign: { name: string; campaign_date: string; notes?: string }) => {
      const { data, error } = await supabase
        .from("custody_inventory_campaigns")
        .insert([campaign])
        .select()
        .single()
      if (error) throw error
      return data
    },
    onSuccess: () => {
      qc.invalidateQueries({ queryKey: ["custody_inventory_campaigns"] })
      toast.success("تم إنشاء حملة جرد جديدة")
    },
    onError: (e: Error) => toast.error("فشل إنشاء الحملة", { description: e.message })
  })
}

export function useUpdateCustodyInventoryCampaign() {
  const qc = useQueryClient()
  return useMutation({
    mutationFn: async ({ id, ...updates }: { id: string; status?: string; notes?: string; name?: string }) => {
      const { data, error } = await supabase
        .from("custody_inventory_campaigns")
        .update({ ...updates, updated_at: new Date().toISOString() })
        .eq("id", id)
        .select()
        .single()
      if (error) throw error
      return data
    },
    onSuccess: () => {
      qc.invalidateQueries({ queryKey: ["custody_inventory_campaigns"] })
      toast.success("تم تحديث الحملة")
    },
    onError: (e: Error) => toast.error("فشل التحديث", { description: e.message })
  })
}

export function useDeleteCustodyInventoryCampaign() {
  const qc = useQueryClient()
  return useMutation({
    mutationFn: async (id: string) => {
      const { error } = await supabase
        .from("custody_inventory_campaigns")
        .delete()
        .eq("id", id)
      if (error) throw error
    },
    onSuccess: () => {
      qc.invalidateQueries({ queryKey: ["custody_inventory_campaigns"] })
      toast.success("تم حذف الحملة")
    },
    onError: (e: Error) => toast.error("فشل الحذف", { description: e.message })
  })
}

// ========== INVENTORY ITEMS ==========
export function useCustodyInventoryItems(campaignId?: string) {
  return useQuery({
    queryKey: ["custody_inventory_items", campaignId],
    queryFn: async () => {
      let query = supabase
        .from("custody_inventory_items")
        .select("*")
        .order("created_at", { ascending: false })
      if (campaignId) query = query.eq("campaign_id", campaignId)
      const { data, error } = await query
      if (error) throw error
      return data
    },
    enabled: !!campaignId
  })
}

export function useCreateCustodyInventoryItem() {
  const qc = useQueryClient()
  return useMutation({
    mutationFn: async (item: {
      campaign_id: string; employee_id: string; employee_name: string;
      department?: string; job_title?: string; item_name: string;
      item_code?: string; serial_number?: string; category?: string;
      condition?: string; location?: string; quantity?: number;
      estimated_value?: number; handover_date?: string; notes?: string;
      status?: string; verified_by?: string
    }) => {
      const { data, error } = await supabase
        .from("custody_inventory_items")
        .insert([item])
        .select()
        .single()
      if (error) throw error
      return data
    },
    onSuccess: () => {
      qc.invalidateQueries({ queryKey: ["custody_inventory_items"] })
      toast.success("تم تسجيل العهدة بنجاح")
    },
    onError: (e: Error) => toast.error("فشل التسجيل", { description: e.message })
  })
}

export function useUpdateCustodyInventoryItem() {
  const qc = useQueryClient()
  return useMutation({
    mutationFn: async ({ id, ...updates }: { id: string; [key: string]: any }) => {
      const { data, error } = await supabase
        .from("custody_inventory_items")
        .update({ ...updates, updated_at: new Date().toISOString() })
        .eq("id", id)
        .select()
        .single()
      if (error) throw error
      return data
    },
    onSuccess: () => {
      qc.invalidateQueries({ queryKey: ["custody_inventory_items"] })
      toast.success("تم تحديث البيانات")
    },
    onError: (e: Error) => toast.error("فشل التحديث", { description: e.message })
  })
}

export function useDeleteCustodyInventoryItem() {
  const qc = useQueryClient()
  return useMutation({
    mutationFn: async (id: string) => {
      const { error } = await supabase
        .from("custody_inventory_items")
        .delete()
        .eq("id", id)
      if (error) throw error
    },
    onSuccess: () => {
      qc.invalidateQueries({ queryKey: ["custody_inventory_items"] })
      toast.success("تم الحذف")
    },
    onError: (e: Error) => toast.error("فشل الحذف", { description: e.message })
  })
}
