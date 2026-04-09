import { useQuery, useMutation, useQueryClient } from "@tanstack/react-query"
import { supabase } from "@/integrations/supabase/client"
import { toast } from "@/components/ui/sonner"

export interface ITEquipmentRequest {
  id: string
  requestNumber: string
  title: string
  description: string | null
  category: string
  quantity: number
  priority: string
  status: string
  requester: string | null
  department: string | null
  justification: string | null
  estimatedCost: number | null
  approvedCost: number | null
  vendor: string | null
  deliveryDate: string | null
  approvedBy: string | null
  approvedAt: string | null
  assignedTo: string | null
  notes: string | null
  attachments: any[]
  specs: Record<string, unknown>
  provisionMethod: string | null
  rejectionReason: string | null
  technicalReview: string | null
  technicalReviewer: string | null
  technicalReviewDate: string | null
  approvalNotes: string | null
  linkedPrId: string | null
  createdAt: string
  updatedAt: string
}

function mapRow(r: Record<string, unknown>): ITEquipmentRequest {
  return {
    id: r.id as string,
    requestNumber: r.request_number as string,
    title: r.title as string,
    description: r.description as string | null,
    category: r.category as string,
    quantity: (r.quantity as number) || 1,
    priority: r.priority as string,
    status: r.status as string,
    requester: r.requester as string | null,
    department: r.department as string | null,
    justification: r.justification as string | null,
    estimatedCost: r.estimated_cost as number | null,
    approvedCost: r.approved_cost as number | null,
    vendor: r.vendor as string | null,
    deliveryDate: r.delivery_date as string | null,
    approvedBy: r.approved_by as string | null,
    approvedAt: r.approved_at as string | null,
    assignedTo: r.assigned_to as string | null,
    notes: r.notes as string | null,
    attachments: (r.attachments as any[]) || [],
    specs: (r.specs as Record<string, unknown>) || {},
    provisionMethod: r.provision_method as string | null,
    rejectionReason: r.rejection_reason as string | null,
    technicalReview: r.technical_review as string | null,
    technicalReviewer: r.technical_reviewer as string | null,
    technicalReviewDate: r.technical_review_date as string | null,
    approvalNotes: r.approval_notes as string | null,
    linkedPrId: r.linked_pr_id as string | null,
    createdAt: r.created_at as string,
    updatedAt: r.updated_at as string,
  }
}

export function useITEquipmentRequests() {
  return useQuery({
    queryKey: ["it-equipment-requests"],
    queryFn: async () => {
      const { data, error } = await supabase
        .from("it_equipment_requests")
        .select("*")
        .order("created_at", { ascending: false })
      if (error) throw error
      return (data as Record<string, unknown>[]).map(mapRow)
    },
  })
}

export function useCreateITEquipmentRequest() {
  const qc = useQueryClient()
  return useMutation({
    mutationFn: async (payload: Record<string, unknown>) => {
      const { data, error } = await supabase
        .from("it_equipment_requests")
        .insert([payload] as any)
        .select()
        .single()
      if (error) throw error
      return data
    },
    onSuccess: () => {
      qc.invalidateQueries({ queryKey: ["it-equipment-requests"] })
      toast.success("تم إنشاء الطلب بنجاح")
    },
    onError: () => toast.error("فشل في إنشاء الطلب"),
  })
}

export function useUpdateITEquipmentRequest() {
  const qc = useQueryClient()
  return useMutation({
    mutationFn: async ({ id, ...payload }: Record<string, unknown> & { id: string }) => {
      const { error } = await supabase
        .from("it_equipment_requests")
        .update(payload)
        .eq("id", id)
      if (error) throw error
    },
    onSuccess: () => {
      qc.invalidateQueries({ queryKey: ["it-equipment-requests"] })
      toast.success("تم تحديث الطلب بنجاح")
    },
    onError: () => toast.error("فشل في تحديث الطلب"),
  })
}

export function useDeleteITEquipmentRequest() {
  const qc = useQueryClient()
  return useMutation({
    mutationFn: async (id: string) => {
      const { error } = await supabase
        .from("it_equipment_requests")
        .delete()
        .eq("id", id)
      if (error) throw error
    },
    onSuccess: () => {
      qc.invalidateQueries({ queryKey: ["it-equipment-requests"] })
      toast.success("تم حذف الطلب")
    },
    onError: () => toast.error("فشل في حذف الطلب"),
  })
}
