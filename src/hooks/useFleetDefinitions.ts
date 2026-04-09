import { useQuery, useMutation, useQueryClient } from "@tanstack/react-query"
import { supabase } from "@/integrations/supabase/client"
import { toast } from "@/components/ui/sonner"

export interface FleetDefinition {
  id: string
  category: string
  name: string
  name_en: string
  code: string
  is_active: boolean
  notes: string
  priority: string
  sort_order: number
  created_at: string
  updated_at?: string
}

const TABLE = "fleet_definitions" as any

export function useFleetDefinitions() {
  const qc = useQueryClient()
  const key = ["fleet_definitions"]

  const query = useQuery({
    queryKey: key,
    queryFn: async () => {
      const { data, error } = await supabase.from(TABLE).select("*").order("sort_order", { ascending: true })
      if (error) throw error
      return (data as unknown) as FleetDefinition[]
    },
  })

  const addMutation = useMutation({
    mutationFn: async (item: Omit<FleetDefinition, "id" | "created_at">) => {
      const { error } = await supabase.from(TABLE).insert(item)
      if (error) throw error
    },
    onSuccess: () => { qc.invalidateQueries({ queryKey: key }); toast.success("تم الإضافة بنجاح") },
    onError: () => toast.error("حدث خطأ أثناء الإضافة"),
  })

  const updateMutation = useMutation({
    mutationFn: async ({ id, ...data }: Partial<FleetDefinition> & { id: string }) => {
      const { error } = await supabase.from(TABLE).update(data).eq("id", id)
      if (error) throw error
    },
    onSuccess: () => { qc.invalidateQueries({ queryKey: key }); toast.success("تم التحديث بنجاح") },
    onError: () => toast.error("حدث خطأ أثناء التحديث"),
  })

  const deleteMutation = useMutation({
    mutationFn: async (id: string) => {
      const { error } = await supabase.from(TABLE).delete().eq("id", id)
      if (error) throw error
    },
    onSuccess: () => { qc.invalidateQueries({ queryKey: key }); toast.success("تم الحذف بنجاح") },
    onError: () => toast.error("حدث خطأ أثناء الحذف"),
  })

  const toggleMutation = useMutation({
    mutationFn: async ({ id, is_active }: { id: string; is_active: boolean }) => {
      const { error } = await supabase.from(TABLE).update({ is_active }).eq("id", id)
      if (error) throw error
    },
    onSuccess: () => qc.invalidateQueries({ queryKey: key }),
    onError: () => toast.error("حدث خطأ"),
  })

  return {
    definitions: query.data ?? [],
    isLoading: query.isLoading,
    addDefinition: addMutation.mutateAsync,
    updateDefinition: updateMutation.mutateAsync,
    deleteDefinition: deleteMutation.mutateAsync,
    toggleDefinition: toggleMutation.mutateAsync,
  }
}
