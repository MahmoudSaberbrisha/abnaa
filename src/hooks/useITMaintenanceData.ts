import { useQuery, useMutation, useQueryClient } from "@tanstack/react-query"
import { supabase } from "@/integrations/supabase/client"
import { toast } from "@/components/ui/sonner"

export interface PlanDevice {
  deviceCode: string
  deviceName: string
  serialNumber: string
  months: number[] // e.g. [1,3,6,9,12]
}

export interface ITMaintenancePlan {
  id: string
  planNumber: string
  title: string
  description: string | null
  deviceCategory: string
  frequency: string
  priority: string
  status: string
  assignedTo: string | null
  checklist: { item: string; done: boolean }[]
  nextDueDate: string | null
  lastExecuted: string | null
  estimatedDurationHours: number | null
  notes: string | null
  department: string | null
  location: string | null
  year: string | null
  devices: PlanDevice[]
  monthlySchedule: Record<string, number[]>
  createdAt: string
  updatedAt: string
}

export interface ITMaintenanceOperation {
  id: string
  operationNumber: string
  planId: string | null
  ticketId: string | null
  operationType: string
  title: string
  description: string | null
  deviceName: string | null
  deviceCategory: string | null
  serialNumber: string | null
  priority: string
  status: string
  assignedTo: string | null
  startedAt: string | null
  completedAt: string | null
  diagnosis: string | null
  solution: string | null
  partsUsed: { name: string; quantity: number; cost: number }[]
  estimatedCost: number
  actualCost: number
  workHours: number
  notes: string | null
  attachments: any[]
  maintenanceSource: string
  maintenanceDate: string | null
  verificationParts: { part: string; checked: boolean }[]
  createdAt: string
  updatedAt: string
}

function mapPlan(r: Record<string, unknown>): ITMaintenancePlan {
  return {
    id: r.id as string,
    planNumber: r.plan_number as string,
    title: r.title as string,
    description: r.description as string | null,
    deviceCategory: r.device_category as string,
    frequency: r.frequency as string,
    priority: r.priority as string,
    status: r.status as string,
    assignedTo: r.assigned_to as string | null,
    checklist: (r.checklist as any[]) || [],
    nextDueDate: r.next_due_date as string | null,
    lastExecuted: r.last_executed as string | null,
    estimatedDurationHours: r.estimated_duration_hours as number | null,
    notes: r.notes as string | null,
    department: r.department as string | null,
    location: r.location as string | null,
    year: r.year as string | null,
    devices: (r.devices as PlanDevice[]) || [],
    monthlySchedule: (r.monthly_schedule as Record<string, number[]>) || {},
    createdAt: r.created_at as string,
    updatedAt: r.updated_at as string,
  }
}

function mapOp(r: Record<string, unknown>): ITMaintenanceOperation {
  return {
    id: r.id as string,
    operationNumber: r.operation_number as string,
    planId: r.plan_id as string | null,
    ticketId: r.ticket_id as string | null,
    operationType: r.operation_type as string,
    title: r.title as string,
    description: r.description as string | null,
    deviceName: r.device_name as string | null,
    deviceCategory: r.device_category as string | null,
    serialNumber: r.serial_number as string | null,
    priority: r.priority as string,
    status: r.status as string,
    assignedTo: r.assigned_to as string | null,
    startedAt: r.started_at as string | null,
    completedAt: r.completed_at as string | null,
    diagnosis: r.diagnosis as string | null,
    solution: r.solution as string | null,
    partsUsed: (r.parts_used as any[]) || [],
    estimatedCost: (r.estimated_cost as number) || 0,
    actualCost: (r.actual_cost as number) || 0,
    workHours: (r.work_hours as number) || 0,
    notes: r.notes as string | null,
    attachments: (r.attachments as any[]) || [],
    maintenanceSource: (r.maintenance_source as string) || "داخلية",
    maintenanceDate: r.maintenance_date as string | null,
    verificationParts: (r.verification_parts as any[]) || [],
    createdAt: r.created_at as string,
    updatedAt: r.updated_at as string,
  }
}

