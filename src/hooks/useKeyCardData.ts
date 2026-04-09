import { useState, useEffect, useCallback } from "react"
import { supabase } from "@/integrations/supabase/client"
import { toast } from "@/components/ui/sonner"

// ─── Types ───
export type RequestType = "مفتاح" | "بطاقة دخول"
export type FormNumber = "A1" | "A2"
export type RequestStatus = "إعداد" | "مراجعة" | "اعتماد" | "تنفيذ" | "إقفال"
export type ReturnStatus = "طلب استرجاع" | "تسليم" | "تحقق ومطابقة" | "تحديث السجل" | "اعتماد وإقفال"
export type DeliveryStatus = "إعداد" | "مراجعة" | "اعتماد" | "تسليم" | "إقفال"
export type UsageClassification = "دائم" | "مؤقت"

export interface KeyItem {
  id: string
  keyNumber: string
  facility: string
  location: string
  keyCount: number
  usageReason: string
}

export interface Approval {
  stage: string
  name: string
  title: string
  date: string
  signature?: boolean
}

export interface KeyCardRequest {
  id: string
  formNumber: FormNumber
  type: RequestType
  date: string
  subject: string
  details: string
  requesterName: string
  employeeId: string
  administration: string
  department: string
  facility: string
  location: string
  reason: string
  items?: KeyItem[]
  status: RequestStatus
  approvals: Approval[]
  keyNumber?: string
  deliveredDate?: string
  deliveredBy?: string
  commitments: string[]
  commitmentAccepted?: boolean
  usageClassification: UsageClassification
  tempDurationDays?: number
  notes?: string
  attachments?: any[]
}

export interface ReturnRecord {
  id: string
  originalRequestId: string
  linkedDeliveryId?: string
  employeeName: string
  employeeId: string
  department: string
  returnType: "مفتاح" | "بطاقة"
  numberOfItems: number
  returnReason: string
  returnDate: string
  custodian: string
  supervisorApproval: string
  status: ReturnStatus
  notes?: string
  attachments?: any[]
}

export interface DeliveryRecord {
  id: string
  linkedRequestId?: string
  type: RequestType
  date: string
  recipientName: string
  recipientId: string
  administration: string
  department: string
  jobTitle: string
  phone: string
  facility: string
  location: string
  keyNumber: string
  keyCount: number
  usageReason: string
  usageClassification: UsageClassification
  tempDurationDays?: number
  startDate?: string
  endDate?: string
  specialConditions?: string
  conditions: string[]
  conditionNotes?: string
  deliveredBy: string
  commitmentAccepted: boolean
  status: DeliveryStatus
  approvals: Approval[]
  notes?: string
  items?: KeyItem[]
  attachments?: any[]
}

// ─── DB Mappers ───
function mapRequestFromDb(row: any): KeyCardRequest {
  return {
    id: row.id,
    formNumber: row.form_number as FormNumber,
    type: row.type as RequestType,
    date: row.date,
    subject: row.subject,
    details: row.details || "",
    requesterName: row.requester_name,
    employeeId: row.employee_id,
    administration: row.administration || "",
    department: row.department || "",
    facility: row.facility || "",
    location: row.location || "",
    reason: row.reason || "",
    items: row.items as KeyItem[] | undefined,
    status: row.status as RequestStatus,
    approvals: (row.approvals || []) as Approval[],
    keyNumber: row.key_number || undefined,
    deliveredDate: row.delivered_date || undefined,
    deliveredBy: row.delivered_by || undefined,
    commitments: (row.commitments || []) as string[],
    commitmentAccepted: row.commitment_accepted || false,
    usageClassification: row.usage_classification as UsageClassification,
    tempDurationDays: row.temp_duration_days || undefined,
    notes: row.notes || undefined,
    attachments: (row.attachments || []) as any[],
  }
}

function mapDeliveryFromDb(row: any): DeliveryRecord {
  return {
    id: row.id,
    linkedRequestId: row.linked_request_id || undefined,
    type: row.type as RequestType,
    date: row.date,
    recipientName: row.recipient_name,
    recipientId: row.recipient_id,
    administration: row.administration || "",
    department: row.department || "",
    jobTitle: row.job_title || "",
    phone: row.phone || "",
    facility: row.facility || "",
    location: row.location || "",
    keyNumber: row.key_number || "",
    keyCount: row.key_count || 1,
    usageReason: row.usage_reason || "",
    usageClassification: row.usage_classification as UsageClassification,
    tempDurationDays: row.temp_duration_days || undefined,
    startDate: row.start_date || undefined,
    endDate: row.end_date || undefined,
    specialConditions: row.special_conditions || undefined,
    conditions: (row.conditions || []) as string[],
    conditionNotes: row.condition_notes || undefined,
    deliveredBy: row.delivered_by || "",
    commitmentAccepted: row.commitment_accepted || false,
    status: row.status as DeliveryStatus,
    approvals: (row.approvals || []) as Approval[],
    notes: row.notes || undefined,
    items: row.items as KeyItem[] | undefined,
    attachments: (row.attachments || []) as any[],
  }
}

