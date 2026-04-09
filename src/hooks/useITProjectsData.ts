import { useQuery, useMutation, useQueryClient } from "@tanstack/react-query"
import { supabase } from "@/integrations/supabase/client"
import { toast } from "@/components/ui/sonner"

export interface ITProject {
  id: string
  projectNumber: string
  name: string
  description: string | null
  status: string
  priority: string
  category: string | null
  progress: number
  team: string | null
  projectManager: string | null
  startDate: string | null
  endDate: string | null
  actualEndDate: string | null
  budget: number
  spent: number
  objectives: string | null
  deliverables: string | null
  risks: string | null
  scope: string | null
  strategicGoal: string | null
  kpis: string | null
  proposedTeam: any | null
  phases: any | null
  technicalReview: any | null
  approvalStatus: string | null
  approvedBy: string | null
  approvalDate: string | null
  notes: string | null
  attachments: any | null
  createdAt: string
  updatedAt: string
}

export interface ITDevRequest {
  id: string
  requestNumber: string
  title: string
  description: string | null
  requester: string
  department: string | null
  priority: string
  status: string
  requestType: string | null
  systemName: string | null
  businessJustification: string | null
  expectedBenefits: string | null
  technicalRequirements: string | null
  assignedTo: string | null
  estimatedHours: number | null
  actualHours: number | null
  linkedProjectId: string | null
  reviewNotes: string | null
  reviewedBy: string | null
  reviewDate: string | null
  notes: string | null
  attachments: any | null
  createdAt: string
  updatedAt: string
}

function mapProject(r: Record<string, unknown>): ITProject {
  return {
    id: r.id as string,
    projectNumber: r.project_number as string,
    name: r.name as string,
    description: r.description as string | null,
    status: r.status as string,
    priority: r.priority as string,
    category: r.category as string | null,
    progress: (r.progress as number) || 0,
    team: r.team as string | null,
    projectManager: r.project_manager as string | null,
    startDate: r.start_date as string | null,
    endDate: r.end_date as string | null,
    actualEndDate: r.actual_end_date as string | null,
    budget: (r.budget as number) || 0,
    spent: (r.spent as number) || 0,
    objectives: r.objectives as string | null,
    deliverables: r.deliverables as string | null,
    risks: r.risks as string | null,
    scope: r.scope as string | null,
    strategicGoal: r.strategic_goal as string | null,
    kpis: r.kpis as string | null,
    proposedTeam: r.proposed_team,
    phases: r.phases,
    technicalReview: r.technical_review,
    approvalStatus: r.approval_status as string | null,
    approvedBy: r.approved_by as string | null,
    approvalDate: r.approval_date as string | null,
    notes: r.notes as string | null,
    attachments: r.attachments,
    createdAt: r.created_at as string,
    updatedAt: r.updated_at as string,
  }
}

function mapDevRequest(r: Record<string, unknown>): ITDevRequest {
  return {
    id: r.id as string,
    requestNumber: r.request_number as string,
    title: r.title as string,
    description: r.description as string | null,
    requester: r.requester as string,
    department: r.department as string | null,
    priority: r.priority as string,
    status: r.status as string,
    requestType: r.request_type as string | null,
    systemName: r.system_name as string | null,
    businessJustification: r.business_justification as string | null,
    expectedBenefits: r.expected_benefits as string | null,
    technicalRequirements: r.technical_requirements as string | null,
    assignedTo: r.assigned_to as string | null,
    estimatedHours: r.estimated_hours as number | null,
    actualHours: r.actual_hours as number | null,
    linkedProjectId: r.linked_project_id as string | null,
    reviewNotes: r.review_notes as string | null,
    reviewedBy: r.reviewed_by as string | null,
    reviewDate: r.review_date as string | null,
    notes: r.notes as string | null,
    attachments: r.attachments,
    createdAt: r.created_at as string,
    updatedAt: r.updated_at as string,
  }
}

