import { useQuery, useMutation, useQueryClient } from "@tanstack/react-query"
import { supabase } from "@/integrations/supabase/client"
import { toast } from "@/components/ui/sonner"
import type { Database } from "@/integrations/supabase/types"

type Asset = Database["public"]["Tables"]["assets"]["Row"]
type AssetInsert = Database["public"]["Tables"]["assets"]["Insert"]
type AssetUpdate = Database["public"]["Tables"]["assets"]["Update"]

type AssetAcquisition = Database["public"]["Tables"]["asset_acquisitions"]["Row"]
type AcquisitionInsert = Database["public"]["Tables"]["asset_acquisitions"]["Insert"]

type AssetMaintenance = Database["public"]["Tables"]["asset_maintenance"]["Row"]
type MaintenanceInsert = Database["public"]["Tables"]["asset_maintenance"]["Insert"]

type AssetDisposal = Database["public"]["Tables"]["asset_disposals"]["Row"]
type DisposalInsert = Database["public"]["Tables"]["asset_disposals"]["Insert"]

type AssetWarranty = Database["public"]["Tables"]["asset_warranties"]["Row"]
type WarrantyInsert = Database["public"]["Tables"]["asset_warranties"]["Insert"]

type AssetMovement = Database["public"]["Tables"]["asset_movements"]["Row"]
type MovementInsert = Database["public"]["Tables"]["asset_movements"]["Insert"]

// ========== ASSETS CRUD ==========
export function useAssets() {
  return useQuery({
    queryKey: ["assets"],
    queryFn: async () => {
      const { data, error } = await supabase
        .from("assets")
        .select("*")
        .order("created_at", { ascending: false })
      if (error) throw error
      return data as Asset[]
    }
  })
}

export function useAsset(id: string) {
  return useQuery({
    queryKey: ["assets", id],
    queryFn: async () => {
      const { data, error } = await supabase
        .from("assets")
        .select("*")
        .eq("id", id)
        .single()
      if (error) throw error
      return data as Asset
    },
    enabled: !!id
  })
}

export function useCreateAsset() {
  const queryClient = useQueryClient()
  return useMutation({
    mutationFn: async (asset: AssetInsert) => {
      const { data, error } = await supabase
        .from("assets")
        .insert([asset])
        .select()
        .single()
      if (error) throw error
      return data as Asset
    },
    onSuccess: () => {
      queryClient.invalidateQueries({ queryKey: ["assets"] })
      toast.success("تم إضافة الأصل بنجاح")
    },
    onError: (error: Error) => {
      toast.error("فشل إضافة الأصل", { description: error.message })
    }
  })
}

export function useUpdateAsset() {
  const queryClient = useQueryClient()
  return useMutation({
    mutationFn: async ({ id, ...updates }: AssetUpdate & { id: string }) => {
      const { data, error } = await supabase
        .from("assets")
        .update(updates)
        .eq("id", id)
        .select()
        .single()
      if (error) throw error
      return data as Asset
    },
    onSuccess: (data) => {
      queryClient.invalidateQueries({ queryKey: ["assets"] })
      queryClient.invalidateQueries({ queryKey: ["assets", data.id] })
      toast.success("تم تحديث الأصل بنجاح")
    },
    onError: (error: Error) => {
      toast.error("فشل تحديث الأصل", { description: error.message })
    }
  })
}

export function useDeleteAsset() {
  const queryClient = useQueryClient()
  return useMutation({
    mutationFn: async (id: string) => {
      const { error } = await supabase.from("assets").delete().eq("id", id)
      if (error) throw error
    },
    onSuccess: () => {
      queryClient.invalidateQueries({ queryKey: ["assets"] })
      toast.success("تم حذف الأصل بنجاح")
    },
    onError: (error: Error) => {
      toast.error("فشل حذف الأصل", { description: error.message })
    }
  })
}

// ========== ACQUISITIONS ==========
export function useAcquisitions() {
  return useQuery({
    queryKey: ["asset_acquisitions"],
    queryFn: async () => {
      const { data, error } = await supabase
        .from("asset_acquisitions")
        .select("*")
        .order("created_at", { ascending: false })
      if (error) throw error
      return data as AssetAcquisition[]
    }
  })
}

export function useCreateAcquisition() {
  const queryClient = useQueryClient()
  return useMutation({
    mutationFn: async (acquisition: AcquisitionInsert) => {
      const { data, error } = await supabase
        .from("asset_acquisitions")
        .insert([acquisition])
        .select()
        .single()
      if (error) throw error
      return data as AssetAcquisition
    },
    onSuccess: () => {
      queryClient.invalidateQueries({ queryKey: ["asset_acquisitions"] })
      toast.success("تم إنشاء طلب الاقتناء بنجاح")
    },
    onError: (error: Error) => {
      toast.error("فشل إنشاء الطلب", { description: error.message })
    }
  })
}