function mapReturnFromDb(row: any): ReturnRecord {
  return {
    id: row.id,
    originalRequestId: row.original_request_id || "",
    linkedDeliveryId: row.linked_delivery_id || undefined,
    employeeName: row.employee_name,
    employeeId: row.employee_id,
    department: row.department || "",
    returnType: row.return_type as "مفتاح" | "بطاقة",
    numberOfItems: row.number_of_items || 1,
    returnReason: row.return_reason || "",
    returnDate: row.return_date,
    custodian: row.custodian || "",
    supervisorApproval: row.supervisor_approval || "",
    status: row.status as ReturnStatus,
    notes: row.notes || undefined,
    attachments: (row.attachments || []) as any[],
  }
}

// ─── Hook ───
export function useKeyCardData() {
  const [requests, setRequests] = useState<KeyCardRequest[]>([])
  const [deliveries, setDeliveries] = useState<DeliveryRecord[]>([])
  const [returns, setReturns] = useState<ReturnRecord[]>([])
  const [loading, setLoading] = useState(true)

  // Load all data
  const loadData = useCallback(async () => {
    setLoading(true)
    try {
      const [reqRes, delRes, retRes] = await Promise.all([
        supabase.from("key_card_requests" as any).select("*").order("created_at", { ascending: false }),
        supabase.from("key_card_deliveries" as any).select("*").order("created_at", { ascending: false }),
        supabase.from("key_card_returns" as any).select("*").order("created_at", { ascending: false }),
      ])
      if (reqRes.data) setRequests((reqRes.data as any[]).map(mapRequestFromDb))
      if (delRes.data) setDeliveries((delRes.data as any[]).map(mapDeliveryFromDb))
      if (retRes.data) setReturns((retRes.data as any[]).map(mapReturnFromDb))
    } catch (err) {
      console.error("Failed to load key card data:", err)
    } finally {
      setLoading(false)
    }
  }, [])

  useEffect(() => { loadData() }, [loadData])

  // ── Request CRUD ──
  const addRequest = async (req: KeyCardRequest) => {
    const { error } = await supabase.from("key_card_requests" as any).insert({
      id: req.id,
      form_number: req.formNumber,
      type: req.type,
      date: req.date,
      subject: req.subject,
      details: req.details,
      requester_name: req.requesterName,
      employee_id: req.employeeId,
      administration: req.administration,
      department: req.department,
      facility: req.facility,
      location: req.location,
      reason: req.reason,
      items: req.items as any,
      status: req.status,
      approvals: req.approvals as any,
      commitments: req.commitments as any,
      commitment_accepted: req.commitmentAccepted,
      usage_classification: req.usageClassification,
      temp_duration_days: req.tempDurationDays,
      notes: req.notes,
    } as any)
    if (error) { toast.error("فشل حفظ الطلب"); console.error(error); return }
    setRequests(prev => [req, ...prev])
  }

  const updateRequest = async (id: string, updates: Partial<KeyCardRequest>) => {
    const dbUpdates: any = {}
    if (updates.status !== undefined) dbUpdates.status = updates.status
    if (updates.approvals !== undefined) dbUpdates.approvals = updates.approvals
    if (updates.keyNumber !== undefined) dbUpdates.key_number = updates.keyNumber
    if (updates.deliveredDate !== undefined) dbUpdates.delivered_date = updates.deliveredDate
    if (updates.deliveredBy !== undefined) dbUpdates.delivered_by = updates.deliveredBy
    if (updates.attachments !== undefined) dbUpdates.attachments = updates.attachments
    dbUpdates.updated_at = new Date().toISOString()

    const { error } = await supabase.from("key_card_requests" as any).update(dbUpdates).eq("id", id)
    if (error) { toast.error("فشل تحديث الطلب"); console.error(error); return }
    setRequests(prev => prev.map(r => r.id === id ? { ...r, ...updates } : r))
  }

  // ── Delivery CRUD ──
  const addDelivery = async (del: DeliveryRecord) => {
    const { error } = await supabase.from("key_card_deliveries" as any).insert({
      id: del.id,
      linked_request_id: del.linkedRequestId,
      type: del.type,
      date: del.date,
      recipient_name: del.recipientName,
      recipient_id: del.recipientId,
      administration: del.administration,
      department: del.department,
      job_title: del.jobTitle,
      phone: del.phone,
      facility: del.facility,
      location: del.location,
      key_number: del.keyNumber,
      key_count: del.keyCount,
      usage_reason: del.usageReason,
      usage_classification: del.usageClassification,
      temp_duration_days: del.tempDurationDays,
      start_date: del.startDate,
      end_date: del.endDate,
      special_conditions: del.specialConditions,
      conditions: del.conditions as any,
      delivered_by: del.deliveredBy,
      commitment_accepted: del.commitmentAccepted,
      status: del.status,
      approvals: del.approvals as any,
      notes: del.notes,
      items: del.items as any,
    } as any)
    if (error) { toast.error("فشل حفظ نموذج التسليم"); console.error(error); return }
    setDeliveries(prev => [del, ...prev])
  }

  const updateDelivery = async (id: string, updates: Partial<DeliveryRecord>) => {
    const dbUpdates: any = { updated_at: new Date().toISOString() }
    if (updates.recipientName !== undefined) dbUpdates.recipient_name = updates.recipientName
    if (updates.recipientId !== undefined) dbUpdates.recipient_id = updates.recipientId
    if (updates.administration !== undefined) dbUpdates.administration = updates.administration
    if (updates.department !== undefined) dbUpdates.department = updates.department
    if (updates.jobTitle !== undefined) dbUpdates.job_title = updates.jobTitle
    if (updates.phone !== undefined) dbUpdates.phone = updates.phone
    if (updates.keyNumber !== undefined) dbUpdates.key_number = updates.keyNumber
    if (updates.keyCount !== undefined) dbUpdates.key_count = updates.keyCount
    if (updates.facility !== undefined) dbUpdates.facility = updates.facility
    if (updates.location !== undefined) dbUpdates.location = updates.location
    if (updates.usageReason !== undefined) dbUpdates.usage_reason = updates.usageReason
    if (updates.usageClassification !== undefined) dbUpdates.usage_classification = updates.usageClassification
    if (updates.tempDurationDays !== undefined) dbUpdates.temp_duration_days = updates.tempDurationDays
    if (updates.startDate !== undefined) dbUpdates.start_date = updates.startDate
    if (updates.endDate !== undefined) dbUpdates.end_date = updates.endDate
    if (updates.specialConditions !== undefined) dbUpdates.special_conditions = updates.specialConditions
    if (updates.deliveredBy !== undefined) dbUpdates.delivered_by = updates.deliveredBy
    if (updates.status !== undefined) dbUpdates.status = updates.status
    if (updates.approvals !== undefined) dbUpdates.approvals = updates.approvals
    if (updates.commitmentAccepted !== undefined) dbUpdates.commitment_accepted = updates.commitmentAccepted
    if (updates.notes !== undefined) dbUpdates.notes = updates.notes
    if (updates.items !== undefined) dbUpdates.items = updates.items
    if (updates.attachments !== undefined) dbUpdates.attachments = updates.attachments

    const { error } = await supabase.from("key_card_deliveries" as any).update(dbUpdates).eq("id", id)
    if (error) { toast.error("فشل تحديث التسليم"); console.error(error); return }
    setDeliveries(prev => prev.map(d => d.id === id ? { ...d, ...updates } : d))
  }

  // ── Return CRUD ──
  const addReturn = async (ret: ReturnRecord) => {
    const { error } = await supabase.from("key_card_returns" as any).insert({
      id: ret.id,
      original_request_id: ret.originalRequestId,
      linked_delivery_id: ret.linkedDeliveryId || null,
      employee_name: ret.employeeName,
      employee_id: ret.employeeId,
      department: ret.department,
      return_type: ret.returnType,
      number_of_items: ret.numberOfItems,
      return_reason: ret.returnReason,
      return_date: ret.returnDate,
      custodian: ret.custodian,
      supervisor_approval: ret.supervisorApproval,
      status: ret.status,
      notes: ret.notes,
    } as any)
    if (error) { toast.error("فشل حفظ طلب الاسترجاع"); console.error(error); return }
    setReturns(prev => [ret, ...prev])
  }

  const updateReturn = async (id: string, updates: Partial<ReturnRecord>) => {
    const dbUpdates: any = { updated_at: new Date().toISOString() }
    if (updates.status !== undefined) dbUpdates.status = updates.status
    if (updates.notes !== undefined) dbUpdates.notes = updates.notes
    if (updates.attachments !== undefined) dbUpdates.attachments = updates.attachments

    const { error } = await supabase.from("key_card_returns" as any).update(dbUpdates).eq("id", id)
    if (error) { toast.error("فشل تحديث الاسترجاع"); console.error(error); return }
    setReturns(prev => prev.map(r => r.id === id ? { ...r, ...updates } : r))
  }

  // Next ID generators
  const nextRequestId = useCallback(() => {
    const maxNum = requests.reduce((max, r) => {
      const num = parseInt(r.id.replace("KC-", ""))
      return isNaN(num) ? max : Math.max(max, num)
    }, 0)
    return `KC-${String(maxNum + 1).padStart(3, "0")}`
  }, [requests])

  const nextDeliveryId = useCallback(() => {
    const maxNum = deliveries.reduce((max, d) => {
      const num = parseInt(d.id.replace("DL-", ""))
      return isNaN(num) ? max : Math.max(max, num)
    }, 0)
    return `DL-${String(maxNum + 1).padStart(3, "0")}`
  }, [deliveries])

  const nextReturnId = useCallback(() => {
    const maxNum = returns.reduce((max, r) => {
      const num = parseInt(r.id.replace("RT-", ""))
      return isNaN(num) ? max : Math.max(max, num)
    }, 0)
    return `RT-${String(maxNum + 1).padStart(3, "0")}`
  }, [returns])

  return {
    requests, deliveries, returns, loading,
    addRequest, updateRequest,
    addDelivery, updateDelivery,
    addReturn, updateReturn,
    nextRequestId, nextDeliveryId, nextReturnId,
    reload: loadData,
  }
}
