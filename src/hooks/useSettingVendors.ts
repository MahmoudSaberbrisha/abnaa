import { useQuery, useMutation, useQueryClient } from "@tanstack/react-query"
import { supabase } from "@/integrations/supabase/client"
import { toast } from "@/components/ui/sonner"

export interface SettingVendor {
  id: string
  name: string
  type: string
  phone: string
  email: string
  address: string
  city: string
  rating: number
  status: string
  qualification_status: string
  specialization: string
  tax_number: string
  cr_number: string
  contact_person: string
  contact_phone: string
  bank_name: string
  iban: string
  contract_start: string
  contract_end: string
  payment_terms: string
  notes: string
  total_orders: number
  total_amount: number
  created_at: string
}

export interface SettingVendorEvaluation {
  id: string
  vendor_id: string
  date: string
  quality_score: number
  delivery_score: number
  price_score: number
  communication_score: number
  overall_score: number
  evaluator: string
  notes: string
}

const V_TABLE = "setting_vendors" as any
const E_TABLE = "setting_vendor_evaluations" as any

export function useSettingVendors() {
  const qc = useQueryClient()
  const key = ["setting_vendors"]

  const query = useQuery({
    queryKey: key,
    queryFn: async () => {
      const { data, error } = await supabase.from(V_TABLE).select("*").order("created_at", { ascending: true })
      if (error) throw error
      return (data as unknown) as SettingVendor[]
    },
  })

  const evalQuery = useQuery({
    queryKey: ["setting_vendor_evaluations"],
    queryFn: async () => {
      const { data, error } = await supabase.from(E_TABLE).select("*").order("date", { ascending: false })
      if (error) throw error
      return (data as unknown) as SettingVendorEvaluation[]
    },
  })

  const addMutation = useMutation({
    mutationFn: async (vendor: Omit<SettingVendor, "id" | "created_at" | "rating" | "total_orders" | "total_amount">) => {
      const { error } = await supabase.from(V_TABLE).insert(vendor)
      if (error) throw error
    },
    onSuccess: () => { qc.invalidateQueries({ queryKey: key }); toast.success("تم إضافة المورد بنجاح") },
    onError: () => toast.error("حدث خطأ أثناء الإضافة"),
  })

  const updateMutation = useMutation({
    mutationFn: async ({ id, ...data }: Partial<SettingVendor> & { id: string }) => {
      const { error } = await supabase.from(V_TABLE).update(data).eq("id", id)
      if (error) throw error
    },
    onSuccess: () => { qc.invalidateQueries({ queryKey: key }); toast.success("تم تحديث المورد بنجاح") },
    onError: () => toast.error("حدث خطأ أثناء التحديث"),
  })

  const deleteMutation = useMutation({
    mutationFn: async (id: string) => {
      const { error } = await supabase.from(V_TABLE).delete().eq("id", id)
      if (error) throw error
    },
    onSuccess: () => { qc.invalidateQueries({ queryKey: key }); toast.success("تم حذف المورد بنجاح") },
    onError: () => toast.error("حدث خطأ أثناء الحذف"),
  })

  const addEvalMutation = useMutation({
    mutationFn: async (ev: Omit<SettingVendorEvaluation, "id">) => {
      const { error } = await supabase.from(E_TABLE).insert(ev)
      if (error) throw error
      // update vendor rating
      const { data: evals } = await supabase.from(E_TABLE).select("overall_score").eq("vendor_id", ev.vendor_id)
      if (evals && evals.length > 0) {
        const avg = evals.reduce((s: number, e: any) => s + Number(e.overall_score), 0) / evals.length
        await supabase.from(V_TABLE).update({ rating: Math.round(avg * 100) / 100 }).eq("id", ev.vendor_id)
      }
    },
    onSuccess: () => {
      qc.invalidateQueries({ queryKey: key })
      qc.invalidateQueries({ queryKey: ["setting_vendor_evaluations"] })
      toast.success("تم إضافة التقييم بنجاح")
    },
    onError: () => toast.error("حدث خطأ أثناء إضافة التقييم"),
  })

  return {
    vendors: query.data ?? [],
    evaluations: evalQuery.data ?? [],
    isLoading: query.isLoading,
    addVendor: addMutation.mutateAsync,
    updateVendor: updateMutation.mutateAsync,
    deleteVendor: deleteMutation.mutateAsync,
    addEvaluation: addEvalMutation.mutateAsync,
  }
}
