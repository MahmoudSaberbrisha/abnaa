import { useQuery, useMutation, useQueryClient } from "@tanstack/react-query"
import { supabase } from "@/integrations/supabase/client"
import { toast } from "@/components/ui/sonner"

// ─── Inventory ───
export function usePrizesInventory() {
  return useQuery({
    queryKey: ["academy-prizes-inventory"],
    queryFn: async () => {
      const { data, error } = await supabase
        .from("academy_prizes_inventory")
        .select("*")
        .order("created_at", { ascending: false })
      if (error) throw error
      return data
    },
  })
}

export function useAddPrizeItem() {
  const qc = useQueryClient()
  return useMutation({
    mutationFn: async (item: any) => {
      const { data, error } = await supabase.from("academy_prizes_inventory").insert(item).select().single()
      if (error) throw error
      return data
    },
    onSuccess: () => { qc.invalidateQueries({ queryKey: ["academy-prizes-inventory"] }); toast.success("تمت إضافة الصنف") },
    onError: (e: any) => toast.error(e.message),
  })
}

export function useUpdatePrizeItem() {
  const qc = useQueryClient()
  return useMutation({
    mutationFn: async ({ id, ...updates }: any) => {
      const { error } = await supabase.from("academy_prizes_inventory").update({ ...updates, updated_at: new Date().toISOString() }).eq("id", id)
      if (error) throw error
    },
    onSuccess: () => { qc.invalidateQueries({ queryKey: ["academy-prizes-inventory"] }); toast.success("تم التحديث") },
    onError: (e: any) => toast.error(e.message),
  })
}

export function useDeletePrizeItem() {
  const qc = useQueryClient()
  return useMutation({
    mutationFn: async (id: string) => {
      const { error } = await supabase.from("academy_prizes_inventory").delete().eq("id", id)
      if (error) throw error
    },
    onSuccess: () => { qc.invalidateQueries({ queryKey: ["academy-prizes-inventory"] }); toast.success("تم الحذف") },
    onError: (e: any) => toast.error(e.message),
  })
}

// ─── Receipts ───
export function usePrizesReceipts() {
  return useQuery({
    queryKey: ["academy-prizes-receipts"],
    queryFn: async () => {
      const { data, error } = await supabase.from("academy_prizes_receipts").select("*").order("created_at", { ascending: false })
      if (error) throw error
      return data
    },
  })
}

export function useAddPrizeReceipt() {
  const qc = useQueryClient()
  return useMutation({
    mutationFn: async (item: any) => {
      const { data, error } = await supabase.from("academy_prizes_receipts").insert(item).select().single()
      if (error) throw error
      return data
    },
    onSuccess: () => { qc.invalidateQueries({ queryKey: ["academy-prizes-receipts"] }); toast.success("تم تسجيل الاستلام") },
    onError: (e: any) => toast.error(e.message),
  })
}

export function useUpdatePrizeReceipt() {
  const qc = useQueryClient()
  return useMutation({
    mutationFn: async ({ id, ...updates }: any) => {
      const { error } = await supabase.from("academy_prizes_receipts").update({ ...updates, updated_at: new Date().toISOString() }).eq("id", id)
      if (error) throw error
    },
    onSuccess: () => { qc.invalidateQueries({ queryKey: ["academy-prizes-receipts"] }); toast.success("تم التحديث") },
    onError: (e: any) => toast.error(e.message),
  })
}

export function useDeletePrizeReceipt() {
  const qc = useQueryClient()
  return useMutation({
    mutationFn: async (id: string) => {
      const { error } = await supabase.from("academy_prizes_receipts").delete().eq("id", id)
      if (error) throw error
    },
    onSuccess: () => { qc.invalidateQueries({ queryKey: ["academy-prizes-receipts"] }); toast.success("تم الحذف") },
    onError: (e: any) => toast.error(e.message),
  })
}

// ─── Dispensing ───
export function usePrizesDispensing() {
  return useQuery({
    queryKey: ["academy-prizes-dispensing"],
    queryFn: async () => {
      const { data, error } = await supabase.from("academy_prizes_dispensing").select("*").order("created_at", { ascending: false })
      if (error) throw error
      return data
    },
  })
}

export function useAddPrizeDispensing() {
  const qc = useQueryClient()
  return useMutation({
    mutationFn: async (item: any) => {
      const { data, error } = await supabase.from("academy_prizes_dispensing").insert(item).select().single()
      if (error) throw error
      return data
    },
    onSuccess: () => { qc.invalidateQueries({ queryKey: ["academy-prizes-dispensing"] }); toast.success("تم تسجيل الصرف") },
    onError: (e: any) => toast.error(e.message),
  })
}

export function useUpdatePrizeDispensing() {
  const qc = useQueryClient()
  return useMutation({
    mutationFn: async ({ id, ...updates }: any) => {
      const { error } = await supabase.from("academy_prizes_dispensing").update({ ...updates, updated_at: new Date().toISOString() }).eq("id", id)
      if (error) throw error
    },
    onSuccess: () => { qc.invalidateQueries({ queryKey: ["academy-prizes-dispensing"] }); toast.success("تم التحديث") },
    onError: (e: any) => toast.error(e.message),
  })
}

export function useDeletePrizeDispensing() {
  const qc = useQueryClient()
  return useMutation({
    mutationFn: async (id: string) => {
      const { error } = await supabase.from("academy_prizes_dispensing").delete().eq("id", id)
      if (error) throw error
    },
    onSuccess: () => { qc.invalidateQueries({ queryKey: ["academy-prizes-dispensing"] }); toast.success("تم الحذف") },
    onError: (e: any) => toast.error(e.message),
  })
}

// ─── Audit ───
export function usePrizesAudit() {
  return useQuery({
    queryKey: ["academy-prizes-audit"],
    queryFn: async () => {
      const { data, error } = await supabase.from("academy_prizes_audit").select("*").order("created_at", { ascending: false })
      if (error) throw error
      return data
    },
  })
}

export function useAddPrizeAudit() {
  const qc = useQueryClient()
  return useMutation({
    mutationFn: async (item: any) => {
      const { data, error } = await supabase.from("academy_prizes_audit").insert(item).select().single()
      if (error) throw error
      return data
    },
    onSuccess: () => { qc.invalidateQueries({ queryKey: ["academy-prizes-audit"] }); toast.success("تم إنشاء سجل الجرد") },
    onError: (e: any) => toast.error(e.message),
  })
}

export function useUpdatePrizeAudit() {
  const qc = useQueryClient()
  return useMutation({
    mutationFn: async ({ id, ...updates }: any) => {
      const { error } = await supabase.from("academy_prizes_audit").update({ ...updates, updated_at: new Date().toISOString() }).eq("id", id)
      if (error) throw error
    },
    onSuccess: () => { qc.invalidateQueries({ queryKey: ["academy-prizes-audit"] }); toast.success("تم التحديث") },
    onError: (e: any) => toast.error(e.message),
  })
}

export function useDeletePrizeAudit() {
  const qc = useQueryClient()
  return useMutation({
    mutationFn: async (id: string) => {
      const { error } = await supabase.from("academy_prizes_audit").delete().eq("id", id)
      if (error) throw error
    },
    onSuccess: () => { qc.invalidateQueries({ queryKey: ["academy-prizes-audit"] }); toast.success("تم الحذف") },
    onError: (e: any) => toast.error(e.message),
  })
}
