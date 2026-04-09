import { useCallback } from "react"
import { supabase } from "@/integrations/supabase/client"

export interface AuditLogEntry {
  id: string
  entityType: string
  entityId: string
  action: string
  oldValue: any
  newValue: any
  performedBy: string
  notes?: string
  createdAt: string
}

/**
 * Persistent audit logging hook — writes to audit_logs table in DB.
 */
export function useAuditLog() {
  const log = useCallback(async (params: {
    entityType: string
    entityId: string
    action: string
    oldValue?: any
    newValue?: any
    performedBy?: string
    notes?: string
  }) => {
    const { error } = await supabase.from("audit_logs" as any).insert({
      entity_type: params.entityType,
      entity_id: params.entityId,
      action: params.action,
      old_value: params.oldValue ?? null,
      new_value: params.newValue ?? null,
      performed_by: params.performedBy || "النظام",
      notes: params.notes ?? null,
    } as any)
    if (error) console.error("Audit log error:", error)
  }, [])

  const fetchLogs = useCallback(async (filters?: {
    entityType?: string
    entityId?: string
    limit?: number
  }): Promise<AuditLogEntry[]> => {
    let query = (supabase.from("audit_logs" as any) as any)
      .select("*")
      .order("created_at", { ascending: false })
      .limit(filters?.limit || 200)

    if (filters?.entityType) query = query.eq("entity_type", filters.entityType)
    if (filters?.entityId) query = query.eq("entity_id", filters.entityId)

    const { data, error } = await query
    if (error) { console.error("Audit fetch error:", error); return [] }

    return (data || []).map((d: any) => ({
      id: d.id,
      entityType: d.entity_type,
      entityId: d.entity_id,
      action: d.action,
      oldValue: d.old_value,
      newValue: d.new_value,
      performedBy: d.performed_by,
      notes: d.notes,
      createdAt: d.created_at,
    }))
  }, [])

  return { log, fetchLogs }
}
