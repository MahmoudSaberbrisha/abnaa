import { useQuery, useMutation, useQueryClient } from "@tanstack/react-query"
import { supabase } from "@/integrations/supabase/client"
import { toast } from "@/components/ui/sonner"

export interface ITTicket {
  id: string
  ticketNumber: string
  title: string
  description: string | null
  requester: string | null
  requesterPhone: string | null
  department: string | null
  priority: string
  status: string
  category: string
  assignee: string | null
  slaHours: number | null
  notes: string | null
  responseTime: number | null
  resolutionTime: number | null
  resolvedAt: string | null
  equipmentId: string | null
  createdAt: string
  updatedAt: string
}

function mapRow(r: Record<string, unknown>): ITTicket {
  return {
    id: r.id as string,
    ticketNumber: r.ticket_number as string,
    title: r.title as string,
    description: r.description as string | null,
    requester: r.requester as string | null,
    requesterPhone: r.requester_phone as string | null,
    department: r.department as string | null,
    priority: r.priority as string,
    status: r.status as string,
    category: r.category as string,
    assignee: r.assignee as string | null,
    slaHours: r.sla_hours as number | null,
    notes: r.notes as string | null,
    responseTime: r.response_time as number | null,
    resolutionTime: r.resolution_time as number | null,
    resolvedAt: r.resolved_at as string | null,
    equipmentId: r.equipment_id as string | null,
    createdAt: r.created_at as string,
    updatedAt: r.updated_at as string,
  }
}

export function useITTickets() {
  return useQuery({
    queryKey: ["it-support-tickets"],
    queryFn: async () => {
      const { data, error } = await supabase
        .from("it_support_tickets")
        .select("*")
        .order("created_at", { ascending: false })
      if (error) throw error
      return (data || []).map(r => mapRow(r as unknown as Record<string, unknown>))
    },
  })
}

export function useCreateITTicket() {
  const qc = useQueryClient()
  return useMutation({
    mutationFn: async (ticket: {
      ticket_number: string
      title: string
      description?: string
      requester?: string
      requester_phone?: string
      department?: string
      priority: string
      status: string
      category: string
      assignee?: string
      sla_hours?: number
      notes?: string
    }) => {
      const { data, error } = await supabase.from("it_support_tickets").insert(ticket).select().single()
      if (error) throw error
      return data
    },
    onSuccess: () => {
      qc.invalidateQueries({ queryKey: ["it-support-tickets"] })
      toast.success("تم إنشاء التذكرة بنجاح")
    },
    onError: (e) => toast.error(`خطأ: ${e.message}`),
  })
}

export function useUpdateITTicket() {
  const qc = useQueryClient()
  return useMutation({
    mutationFn: async ({ id, ...updates }: { id: string; [key: string]: unknown }) => {
      const { error } = await supabase.from("it_support_tickets").update(updates).eq("id", id)
      if (error) throw error
    },
    onSuccess: () => {
      qc.invalidateQueries({ queryKey: ["it-support-tickets"] })
      toast.success("تم تحديث التذكرة")
    },
    onError: (e) => toast.error(`خطأ: ${e.message}`),
  })
}

export function useDeleteITTicket() {
  const qc = useQueryClient()
  return useMutation({
    mutationFn: async (id: string) => {
      const { error } = await supabase.from("it_support_tickets").delete().eq("id", id)
      if (error) throw error
    },
    onSuccess: () => {
      qc.invalidateQueries({ queryKey: ["it-support-tickets"] })
      toast.success("تم حذف التذكرة")
    },
    onError: (e) => toast.error(`خطأ: ${e.message}`),
  })
}
