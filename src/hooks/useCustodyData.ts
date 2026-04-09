import { useQuery, useMutation, useQueryClient } from "@tanstack/react-query"
import { supabase } from "@/integrations/supabase/client"
import { toast } from "@/components/ui/sonner"
import type { Database } from "@/integrations/supabase/types"

type CustodyDefinition = Database["public"]["Tables"]["custody_definitions"]["Row"]
type DefinitionInsert = Database["public"]["Tables"]["custody_definitions"]["Insert"]
type DefinitionUpdate = Database["public"]["Tables"]["custody_definitions"]["Update"]

type CustodyHandover = Database["public"]["Tables"]["custody_handovers"]["Row"]
type HandoverInsert = Database["public"]["Tables"]["custody_handovers"]["Insert"]
type HandoverUpdate = Database["public"]["Tables"]["custody_handovers"]["Update"]

type CustodyReturn = Database["public"]["Tables"]["custody_returns"]["Row"]
type ReturnInsert = Database["public"]["Tables"]["custody_returns"]["Insert"]

type CustodyAlert = Database["public"]["Tables"]["custody_alerts"]["Row"]
type AlertInsert = Database["public"]["Tables"]["custody_alerts"]["Insert"]

// ========== CUSTODY DEFINITIONS ==========
export function useCustodyDefinitions() {
  return useQuery({
    queryKey: ["custody_definitions"],
    queryFn: async () => {
      const { data, error } = await supabase
        .from("custody_definitions")
        .select("*")
        .order("created_at", { ascending: false })
      if (error) throw error
      return data as CustodyDefinition[]
    }
  })
}

export function useCreateCustodyDefinition() {
  const queryClient = useQueryClient()
  return useMutation({
    mutationFn: async (definition: DefinitionInsert) => {
      const { data, error } = await supabase
        .from("custody_definitions")
        .insert([definition])
        .select()
        .single()
      if (error) throw error
      return data as CustodyDefinition
    },
    onSuccess: () => {
      queryClient.invalidateQueries({ queryKey: ["custody_definitions"] })
      toast.success("تم إنشاء تعريف العهدة بنجاح")
    },
    onError: (error: Error) => {
      toast.error("فشل إنشاء التعريف", { description: error.message })
    }
  })
}

export function useUpdateCustodyDefinition() {
  const queryClient = useQueryClient()
  return useMutation({
    mutationFn: async ({ id, ...updates }: DefinitionUpdate & { id: string }) => {
      const { data, error } = await supabase
        .from("custody_definitions")
        .update(updates)
        .eq("id", id)
        .select()
        .single()
      if (error) throw error
      return data as CustodyDefinition
    },
    onSuccess: () => {
      queryClient.invalidateQueries({ queryKey: ["custody_definitions"] })
      toast.success("تم تحديث التعريف بنجاح")
    },
    onError: (error: Error) => {
      toast.error("فشل التحديث", { description: error.message })
    }
  })
}

export function useDeleteCustodyDefinition() {
  const queryClient = useQueryClient()
  return useMutation({
    mutationFn: async (id: string) => {
      const { error } = await supabase
        .from("custody_definitions")
        .delete()
        .eq("id", id)
      if (error) throw error
    },
    onSuccess: () => {
      queryClient.invalidateQueries({ queryKey: ["custody_definitions"] })
      toast.success("تم حذف التعريف بنجاح")
    },
    onError: (error: Error) => {
      toast.error("فشل الحذف", { description: error.message })
    }
  })
}

// ========== CUSTODY HANDOVERS ==========
export function useCustodyHandovers(recipientId?: string) {
  return useQuery({
    queryKey: ["custody_handovers", recipientId],
    queryFn: async () => {
      let query = supabase
        .from("custody_handovers")
        .select("*")
        .order("handover_date", { ascending: false })
      
      if (recipientId) {
        query = query.eq("recipient_id", recipientId)
      }
      
      const { data, error } = await query
      if (error) throw error
      return data as CustodyHandover[]
    }
  })
}