// ========== MAINTENANCE ==========
export function useMaintenanceRecords(assetId?: string) {
  return useQuery({
    queryKey: ["asset_maintenance", assetId],
    queryFn: async () => {
      let query = supabase
        .from("asset_maintenance")
        .select("*")
        .order("scheduled_date", { ascending: false })
      
      if (assetId) {
        query = query.eq("asset_id", assetId)
      }
      
      const { data, error } = await query
      if (error) throw error
      return data as AssetMaintenance[]
    }
  })
}

export function useCreateMaintenance() {
  const queryClient = useQueryClient()
  return useMutation({
    mutationFn: async (maintenance: MaintenanceInsert) => {
      const { data, error } = await supabase
        .from("asset_maintenance")
        .insert([maintenance])
        .select()
        .single()
      if (error) throw error
      return data as AssetMaintenance
    },
    onSuccess: () => {
      queryClient.invalidateQueries({ queryKey: ["asset_maintenance"] })
      toast.success("تم جدولة الصيانة بنجاح")
    },
    onError: (error: Error) => {
      toast.error("فشل جدولة الصيانة", { description: error.message })
    }
  })
}

// ========== DISPOSALS ==========
export function useDisposals() {
  return useQuery({
    queryKey: ["asset_disposals"],
    queryFn: async () => {
      const { data, error } = await supabase
        .from("asset_disposals")
        .select("*")
        .order("disposal_date", { ascending: false })
      if (error) throw error
      return data as AssetDisposal[]
    }
  })
}

export function useCreateDisposal() {
  const queryClient = useQueryClient()
  return useMutation({
    mutationFn: async (disposal: DisposalInsert) => {
      const { data, error } = await supabase
        .from("asset_disposals")
        .insert([disposal])
        .select()
        .single()
      if (error) throw error
      return data as AssetDisposal
    },
    onSuccess: () => {
      queryClient.invalidateQueries({ queryKey: ["asset_disposals"] })
      toast.success("تم تسجيل الاستبعاد بنجاح")
    },
    onError: (error: Error) => {
      toast.error("فشل تسجيل الاستبعاد", { description: error.message })
    }
  })
}

// ========== WARRANTIES ==========
export function useWarranties(assetId?: string) {
  return useQuery({
    queryKey: ["asset_warranties", assetId],
    queryFn: async () => {
      let query = supabase
        .from("asset_warranties")
        .select("*")
        .order("end_date", { ascending: true })
      
      if (assetId) {
        query = query.eq("asset_id", assetId)
      }
      
      const { data, error } = await query
      if (error) throw error
      return data as AssetWarranty[]
    }
  })
}

export function useCreateWarranty() {
  const queryClient = useQueryClient()
  return useMutation({
    mutationFn: async (warranty: WarrantyInsert) => {
      const { data, error } = await supabase
        .from("asset_warranties")
        .insert([warranty])
        .select()
        .single()
      if (error) throw error
      return data as AssetWarranty
    },
    onSuccess: () => {
      queryClient.invalidateQueries({ queryKey: ["asset_warranties"] })
      toast.success("تم إضافة الضمان بنجاح")
    },
    onError: (error: Error) => {
      toast.error("فشل إضافة الضمان", { description: error.message })
    }
  })
}

// ========== MOVEMENTS ==========
export function useMovements(assetId?: string) {
  return useQuery({
    queryKey: ["asset_movements", assetId],
    queryFn: async () => {
      let query = supabase
        .from("asset_movements")
        .select("*")
        .order("movement_date", { ascending: false })
      
      if (assetId) {
        query = query.eq("asset_id", assetId)
      }
      
      const { data, error } = await query
      if (error) throw error
      return data as AssetMovement[]
    }
  })
}

export function useCreateMovement() {
  const queryClient = useQueryClient()
  return useMutation({
    mutationFn: async (movement: MovementInsert) => {
      const { data, error } = await supabase
        .from("asset_movements")
        .insert([movement])
        .select()
        .single()
      if (error) throw error
      return data as AssetMovement
    },
    onSuccess: () => {
      queryClient.invalidateQueries({ queryKey: ["asset_movements"] })
      toast.success("تم تسجيل حركة الأصل بنجاح")
    },
    onError: (error: Error) => {
      toast.error("فشل تسجيل الحركة", { description: error.message })
    }
  })
}

// ========== DEPRECIATION ==========
export function useDepreciationEntries(assetId?: string) {
  return useQuery({
    queryKey: ["depreciation_entries", assetId],
    queryFn: async () => {
      let query = supabase
        .from("depreciation_entries")
        .select("*")
        .order("period_start", { ascending: false })
      
      if (assetId) {
        query = query.eq("asset_id", assetId)
      }
      
      const { data, error } = await query
      if (error) throw error
      return data
    }
  })
}
