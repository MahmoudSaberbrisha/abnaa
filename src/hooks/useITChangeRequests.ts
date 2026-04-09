import { useQuery, useMutation, useQueryClient } from "@tanstack/react-query"
import { supabase } from "@/integrations/supabase/client"
import { toast } from "@/components/ui/sonner"

export interface ITChangeRequest {
  id: string
  changeNumber: string
  title: string
  description: string | null
  changeType: string
  category: string
  priority: string
  riskLevel: string
  status: string
  requester: string | null
  department: string | null
  assignedTo: string | null
  approver: string | null
  approvalDate: string | null
  plannedStart: string | null
  plannedEnd: string | null
  actualStart: string | null
  actualEnd: string | null
  impactAnalysis: string | null
  rollbackPlan: string | null
  affectedSystems: string[]
  testingNotes: string | null
  implementationNotes: string | null
  postReview: string | null
  notes: string | null
  createdAt: string
  updatedAt: string
}

function mapRow(r: Record<string, unknown>): ITChangeRequest {
  return {
    id: r.id as string,
    changeNumber: r.change_number as string,
    title: r.title as string,
    description: r.description as string | null,
    changeType: r.change_type as string,
    category: r.category as string,
    priority: r.priority as string,
    riskLevel: r.risk_level as string,
    status: r.status as string,
    requester: r.requester as string | null,
    department: r.department as string | null,
    assignedTo: r.assigned_to as string | null,
    approver: r.approver as string | null,
    approvalDate: r.approval_date as string | null,
    plannedStart: r.planned_start as string | null,
    plannedEnd: r.planned_end as string | null,
    actualStart: r.actual_start as string | null,
    actualEnd: r.actual_end as string | null,
    impactAnalysis: r.impact_analysis as string | null,
    rollbackPlan: r.rollback_plan as string | null,
    affectedSystems: (r.affected_systems as string[]) || [],
    testingNotes: r.testing_notes as string | null,
    implementationNotes: r.implementation_notes as string | null,
    postReview: r.post_review as string | null,
    notes: r.notes as string | null,
    createdAt: r.created_at as string,
    updatedAt: r.updated_at as string,
  }
}

const KEY = ["it-change-requests"]

export function useITChangeRequests() {
  return useQuery({
    queryKey: KEY,
    queryFn: async () => {
      const { data, error } = await supabase.from("it_change_requests").select("*").order("created_at", { ascending: false })
      if (error) throw error
      return (data || []).map(r => mapRow(r as unknown as Record<string, unknown>))
    },
  })
}

export function useCreateITChangeRequest() {
  const qc = useQueryClient()
  return useMutation({
    mutationFn: async (cr: Record<string, unknown>) => {
      const { data, error } = await supabase.from("it_change_requests").insert(cr as any).select().single()
      if (error) throw error
      return data
    },
    onSuccess: () => { qc.invalidateQueries({ queryKey: KEY }); toast.success("تم إنشاء طلب التغيير بنجاح") },
    onError: (e) => toast.error(`خطأ: ${e.message}`),
  })
}

export function useUpdateITChangeRequest() {
  const qc = useQueryClient()
  return useMutation({
    mutationFn: async ({ id, ...updates }: { id: string; [key: string]: unknown }) => {
      const { error } = await supabase.from("it_change_requests").update(updates).eq("id", id)
      if (error) throw error
    },
    onSuccess: () => { qc.invalidateQueries({ queryKey: KEY }); toast.success("تم تحديث طلب التغيير") },
    onError: (e) => toast.error(`خطأ: ${e.message}`),
  })
}

export function useDeleteITChangeRequest() {
  const qc = useQueryClient()
  return useMutation({
    mutationFn: async (id: string) => {
      const { error } = await supabase.from("it_change_requests").delete().eq("id", id)
      if (error) throw error
    },
    onSuccess: () => { qc.invalidateQueries({ queryKey: KEY }); toast.success("تم حذف طلب التغيير") },
    onError: (e) => toast.error(`خطأ: ${e.message}`),
  })
}
