import { useQuery, useMutation, useQueryClient } from "@tanstack/react-query"
import { supabase } from "@/integrations/supabase/client"
import { toast } from "@/components/ui/sonner"

export interface ITEquipmentItem {
  id: string
  equipmentNumber: string
  name: string
  nameEn: string | null
  category: string
  brand: string | null
  model: string | null
  serialNumber: string | null
  barcode: string | null
  status: string
  condition: string | null
  location: string | null
  building: string | null
  floor: string | null
  room: string | null
  department: string | null
  assignee: string | null
  assigneeId: string | null
  purchaseDate: string | null
  purchaseCost: number | null
  supplier: string | null
  warrantyStart: string | null
  warrantyEnd: string | null
  ipAddress: string | null
  macAddress: string | null
  os: string | null
  specs: any | null
  notes: string | null
  imageUrl: string | null
  isActive: boolean
  createdAt: string
  updatedAt: string
}

function mapRow(r: Record<string, unknown>): ITEquipmentItem {
  return {
    id: r.id as string,
    equipmentNumber: r.equipment_number as string,
    name: r.name as string,
    nameEn: r.name_en as string | null,
    category: r.category as string,
    brand: r.brand as string | null,
    model: r.model as string | null,
    serialNumber: r.serial_number as string | null,
    barcode: r.barcode as string | null,
    status: r.status as string,
    condition: r.condition as string | null,
    location: r.location as string | null,
    building: r.building as string | null,
    floor: r.floor as string | null,
    room: r.room as string | null,
    department: r.department as string | null,
    assignee: r.assignee as string | null,
    assigneeId: r.assignee_id as string | null,
    purchaseDate: r.purchase_date as string | null,
    purchaseCost: r.purchase_cost as number | null,
    supplier: r.supplier as string | null,
    warrantyStart: r.warranty_start as string | null,
    warrantyEnd: r.warranty_end as string | null,
    ipAddress: r.ip_address as string | null,
    macAddress: r.mac_address as string | null,
    os: r.os as string | null,
    specs: r.specs,
    notes: r.notes as string | null,
    imageUrl: r.image_url as string | null,
    isActive: r.is_active as boolean,
    createdAt: r.created_at as string,
    updatedAt: r.updated_at as string,
  }
}

export function useITEquipment() {
  return useQuery({
    queryKey: ["it-equipment"],
    queryFn: async () => {
      const { data, error } = await supabase
        .from("it_equipment")
        .select("*")
        .order("created_at", { ascending: false })
      if (error) throw error
      return (data || []).map(r => mapRow(r as unknown as Record<string, unknown>))
    },
  })
}

export function useCreateITEquipment() {
  const qc = useQueryClient()
  return useMutation({
    mutationFn: async (item: Record<string, unknown>) => {
      const { data, error } = await supabase.from("it_equipment").insert(item as any).select().single()
      if (error) throw error
      return data
    },
    onSuccess: () => {
      qc.invalidateQueries({ queryKey: ["it-equipment"] })
      toast.success("تم إضافة الجهاز بنجاح")
    },
    onError: (e) => toast.error(`خطأ: ${e.message}`),
  })
}

export function useUpdateITEquipment() {
  const qc = useQueryClient()
  return useMutation({
    mutationFn: async ({ id, ...updates }: { id: string;[key: string]: unknown }) => {
      const { error } = await supabase.from("it_equipment").update(updates as any).eq("id", id)
      if (error) throw error
    },
    onSuccess: () => {
      qc.invalidateQueries({ queryKey: ["it-equipment"] })
      toast.success("تم تحديث الجهاز")
    },
    onError: (e) => toast.error(`خطأ: ${e.message}`),
  })
}

export function useDeleteITEquipment() {
  const qc = useQueryClient()
  return useMutation({
    mutationFn: async (id: string) => {
      const { error } = await supabase.from("it_equipment").delete().eq("id", id)
      if (error) throw error
    },
    onSuccess: () => {
      qc.invalidateQueries({ queryKey: ["it-equipment"] })
      toast.success("تم حذف الجهاز")
    },
    onError: (e) => toast.error(`خطأ: ${e.message}`),
  })
}
