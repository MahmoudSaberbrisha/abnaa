import { useQuery, useMutation, useQueryClient } from "@tanstack/react-query"
import { supabase } from "@/integrations/supabase/client"
import { toast } from "@/components/ui/sonner"

export interface SettingLocation {
  id: string
  code: string
  name: string
  branch: string
  floor: string
  room: string
  type: string
  capacity: number
  asset_count: number
  status: string
  responsible_person: string
  created_at: string
}

const TABLE = "setting_locations" as any

export function useSettingLocations() {
  const qc = useQueryClient()
  const key = ["setting_locations"]

  const query = useQuery({
    queryKey: key,
    queryFn: async () => {
      const { data, error } = await supabase.from(TABLE).select("*").order("created_at", { ascending: true })
      if (error) throw error
      return (data as unknown) as SettingLocation[]
    },
  })

  const addMutation = useMutation({
    mutationFn: async (loc: Omit<SettingLocation, "id" | "created_at" | "asset_count">) => {
      const { error } = await supabase.from(TABLE).insert(loc)
      if (error) throw error
    },
    onSuccess: () => { qc.invalidateQueries({ queryKey: key }); toast.success("تم إضافة الموقع بنجاح") },
    onError: () => toast.error("حدث خطأ أثناء الإضافة"),
  })

  const updateMutation = useMutation({
    mutationFn: async ({ id, ...data }: Partial<SettingLocation> & { id: string }) => {
      const { error } = await supabase.from(TABLE).update(data).eq("id", id)
      if (error) throw error
    },
    onSuccess: () => { qc.invalidateQueries({ queryKey: key }); toast.success("تم تحديث الموقع بنجاح") },
    onError: () => toast.error("حدث خطأ أثناء التحديث"),
  })

  const deleteMutation = useMutation({
    mutationFn: async (id: string) => {
      const { error } = await supabase.from(TABLE).delete().eq("id", id)
      if (error) throw error
    },
    onSuccess: () => { qc.invalidateQueries({ queryKey: key }); toast.success("تم حذف الموقع بنجاح") },
    onError: () => toast.error("حدث خطأ أثناء الحذف"),
  })

  return {
    locations: query.data ?? [],
    isLoading: query.isLoading,
    addLocation: addMutation.mutateAsync,
    updateLocation: updateMutation.mutateAsync,
    deleteLocation: deleteMutation.mutateAsync,
  }
}