export function useCreateCustodyHandover() {
  const queryClient = useQueryClient()
  return useMutation({
    mutationFn: async (handover: HandoverInsert) => {
      const { data, error } = await supabase
        .from("custody_handovers")
        .insert([handover])
        .select()
        .single()
      if (error) throw error
      return data as CustodyHandover
    },
    onSuccess: async (data) => {
      // Auto-update linked asset status to "تحت العهدة"
      if (data.asset_id) {
        await supabase
          .from("assets")
          .update({ status: "تحت العهدة", custodian: data.recipient_name, custodian_id: data.recipient_id, updated_at: new Date().toISOString() })
          .eq("id", data.asset_id)
        queryClient.invalidateQueries({ queryKey: ["assets"] })
      }
      queryClient.invalidateQueries({ queryKey: ["custody_handovers"] })
      toast.success("تم تسليم العهدة بنجاح")
    },
    onError: (error: Error) => {
      toast.error("فشل تسليم العهدة", { description: error.message })
    }
  })
}

export function useUpdateCustodyHandover() {
  const queryClient = useQueryClient()
  return useMutation({
    mutationFn: async ({ id, ...updates }: HandoverUpdate & { id: string }) => {
      const { data, error } = await supabase
        .from("custody_handovers")
        .update(updates)
        .eq("id", id)
        .select()
        .single()
      if (error) throw error
      return data as CustodyHandover
    },
    onSuccess: () => {
      queryClient.invalidateQueries({ queryKey: ["custody_handovers"] })
      toast.success("تم تحديث العهدة بنجاح")
    },
    onError: (error: Error) => {
      toast.error("فشل التحديث", { description: error.message })
    }
  })
}

// ========== CUSTODY RETURNS ==========
export function useCustodyReturns() {
  return useQuery({
    queryKey: ["custody_returns"],
    queryFn: async () => {
      const { data, error } = await supabase
        .from("custody_returns")
        .select("*")
        .order("return_date", { ascending: false })
      if (error) throw error
      return data as CustodyReturn[]
    }
  })
}

export function useCreateCustodyReturn() {
  const queryClient = useQueryClient()
  return useMutation({
    mutationFn: async (returnData: ReturnInsert) => {
      const { data, error } = await supabase
        .from("custody_returns")
        .insert([returnData])
        .select()
        .single()
      if (error) throw error
      return data as CustodyReturn
    },
    onSuccess: async (data) => {
      // Auto-update linked asset status back to "نشط" and clear custodian
      const handoverId = data.handover_id
      if (handoverId) {
        // Update handover status
        await supabase
          .from("custody_handovers")
          .update({ status: "مُرتجع", actual_return_date: data.return_date, condition_at_return: data.condition || null, updated_at: new Date().toISOString() })
          .eq("id", handoverId)

        // Find asset_id from handover and update asset
        const { data: handover } = await supabase
          .from("custody_handovers")
          .select("asset_id")
          .eq("id", handoverId)
          .single()

        if (handover?.asset_id) {
          await supabase
            .from("assets")
            .update({ status: "نشط", custodian: null, custodian_id: null, updated_at: new Date().toISOString() })
            .eq("id", handover.asset_id)
          queryClient.invalidateQueries({ queryKey: ["assets"] })
        }
      }
      queryClient.invalidateQueries({ queryKey: ["custody_returns"] })
      queryClient.invalidateQueries({ queryKey: ["custody_handovers"] })
      toast.success("تم تسجيل الإرجاع بنجاح وتحديث حالة الأصل")
    },
    onError: (error: Error) => {
      toast.error("فشل تسجيل الإرجاع", { description: error.message })
    }
  })
}

