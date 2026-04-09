import { useQuery, useMutation, useQueryClient } from "@tanstack/react-query"
import { supabase } from "@/integrations/supabase/client"
import { toast } from "@/components/ui/sonner"

export interface SettingBranch {
  id: string
  name: string
  code: string
  city: string
  address: string
  manager: string
  phone: string
  email: string
  fax: string
  postal_code: string
  latitude: string
  longitude: string
  type: string
  status: string
  employee_count: number
  asset_count: number
  opening_date: string
  working_hours: string
  notes: string
  created_at: string
}

const TABLE = "setting_branches" as any

export function useSettingBranches() {
  const qc = useQueryClient()
  const key = ["setting_branches"]

  const query = useQuery({
    queryKey: key,
    queryFn: async () => {
      const { data, error } = await supabase.from(TABLE).select("*").order("created_at", { ascending: true })
      if (error) throw error
      return (data as unknown) as SettingBranch[]
    },
  })

  const addMutation = useMutation({
    mutationFn: async (branch: Omit<SettingBranch, "id" | "created_at">) => {
      const { error } = await supabase.from(TABLE).insert(branch)
      if (error) throw error
    },
    onSuccess: () => { qc.invalidateQueries({ queryKey: key }); toast.success("تم إضافة الفرع بنجاح") },
    onError: () => toast.error("حدث خطأ أثناء الإضافة"),
  })

  const updateMutation = useMutation({
    mutationFn: async ({ id, ...data }: Partial<SettingBranch> & { id: string }) => {
      const { error } = await supabase.from(TABLE).update(data).eq("id", id)
      if (error) throw error
    },
    onSuccess: () => { qc.invalidateQueries({ queryKey: key }); toast.success("تم تحديث الفرع بنجاح") },
    onError: () => toast.error("حدث خطأ أثناء التحديث"),
  })

  const deleteMutation = useMutation({
    mutationFn: async (id: string) => {
      const { error } = await supabase.from(TABLE).delete().eq("id", id)
      if (error) throw error
    },
    onSuccess: () => { qc.invalidateQueries({ queryKey: key }); toast.success("تم حذف الفرع بنجاح") },
    onError: () => toast.error("حدث خطأ أثناء الحذف"),
  })

  return {
    branches: query.data ?? [],
    isLoading: query.isLoading,
    addBranch: addMutation.mutateAsync,
    updateBranch: updateMutation.mutateAsync,
    deleteBranch: deleteMutation.mutateAsync,
  }
}