const PLANS_KEY = ["it-maintenance-plans"]
const OPS_KEY = ["it-maintenance-operations"]

export function useITMaintenancePlans() {
  return useQuery({
    queryKey: PLANS_KEY,
    queryFn: async () => {
      const { data, error } = await supabase
        .from("it_maintenance_plans")
        .select("*")
        .order("created_at", { ascending: false })
      if (error) throw error
      return (data || []).map(r => mapPlan(r as unknown as Record<string, unknown>))
    },
  })
}

export function useCreateITMaintenancePlan() {
  const qc = useQueryClient()
  return useMutation({
    mutationFn: async (plan: Record<string, unknown>) => {
      const { data, error } = await supabase.from("it_maintenance_plans").insert(plan as any).select().single()
      if (error) throw error
      return data
    },
    onSuccess: () => {
      qc.invalidateQueries({ queryKey: PLANS_KEY })
      toast.success("تم إنشاء خطة الصيانة بنجاح")
    },
    onError: (e) => toast.error(`خطأ: ${e.message}`),
  })
}

export function useUpdateITMaintenancePlan() {
  const qc = useQueryClient()
  return useMutation({
    mutationFn: async ({ id, ...updates }: { id: string; [key: string]: unknown }) => {
      const { error } = await supabase.from("it_maintenance_plans").update(updates).eq("id", id)
      if (error) throw error
    },
    onSuccess: () => {
      qc.invalidateQueries({ queryKey: PLANS_KEY })
      toast.success("تم تحديث الخطة")
    },
    onError: (e) => toast.error(`خطأ: ${e.message}`),
  })
}

export function useDeleteITMaintenancePlan() {
  const qc = useQueryClient()
  return useMutation({
    mutationFn: async (id: string) => {
      const { error } = await supabase.from("it_maintenance_plans").delete().eq("id", id)
      if (error) throw error
    },
    onSuccess: () => {
      qc.invalidateQueries({ queryKey: PLANS_KEY })
      toast.success("تم حذف الخطة")
    },
    onError: (e) => toast.error(`خطأ: ${e.message}`),
  })
}

export function useITMaintenanceOperations() {
  return useQuery({
    queryKey: OPS_KEY,
    queryFn: async () => {
      const { data, error } = await supabase
        .from("it_maintenance_operations")
        .select("*")
        .order("created_at", { ascending: false })
      if (error) throw error
      return (data || []).map(r => mapOp(r as unknown as Record<string, unknown>))
    },
  })
}

export function useCreateITMaintenanceOperation() {
  const qc = useQueryClient()
  return useMutation({
    mutationFn: async (op: Record<string, unknown>) => {
      const { data, error } = await supabase.from("it_maintenance_operations").insert(op as any).select().single()
      if (error) throw error
      return data
    },
    onSuccess: () => {
      qc.invalidateQueries({ queryKey: OPS_KEY })
      toast.success("تم إنشاء عملية الصيانة بنجاح")
    },
    onError: (e) => toast.error(`خطأ: ${e.message}`),
  })
}

export function useUpdateITMaintenanceOperation() {
  const qc = useQueryClient()
  return useMutation({
    mutationFn: async ({ id, ...updates }: { id: string; [key: string]: unknown }) => {
      const { error } = await supabase.from("it_maintenance_operations").update(updates).eq("id", id)
      if (error) throw error
    },
    onSuccess: () => {
      qc.invalidateQueries({ queryKey: OPS_KEY })
      toast.success("تم تحديث العملية")
    },
    onError: (e) => toast.error(`خطأ: ${e.message}`),
  })
}

export function useDeleteITMaintenanceOperation() {
  const qc = useQueryClient()
  return useMutation({
    mutationFn: async (id: string) => {
      const { error } = await supabase.from("it_maintenance_operations").delete().eq("id", id)
      if (error) throw error
    },
    onSuccess: () => {
      qc.invalidateQueries({ queryKey: OPS_KEY })
      toast.success("تم حذف العملية")
    },
    onError: (e) => toast.error(`خطأ: ${e.message}`),
  })
}