// ========== CUSTODY ALERTS ==========
export function useCustodyAlerts(unreadOnly = false) {
  return useQuery({
    queryKey: ["custody_alerts", unreadOnly],
    queryFn: async () => {
      let query = supabase
        .from("custody_alerts")
        .select("*")
        .order("created_at", { ascending: false })
      
      if (unreadOnly) {
        query = query.eq("is_read", false).eq("is_dismissed", false)
      }
      
      const { data, error } = await query
      if (error) throw error
      return data as CustodyAlert[]
    }
  })
}

export function useCreateCustodyAlert() {
  const queryClient = useQueryClient()
  return useMutation({
    mutationFn: async (alert: AlertInsert) => {
      const { data, error } = await supabase
        .from("custody_alerts")
        .insert([alert])
        .select()
        .single()
      if (error) throw error
      return data as CustodyAlert
    },
    onSuccess: () => {
      queryClient.invalidateQueries({ queryKey: ["custody_alerts"] })
    },
    onError: (error: Error) => {
      console.error("Failed to create alert:", error)
    }
  })
}

export function useMarkAlertRead() {
  const queryClient = useQueryClient()
  return useMutation({
    mutationFn: async (id: string) => {
      const { error } = await supabase
        .from("custody_alerts")
        .update({ is_read: true })
        .eq("id", id)
      if (error) throw error
    },
    onSuccess: () => {
      queryClient.invalidateQueries({ queryKey: ["custody_alerts"] })
    }
  })
}

export function useDismissAlert() {
  const queryClient = useQueryClient()
  return useMutation({
    mutationFn: async (id: string) => {
      const { error } = await supabase
        .from("custody_alerts")
        .update({ is_dismissed: true })
        .eq("id", id)
      if (error) throw error
    },
    onSuccess: () => {
      queryClient.invalidateQueries({ queryKey: ["custody_alerts"] })
      toast.success("تم تجاهل التنبيه")
    }
  })
}

// ========== CUSTODY AUDIT LOG ==========
export function useCustodyAuditLog(entityId?: string) {
  return useQuery({
    queryKey: ["custody_audit_log", entityId],
    queryFn: async () => {
      let query = supabase
        .from("custody_audit_log")
        .select("*")
        .order("created_at", { ascending: false })
      
      if (entityId) {
        query = query.eq("entity_id", entityId)
      }
      
      const { data, error } = await query
      if (error) throw error
      return data
    }
  })
}

export function useLogCustodyAction() {
  const queryClient = useQueryClient()
  return useMutation({
    mutationFn: async (log: Database["public"]["Tables"]["custody_audit_log"]["Insert"]) => {
      const { data, error } = await supabase
        .from("custody_audit_log")
        .insert([log])
        .select()
        .single()
      if (error) throw error
      return data
    },
    onSuccess: () => {
      queryClient.invalidateQueries({ queryKey: ["custody_audit_log"] })
    }
  })
}

// ========== CUSTODY TRANSFERS ==========

export function useCustodyTransfers() {
  return useQuery({
    queryKey: ["custody_transfers"],
    queryFn: async () => {
      const { data, error } = await supabase
        .from("custody_transfers")
        .select("*")
        .order("transfer_date", { ascending: false })
      if (error) throw error
      return data
    }
  })
}

export function useCreateCustodyTransfer() {
  const queryClient = useQueryClient()
  return useMutation({
    mutationFn: async (transfer: {
      transfer_number: string
      handover_id: string
      asset_id?: string
      asset_name: string
      from_employee_id: string
      from_employee_name: string
      from_department?: string
      to_employee_id: string
      to_employee_name: string
      to_department?: string
      reason?: string
      approved_by?: string
      condition?: string
      notes?: string
    }) => {
      const { data, error } = await supabase.from("custody_transfers").insert(transfer).select().single()
      if (error) throw error
      return data
    },
    onSuccess: () => {
      queryClient.invalidateQueries({ queryKey: ["custody_transfers"] })
      queryClient.invalidateQueries({ queryKey: ["custody_handovers"] })
      toast.success("تم تحويل العهدة بنجاح")
    },
    onError: () => toast.error("خطأ في تحويل العهدة")
  })
}