// ===== Projects Hooks =====
export function useITProjects() {
  return useQuery({
    queryKey: ["it-projects"],
    queryFn: async () => {
      const { data, error } = await supabase.from("it_projects").select("*").order("created_at", { ascending: false })
      if (error) throw error
      return (data || []).map(r => mapProject(r as Record<string, unknown>))
    },
  })
}

export function useCreateITProject() {
  const qc = useQueryClient()
  return useMutation({
    mutationFn: async (payload: Record<string, unknown>) => {
      const { data, error } = await supabase.from("it_projects").insert(payload as any).select().single()
      if (error) throw error
      return data
    },
    onSuccess: () => { qc.invalidateQueries({ queryKey: ["it-projects"] }); toast.success("تم إنشاء المشروع بنجاح") },
    onError: () => toast.error("فشل إنشاء المشروع"),
  })
}

export function useUpdateITProject() {
  const qc = useQueryClient()
  return useMutation({
    mutationFn: async ({ id, ...payload }: Record<string, unknown> & { id: string }) => {
      const { error } = await supabase.from("it_projects").update({ ...payload, updated_at: new Date().toISOString() } as any).eq("id", id)
      if (error) throw error
    },
    onSuccess: () => { qc.invalidateQueries({ queryKey: ["it-projects"] }); toast.success("تم تحديث المشروع") },
    onError: () => toast.error("فشل تحديث المشروع"),
  })
}

export function useDeleteITProject() {
  const qc = useQueryClient()
  return useMutation({
    mutationFn: async (id: string) => {
      const { error } = await supabase.from("it_projects").delete().eq("id", id)
      if (error) throw error
    },
    onSuccess: () => { qc.invalidateQueries({ queryKey: ["it-projects"] }); toast.success("تم حذف المشروع") },
    onError: () => toast.error("فشل حذف المشروع"),
  })
}

// ===== Dev Requests Hooks =====
export function useITDevRequests() {
  return useQuery({
    queryKey: ["it-dev-requests"],
    queryFn: async () => {
      const { data, error } = await supabase.from("it_dev_requests").select("*").order("created_at", { ascending: false })
      if (error) throw error
      return (data || []).map(r => mapDevRequest(r as Record<string, unknown>))
    },
  })
}

export function useCreateITDevRequest() {
  const qc = useQueryClient()
  return useMutation({
    mutationFn: async (payload: Record<string, unknown>) => {
      const { error } = await supabase.from("it_dev_requests").insert(payload as any)
      if (error) throw error
    },
    onSuccess: () => { qc.invalidateQueries({ queryKey: ["it-dev-requests"] }); toast.success("تم إنشاء طلب التطوير") },
    onError: () => toast.error("فشل إنشاء الطلب"),
  })
}

export function useUpdateITDevRequest() {
  const qc = useQueryClient()
  return useMutation({
    mutationFn: async ({ id, ...payload }: Record<string, unknown> & { id: string }) => {
      const { error } = await supabase.from("it_dev_requests").update({ ...payload, updated_at: new Date().toISOString() } as any).eq("id", id)
      if (error) throw error
    },
    onSuccess: () => { qc.invalidateQueries({ queryKey: ["it-dev-requests"] }); toast.success("تم تحديث الطلب") },
    onError: () => toast.error("فشل تحديث الطلب"),
  })
}

export function useDeleteITDevRequest() {
  const qc = useQueryClient()
  return useMutation({
    mutationFn: async (id: string) => {
      const { error } = await supabase.from("it_dev_requests").delete().eq("id", id)
      if (error) throw error
    },
    onSuccess: () => { qc.invalidateQueries({ queryKey: ["it-dev-requests"] }); toast.success("تم حذف الطلب") },
    onError: () => toast.error("فشل حذف الطلب"),
  })
}

// ===== AI Hook =====
export function useITProjectsAI() {
  return useMutation({
    mutationFn: async (payload: { type: string; context?: Record<string, unknown>; prompt?: string }) => {
      const { data, error } = await supabase.functions.invoke("it-projects-ai", { body: payload })
      if (error) throw error
      return data
    },
  })
}
