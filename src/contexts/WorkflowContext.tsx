import React, { createContext, useContext, useState, useCallback, useMemo, useEffect } from "react"
import { 
  Ticket, WorkOrder, TicketStatus, TicketPriority, WOStatus, FaultCategory
} from "@/utils/facilitiesHelpers"
import { supabase } from "@/integrations/supabase/client"
import { toast } from "@/components/ui/sonner"

// Auto-deduct materials from inventory when work orders close
async function deductMaterialsFromInventory(
  materials: { name: string; qty: number; cost?: number }[],
  sourceRef: string,
  sourceType: string
) {
  for (const mat of materials) {
    if (!mat.name || !mat.qty || mat.qty <= 0) continue
    const { data: items } = await supabase
      .from("consumables")
      .select("id, name, current_stock")
      .ilike("name", `%${mat.name}%`)
      .limit(1)
    if (!items || items.length === 0) continue
    const item = items[0]
    const newStock = Math.max(0, (item.current_stock || 0) - mat.qty)
    await supabase.from("consumables").update({ current_stock: newStock, updated_at: new Date().toISOString() }).eq("id", item.id)
    await supabase.from("consumable_dispense_requests" as any).insert({
      consumable_id: item.id, consumable_name: item.name, quantity: mat.qty,
      department: sourceType, justification: `خصم تلقائي — ${sourceRef}`,
      status: "تم الصرف", request_date: new Date().toISOString().split("T")[0],
      dispensed_date: new Date().toISOString().split("T")[0], priority: "عادية",
    } as any)
  }
}

// أنواع المهام المرتبطة
export interface LinkedSafetyTask {
  id: string
  sourceTicketId?: string
  sourceWOId?: string
  description: string
  facility: string
  location: string
  severity: "حرج" | "متوسط" | "بسيط"
  status: "مفتوح" | "قيد المعالجة" | "مغلق"
  createdAt: string
  type: "فحص سلامة" | "ملاحظة تفتيش" | "إجراء تصحيحي"
}

export interface LinkedCleaningTask {
  id: string
  sourceTicketId?: string
  sourceWOId?: string
  description: string
  facility: string
  area: string
  severity: "عاجل" | "عادي"
  status: "جديد" | "قيد المعالجة" | "مغلق"
  createdAt: string
  type: "تنظيف طارئ" | "تعقيم" | "إزالة نفايات"
}

export interface WorkflowEvent {
  id: string
  timestamp: string
  type: "إنشاء_بلاغ" | "تحويل_لأمر_عمل" | "تحويل_لمقاول" | "تغيير_حالة" | "إنشاء_مهمة_سلامة" | "إنشاء_مهمة_نظافة" | "إغلاق" | "تصعيد"
  sourceModule: "بلاغات" | "أوامر_عمل" | "سلامة" | "نظافة"
  entityId: string
  description: string
  user: string
}

export interface WorkflowNotification {
  id: string
  timestamp: string
  type: "تغيير_حالة" | "تجاوز_SLA" | "تنبيه_SLA" | "تصعيد" | "إنشاء" | "إغلاق"
  severity: "info" | "warning" | "critical"
  title: string
  message: string
  entityId: string
  entityType: "بلاغ" | "أمر_عمل"
  read: boolean
}

// SLA حدود الاستجابة والحل بالساعات
export const SLA_LIMITS = {
  P1: { response: 1, resolution: 4, escalation: 2 },
  P2: { response: 4, resolution: 24, escalation: 8 },
  P3: { response: 24, resolution: 72, escalation: 48 },
}

interface WorkflowContextType {
  // البيانات المشتركة
  tickets: Ticket[]
  workOrders: WorkOrder[]
  safetyTasks: LinkedSafetyTask[]
  cleaningTasks: LinkedCleaningTask[]
  events: WorkflowEvent[]
  notifications: WorkflowNotification[]

  // عمليات البلاغات
  addTicket: (ticket: Ticket) => void
  updateTicketStatus: (ticketId: string, status: TicketStatus) => void
  convertTicketToWO: (ticketId: string) => WorkOrder | null
  convertTicketToContractor: (ticketId: string) => void

  // عمليات أوامر العمل
  addWorkOrder: (wo: WorkOrder) => void
  advanceWO: (woId: string) => void
  revertWO: (woId: string) => void
  updateWorkOrder: (woId: string, updates: Partial<WorkOrder>) => void

  // عمليات الربط
  createSafetyTaskFromTicket: (ticketId: string, description: string) => void
  createSafetyTaskFromWO: (woId: string, description: string) => void
  createCleaningTaskFromTicket: (ticketId: string, description: string) => void
  createCleaningTaskFromWO: (woId: string, description: string) => void
  updateSafetyTaskStatus: (taskId: string, status: LinkedSafetyTask["status"]) => void
  updateCleaningTaskStatus: (taskId: string, status: LinkedCleaningTask["status"]) => void

  // الإشعارات والتصعيد
  markNotificationRead: (notifId: string) => void
  markAllNotificationsRead: () => void
  getUnreadCount: () => number
  getSLAAlerts: () => { ticket: Ticket, hoursElapsed: number, slaLimit: number, type: "response" | "resolution", isBreached: boolean }[]
  escalateTicket: (ticketId: string, reason?: string) => void
  autoEscalateOverdue: () => number

  // استعلامات
  getLinkedItems: (entityId: string) => {
    ticket?: Ticket
    workOrder?: WorkOrder
    safetyTasks: LinkedSafetyTask[]
    cleaningTasks: LinkedCleaningTask[]
    events: WorkflowEvent[]
  }
  getEventsByEntity: (entityId: string) => WorkflowEvent[]
}

const WorkflowContext = createContext<WorkflowContextType | null>(null)

const WO_STAGES: WOStatus[] = ["مفتوح", "قيد التشخيص", "مُسنَد", "قيد التنفيذ", "اختبار تشغيل", "بانتظار الإقفال", "مغلق"]

// تحديد تلقائي لنوع مهام السلامة والنظافة بناءً على التصنيف
const SAFETY_CATEGORIES: FaultCategory[] = ["إنذار حريق", "كهرباء", "مصاعد"]
const CLEANING_CATEGORIES: FaultCategory[] = ["سباكة"]

// Helper to persist work order changes to Supabase
async function persistWO(woId: string, updates: Record<string, unknown>) {
  try {
    // Try matching by id prefix (woId is typically first 8 chars of UUID)
    const { data } = await supabase.from("facility_work_orders").select("id").ilike("id", `${woId}%`).limit(1)
    if (data && data.length > 0) {
      await supabase.from("facility_work_orders").update({ ...updates, updated_at: new Date().toISOString() }).eq("id", data[0].id)
    }
  } catch (e) {
    console.warn("WO persist failed", e)
  }
}

async function persistTicket(formNumber: string, updates: Record<string, unknown>) {
  try {
    // Try by form_number first, then by id prefix
    const { data } = await supabase.from("facility_tickets")
      .select("id")
      .or(`form_number.eq.${formNumber},id.ilike.${formNumber}%`)
      .limit(1)
    if (data && data.length > 0) {
      await supabase.from("facility_tickets").update({ ...updates, updated_at: new Date().toISOString() }).eq("id", data[0].id)
    }
  } catch (e) {
    console.warn("Ticket persist failed", e)
  }
}

// Map a DB work order record back to local WorkOrder
function mapDbWO(w: any): WorkOrder {
  return {
    id: w.form_number || w.id?.slice(0, 8),
    ticketId: w.ticket_id || "",
    title: w.title,
    description: w.description || "",
    type: (w.type || "تصحيحية") as any,
    category: (w.category || "عام") as FaultCategory,
    priority: w.priority as TicketPriority,
    status: w.status as WOStatus,
    facility: w.facility || "",
    location: w.location_detail || "",
    slaLevel: (w.sla_level || "عادي") as any,
    slaResponseTime: w.sla_response_time || 24,
    slaResolutionTime: w.sla_resolution_time || 72,
    assignedTo: w.assigned_to || "",
    team: w.team || "",
    createdAt: w.created_at,
    startedAt: w.started_at,
    completedAt: w.completed_at,
    closedAt: w.closed_at,
    estimatedCost: w.estimated_cost || 0,
    actualCost: w.actual_cost || 0,
    materialsUsed: (w.materials_used as any[]) || [],
    safetyChecks: (w.safety_checks as any[]) || [],
    testResult: w.test_result,
    beforeNotes: w.before_notes,
    afterNotes: w.after_notes,
    rootCause: w.root_cause,
    correctiveAction: w.corrective_action,
    isRepeatFailure: w.is_repeat_failure || false,
    repeatCount: w.repeat_count || 0,
  }
}

function mapDbTicket(t: any): Ticket {
  return {
    id: t.form_number || t.id?.slice(0, 8),
    formNumber: t.form_number,
    title: t.title,
    description: t.description || "",
    source: t.source || "بلاغ إدارة",
    priority: t.priority as TicketPriority,
    status: t.status as TicketStatus,
    facility: t.facility || "",
    location: t.location_detail || "",
    category: (t.category || "عام") as FaultCategory,
    reportedBy: t.reported_by || "",
    reporterDepartment: t.reporter_department,
    reporterPhone: t.reporter_phone,
    reporterEmployeeId: t.reporter_employee_id,
    reportedAt: t.reported_at || t.created_at,
    impact: t.impact || "",
    impactScope: t.impact_scope as any,
    assignedTo: t.assigned_to,
    assignedTeam: t.assigned_team,
    workflowStep: t.workflow_step as any,
    escalationLevel: t.escalation_level,
    isEscalated: t.is_escalated,
    notes: t.notes,
  }
}

export function WorkflowProvider({ children }: { children: React.ReactNode }) {
  const [tickets, setTickets] = useState<Ticket[]>([])
  const [workOrders, setWorkOrders] = useState<WorkOrder[]>([])

  // Load tickets and work orders from Supabase on mount
  useEffect(() => {
    async function loadFromDB() {
      try {
        const [ticketsRes, woRes] = await Promise.all([
          supabase.from("facility_tickets").select("*").order("created_at", { ascending: false }),
          supabase.from("facility_work_orders").select("*").order("created_at", { ascending: false }),
        ])
        if (ticketsRes.data && ticketsRes.data.length > 0) {
          const dbTickets: Ticket[] = ticketsRes.data.map(mapDbTicket)
          setTickets(prev => [...dbTickets, ...prev.filter(p => !dbTickets.some(d => d.title === p.title))])
        }
        if (woRes.data && woRes.data.length > 0) {
          const dbWOs: WorkOrder[] = woRes.data.map(mapDbWO)
          setWorkOrders(prev => [...dbWOs, ...prev.filter(p => !dbWOs.some(d => d.title === p.title))])
        }
      } catch (e) {
        console.log("Using mock data as fallback", e)
      }
    }
    loadFromDB()
  }, [])
  const [safetyTasks, setSafetyTasks] = useState<LinkedSafetyTask[]>([
    {
      id: "سل-001", sourceTicketId: "TKT-005", sourceWOId: "WO-004",
      description: "فحص فوري لكاشف الدخان - غرفة الخوادم",
      facility: "المبنى الرئيسي", location: "غرفة الخوادم",
      severity: "حرج", status: "قيد المعالجة", createdAt: "2026-02-26T08:00:00",
      type: "فحص سلامة"
    },
    {
      id: "سل-002", sourceTicketId: "TKT-003", sourceWOId: "WO-003",
      description: "التأكد من سلامة الإضاءة في ممرات الطوارئ",
      facility: "المبنى الرئيسي", location: "الطابق الأول - الممر الرئيسي",
      severity: "متوسط", status: "مغلق", createdAt: "2026-02-24T15:00:00",
      type: "ملاحظة تفتيش"
    },
  ])
  const [cleaningTasks, setCleaningTasks] = useState<LinkedCleaningTask[]>([
    {
      id: "نظ-م-001", sourceTicketId: "TKT-001", sourceWOId: "WO-001",
      description: "تنظيف وتعقيم منطقة التسريب بعد الإصلاح",
      facility: "المبنى الرئيسي", area: "الطابق الثاني - دورة المياه",
      severity: "عاجل", status: "قيد المعالجة", createdAt: "2026-02-25T10:00:00",
      type: "تنظيف طارئ"
    },
  ])
  const [events, setEvents] = useState<WorkflowEvent[]>([
    { id: "حدث-001", timestamp: "2026-02-25T08:30:00", type: "إنشاء_بلاغ", sourceModule: "بلاغات", entityId: "TKT-001", description: "تم إنشاء بلاغ تسريب مياه", user: "أحمد الفهد" },
    { id: "حدث-002", timestamp: "2026-02-25T08:45:00", type: "تحويل_لأمر_عمل", sourceModule: "بلاغات", entityId: "TKT-001", description: "تم تحويل البلاغ إلى أمر عمل WO-001", user: "النظام" },
    { id: "حدث-003", timestamp: "2026-02-25T10:00:00", type: "إنشاء_مهمة_نظافة", sourceModule: "أوامر_عمل", entityId: "WO-001", description: "تم إنشاء مهمة نظافة مرتبطة - تنظيف منطقة التسريب", user: "النظام" },
    { id: "حدث-004", timestamp: "2026-02-26T07:50:00", type: "إنشاء_بلاغ", sourceModule: "بلاغات", entityId: "TKT-005", description: "تنبيه كاشف دخان - غرفة الخوادم", user: "نظام الإنذار" },
    { id: "حدث-005", timestamp: "2026-02-26T08:00:00", type: "إنشاء_مهمة_سلامة", sourceModule: "أوامر_عمل", entityId: "WO-004", description: "تم إنشاء مهمة سلامة مرتبطة - فحص كاشف الدخان", user: "النظام" },
  ])
  const [notifications, setNotifications] = useState<WorkflowNotification[]>([
    {
      id: "إش-001", timestamp: "2026-02-26T09:45:00", type: "تجاوز_SLA",
      severity: "critical", title: "تجاوز SLA استجابة",
      message: "البلاغ TKT-004 تجاوز مدة الاستجابة المحددة (24 ساعة) - الأولوية P3",
      entityId: "TKT-004", entityType: "بلاغ", read: false,
    },
    {
      id: "إش-002", timestamp: "2026-02-26T08:00:00", type: "تنبيه_SLA",
      severity: "warning", title: "تنبيه اقتراب SLA",
      message: "البلاغ TKT-007 اقترب من تجاوز مدة الاستجابة (4 ساعات) - الأولوية P2",
      entityId: "TKT-007", entityType: "بلاغ", read: false,
    },
    {
      id: "إش-003", timestamp: "2026-02-25T16:05:00", type: "تغيير_حالة",
      severity: "info", title: "تحويل بلاغ لمقاول",
      message: "تم تحويل البلاغ TKT-008 (المصعد رقم 2) لمقاول خارجي",
      entityId: "TKT-008", entityType: "بلاغ", read: true,
    },
  ])

  let eventCounter = events.length
  let notifCounter = notifications.length

  const addNotification = useCallback((notif: Omit<WorkflowNotification, "id" | "timestamp" | "read">) => {
    notifCounter++
    const newNotif: WorkflowNotification = {
      ...notif,
      id: `إش-${String(notifCounter).padStart(3, "0")}`,
      timestamp: new Date().toISOString(),
      read: false,
    }
    setNotifications(prev => [newNotif, ...prev])
    
    // عرض toast حسب الخطورة
    if (notif.severity === "critical") {
      toast.error(notif.title, { description: notif.message })
    } else if (notif.severity === "warning") {
      toast.warning(notif.title, { description: notif.message })
    } else {
      toast.info(notif.title, { description: notif.message })
    }
  }, [])

  const addEvent = useCallback((event: Omit<WorkflowEvent, "id" | "timestamp">) => {
    eventCounter++
    const newEvent: WorkflowEvent = {
      ...event,
      id: `حدث-${String(eventCounter).padStart(3, "0")}`,
      timestamp: new Date().toISOString(),
    }
    setEvents(prev => [newEvent, ...prev])
  }, [])

  const addTicket = useCallback((ticket: Ticket) => {
    setTickets(prev => [ticket, ...prev])
    // Persist to Supabase
    supabase.from("facility_tickets").insert({
      form_number: ticket.formNumber || ticket.id,
      title: ticket.title, description: ticket.description,
      source: ticket.source, priority: ticket.priority, status: ticket.status,
      facility: ticket.facility, location_detail: ticket.location,
      category: ticket.category, reported_by: ticket.reportedBy,
      reporter_department: ticket.reporterDepartment, reporter_phone: ticket.reporterPhone,
      reporter_employee_id: ticket.reporterEmployeeId,
      impact: ticket.impact, impact_scope: ticket.impactScope,
    }).then(({ error }) => { if (error) console.warn("Ticket insert failed", error) })
    addEvent({
      type: "إنشاء_بلاغ", sourceModule: "بلاغات", entityId: ticket.id,
      description: `تم إنشاء بلاغ: ${ticket.title}`, user: ticket.reportedBy,
    })
    addNotification({
      type: "إنشاء", severity: ticket.priority === "P1" ? "critical" : "info",
      title: `بلاغ جديد ${ticket.id}`,
      message: `${ticket.title} - الأولوية: ${ticket.priority}`,
      entityId: ticket.id, entityType: "بلاغ",
    })
    toast.success("تم إنشاء البلاغ بنجاح", { description: ticket.id })
  }, [addEvent, addNotification])

  const updateTicketStatus = useCallback((ticketId: string, status: TicketStatus) => {
    setTickets(prev => prev.map(t => t.id === ticketId ? { ...t, status } : t))
    // Persist status change
    persistTicket(ticketId, { status })
    addEvent({
      type: "تغيير_حالة", sourceModule: "بلاغات", entityId: ticketId,
      description: `تم تغيير حالة البلاغ إلى: ${status}`, user: "المستخدم الحالي",
    })
    const statusSeverity = status === "مغلق" ? "info" as const : "warning" as const
    addNotification({
      type: status === "مغلق" ? "إغلاق" : "تغيير_حالة",
      severity: statusSeverity,
      title: `تحديث حالة البلاغ ${ticketId}`,
      message: `تم تغيير الحالة إلى: ${status}`,
      entityId: ticketId, entityType: "بلاغ",
    })
  }, [addEvent, addNotification])

  const convertTicketToWO = useCallback((ticketId: string): WorkOrder | null => {
    const ticket = tickets.find(t => t.id === ticketId)
    if (!ticket) return null

    const woId = `WO-${String(workOrders.length + 1).padStart(3, "0")}`
    const newWO: WorkOrder = {
      id: woId,
      ticketId: ticket.id,
      title: ticket.title,
      description: ticket.description,
      type: ticket.priority === "P1" ? "طارئة" : "تصحيحية",
      category: ticket.category,
      priority: ticket.priority,
      status: "مفتوح",
      facility: ticket.facility,
      location: ticket.location,
      slaLevel: ticket.priority === "P1" ? "طوارئ" : ticket.priority === "P2" ? "مستعجل" : "عادي",
      slaResponseTime: ticket.priority === "P1" ? 1 : ticket.priority === "P2" ? 4 : 24,
      slaResolutionTime: ticket.priority === "P1" ? 4 : ticket.priority === "P2" ? 24 : 72,
      assignedTo: "لم يُحدد",
      team: "فريق الصيانة",
      createdAt: new Date().toISOString(),
      estimatedCost: 0, actualCost: 0,
      materialsUsed: [], safetyChecks: [],
      isRepeatFailure: false, repeatCount: 0,
    }

    setWorkOrders(prev => [newWO, ...prev])
    setTickets(prev => prev.map(t => t.id === ticketId ? { ...t, status: "محول لأمر عمل" as TicketStatus, relatedWO: woId } : t))
    // Persist new WO and ticket status
    supabase.from("facility_work_orders").insert({
      ticket_id: ticket.id, title: newWO.title, description: newWO.description,
      type: newWO.type, category: newWO.category, priority: newWO.priority,
      status: newWO.status, facility: newWO.facility, location_detail: newWO.location,
      sla_level: newWO.slaLevel, sla_response_time: newWO.slaResponseTime,
      sla_resolution_time: newWO.slaResolutionTime, assigned_to: newWO.assignedTo, team: newWO.team,
    }).then(({ error }) => { if (error) console.warn("WO insert failed", error) })
    persistTicket(ticketId, { status: "محول لأمر عمل" })

    addEvent({
      type: "تحويل_لأمر_عمل", sourceModule: "بلاغات", entityId: ticketId,
      description: `تم تحويل البلاغ ${ticketId} إلى أمر عمل ${woId}`, user: "المستخدم الحالي",
    })

    // إنشاء تلقائي لمهام سلامة إذا كان التصنيف يتطلب ذلك
    if (SAFETY_CATEGORIES.includes(ticket.category)) {
      const safetyId = `سل-${String(safetyTasks.length + 1).padStart(3, "0")}`
      const newSafety: LinkedSafetyTask = {
        id: safetyId, sourceTicketId: ticketId, sourceWOId: woId,
        description: `فحص سلامة مرتبط: ${ticket.title}`,
        facility: ticket.facility, location: ticket.location,
        severity: ticket.priority === "P1" ? "حرج" : "متوسط",
        status: "مفتوح", createdAt: new Date().toISOString(),
        type: "فحص سلامة",
      }
      setSafetyTasks(prev => [newSafety, ...prev])
      addEvent({
        type: "إنشاء_مهمة_سلامة", sourceModule: "أوامر_عمل", entityId: woId,
        description: `تم إنشاء مهمة سلامة تلقائية: ${safetyId}`, user: "النظام",
      })
      toast.info("تم إنشاء مهمة سلامة مرتبطة تلقائياً")
    }

    // إنشاء تلقائي لمهام نظافة إذا كان التصنيف يتطلب ذلك
    if (CLEANING_CATEGORIES.includes(ticket.category)) {
      const cleanId = `نظ-م-${String(cleaningTasks.length + 1).padStart(3, "0")}`
      const newClean: LinkedCleaningTask = {
        id: cleanId, sourceTicketId: ticketId, sourceWOId: woId,
        description: `تنظيف وتعقيم بعد الإصلاح: ${ticket.title}`,
        facility: ticket.facility, area: ticket.location,
        severity: ticket.priority === "P1" ? "عاجل" : "عادي",
        status: "جديد", createdAt: new Date().toISOString(),
        type: "تنظيف طارئ",
      }
      setCleaningTasks(prev => [newClean, ...prev])
      addEvent({
        type: "إنشاء_مهمة_نظافة", sourceModule: "أوامر_عمل", entityId: woId,
        description: `تم إنشاء مهمة نظافة تلقائية: ${cleanId}`, user: "النظام",
      })
      toast.info("تم إنشاء مهمة نظافة مرتبطة تلقائياً")
    }

    toast.success("تم تحويل البلاغ لأمر عمل", { description: woId })
    return newWO
  }, [tickets, workOrders, safetyTasks, cleaningTasks, addEvent])

  const convertTicketToContractor = useCallback((ticketId: string) => {
    setTickets(prev => prev.map(t => t.id === ticketId ? { ...t, status: "محول لمقاول" as TicketStatus } : t))
    persistTicket(ticketId, { status: "محول لمقاول" })
    addEvent({
      type: "تحويل_لمقاول", sourceModule: "بلاغات", entityId: ticketId,
      description: `تم تحويل البلاغ ${ticketId} لمقاول خارجي`, user: "المستخدم الحالي",
    })
    toast.success("تم تحويل البلاغ لمقاول")
  }, [addEvent])

  const addWorkOrder = useCallback((wo: WorkOrder) => {
    setWorkOrders(prev => [wo, ...prev])
    // Persist new WO
    supabase.from("facility_work_orders").insert({
      title: wo.title, description: wo.description, type: wo.type,
      category: wo.category, priority: wo.priority, status: wo.status,
      facility: wo.facility, location_detail: wo.location,
      assigned_to: wo.assignedTo, team: wo.team,
      estimated_cost: wo.estimatedCost, actual_cost: wo.actualCost,
    }).then(({ error }) => { if (error) console.warn("WO insert failed", error) })
    addEvent({
      type: "إنشاء_بلاغ", sourceModule: "أوامر_عمل", entityId: wo.id,
      description: `تم إنشاء أمر عمل: ${wo.title}`, user: "المستخدم الحالي",
    })
  }, [addEvent])

  const advanceWO = useCallback((woId: string) => {
    setWorkOrders(prev => prev.map(w => {
      if (w.id !== woId) return w
      const idx = WO_STAGES.indexOf(w.status)
      if (idx < WO_STAGES.length - 1) {
        const newStatus = WO_STAGES[idx + 1]
        const updates: Record<string, unknown> = { status: newStatus }

        // عند إغلاق أمر العمل، أغلق البلاغ المرتبط تلقائياً + خصم المواد من المخزون
        if (newStatus === "مغلق") {
          if (w.ticketId) {
            setTickets(prev => prev.map(t => t.id === w.ticketId ? { ...t, status: "مغلق" as TicketStatus } : t))
            persistTicket(w.ticketId, { status: "مغلق" })
            addEvent({
              type: "إغلاق", sourceModule: "أوامر_عمل", entityId: w.ticketId,
              description: `تم إغلاق البلاغ ${w.ticketId} تلقائياً بإغلاق أمر العمل ${woId}`, user: "النظام",
            })
          }
          updates.closed_at = new Date().toISOString()

          // Auto-deduct materials from inventory
          if (w.materialsUsed && Array.isArray(w.materialsUsed) && w.materialsUsed.length > 0) {
            deductMaterialsFromInventory(w.materialsUsed, w.title || woId, "facility_work_order")
          }
        }
        if (newStatus === "قيد التنفيذ" && !w.startedAt) {
          updates.started_at = new Date().toISOString()
        }

        // Persist WO status change
        persistWO(woId, updates)

        return { ...w, status: newStatus, ...(newStatus === "قيد التنفيذ" && !w.startedAt ? { startedAt: new Date().toISOString() } : {}), ...(newStatus === "مغلق" ? { closedAt: new Date().toISOString() } : {}) }
      }
      return w
    }))
    const wo = workOrders.find(w => w.id === woId)
    if (wo) {
      const nextIdx = WO_STAGES.indexOf(wo.status) + 1
      if (nextIdx < WO_STAGES.length) {
        addEvent({
          type: "تغيير_حالة", sourceModule: "أوامر_عمل", entityId: woId,
          description: `تم نقل أمر العمل إلى: ${WO_STAGES[nextIdx]}`, user: "المستخدم الحالي",
        })
        toast.success(`تم نقل أمر العمل إلى: ${WO_STAGES[nextIdx]}`)
      }
    }
  }, [workOrders, addEvent])

  const revertWO = useCallback((woId: string) => {
    const wo = workOrders.find(w => w.id === woId)
    setWorkOrders(prev => prev.map(w => {
      if (w.id !== woId) return w
      const idx = WO_STAGES.indexOf(w.status)
      if (idx > 0) {
        const newStatus = WO_STAGES[idx - 1]
        persistWO(woId, { status: newStatus })
        return { ...w, status: newStatus }
      }
      return w
    }))
    if (wo) {
      const prevIdx = WO_STAGES.indexOf(wo.status) - 1
      if (prevIdx >= 0) {
        addEvent({
          type: "تغيير_حالة", sourceModule: "أوامر_عمل", entityId: woId,
          description: `تم إرجاع أمر العمل إلى: ${WO_STAGES[prevIdx]}`, user: "المستخدم الحالي",
        })
        toast.info(`تم إرجاع أمر العمل إلى: ${WO_STAGES[prevIdx]}`)
      }
    }
  }, [workOrders, addEvent])

  const updateWorkOrder = useCallback((woId: string, updates: Partial<WorkOrder>) => {
    setWorkOrders(prev => prev.map(w => w.id === woId ? { ...w, ...updates } : w))
    // Persist relevant fields
    const dbUpdates: Record<string, unknown> = {}
    if (updates.status) dbUpdates.status = updates.status
    if (updates.assignedTo) dbUpdates.assigned_to = updates.assignedTo
    if (updates.team) dbUpdates.team = updates.team
    if (updates.estimatedCost !== undefined) dbUpdates.estimated_cost = updates.estimatedCost
    if (updates.actualCost !== undefined) dbUpdates.actual_cost = updates.actualCost
    if (updates.rootCause) dbUpdates.root_cause = updates.rootCause
    if (updates.correctiveAction) dbUpdates.corrective_action = updates.correctiveAction
    if (updates.testResult) dbUpdates.test_result = updates.testResult
    if (updates.beforeNotes) dbUpdates.before_notes = updates.beforeNotes
    if (updates.afterNotes) dbUpdates.after_notes = updates.afterNotes
    if (updates.materialsUsed) dbUpdates.materials_used = updates.materialsUsed
    if (updates.safetyChecks) dbUpdates.safety_checks = updates.safetyChecks
    if (Object.keys(dbUpdates).length > 0) persistWO(woId, dbUpdates)
  }, [])

  const createSafetyTaskFromTicket = useCallback((ticketId: string, description: string) => {
    const ticket = tickets.find(t => t.id === ticketId)
    if (!ticket) return
    const id = `سل-${String(safetyTasks.length + 1).padStart(3, "0")}`
    const task: LinkedSafetyTask = {
      id, sourceTicketId: ticketId, description, facility: ticket.facility,
      location: ticket.location, severity: ticket.priority === "P1" ? "حرج" : "متوسط",
      status: "مفتوح", createdAt: new Date().toISOString(), type: "فحص سلامة",
    }
    setSafetyTasks(prev => [task, ...prev])
    addEvent({ type: "إنشاء_مهمة_سلامة", sourceModule: "بلاغات", entityId: ticketId, description: `تم إنشاء مهمة سلامة: ${id}`, user: "المستخدم الحالي" })
    toast.success("تم إنشاء مهمة سلامة مرتبطة")
  }, [tickets, safetyTasks, addEvent])

  const createSafetyTaskFromWO = useCallback((woId: string, description: string) => {
    const wo = workOrders.find(w => w.id === woId)
    if (!wo) return
    const id = `سل-${String(safetyTasks.length + 1).padStart(3, "0")}`
    const task: LinkedSafetyTask = {
      id, sourceWOId: woId, sourceTicketId: wo.ticketId || undefined, description,
      facility: wo.facility, location: wo.location, severity: wo.priority === "P1" ? "حرج" : "متوسط",
      status: "مفتوح", createdAt: new Date().toISOString(), type: "إجراء تصحيحي",
    }
    setSafetyTasks(prev => [task, ...prev])
    addEvent({ type: "إنشاء_مهمة_سلامة", sourceModule: "أوامر_عمل", entityId: woId, description: `تم إنشاء مهمة سلامة: ${id}`, user: "المستخدم الحالي" })
    toast.success("تم إنشاء مهمة سلامة مرتبطة")
  }, [workOrders, safetyTasks, addEvent])

  const createCleaningTaskFromTicket = useCallback((ticketId: string, description: string) => {
    const ticket = tickets.find(t => t.id === ticketId)
    if (!ticket) return
    const id = `نظ-م-${String(cleaningTasks.length + 1).padStart(3, "0")}`
    const task: LinkedCleaningTask = {
      id, sourceTicketId: ticketId, description, facility: ticket.facility,
      area: ticket.location, severity: ticket.priority === "P1" ? "عاجل" : "عادي",
      status: "جديد", createdAt: new Date().toISOString(), type: "تنظيف طارئ",
    }
    setCleaningTasks(prev => [task, ...prev])
    addEvent({ type: "إنشاء_مهمة_نظافة", sourceModule: "بلاغات", entityId: ticketId, description: `تم إنشاء مهمة نظافة: ${id}`, user: "المستخدم الحالي" })
    toast.success("تم إنشاء مهمة نظافة مرتبطة")
  }, [tickets, cleaningTasks, addEvent])

  const createCleaningTaskFromWO = useCallback((woId: string, description: string) => {
    const wo = workOrders.find(w => w.id === woId)
    if (!wo) return
    const id = `نظ-م-${String(cleaningTasks.length + 1).padStart(3, "0")}`
    const task: LinkedCleaningTask = {
      id, sourceWOId: woId, sourceTicketId: wo.ticketId || undefined, description,
      facility: wo.facility, area: wo.location, severity: wo.priority === "P1" ? "عاجل" : "عادي",
      status: "جديد", createdAt: new Date().toISOString(), type: "تنظيف طارئ",
    }
    setCleaningTasks(prev => [task, ...prev])
    addEvent({ type: "إنشاء_مهمة_نظافة", sourceModule: "أوامر_عمل", entityId: woId, description: `تم إنشاء مهمة نظافة: ${id}`, user: "المستخدم الحالي" })
    toast.success("تم إنشاء مهمة نظافة مرتبطة")
  }, [workOrders, cleaningTasks, addEvent])

  const updateSafetyTaskStatus = useCallback((taskId: string, status: LinkedSafetyTask["status"]) => {
    setSafetyTasks(prev => prev.map(t => t.id === taskId ? { ...t, status } : t))
  }, [])

  const updateCleaningTaskStatus = useCallback((taskId: string, status: LinkedCleaningTask["status"]) => {
    setCleaningTasks(prev => prev.map(t => t.id === taskId ? { ...t, status } : t))
  }, [])

  const getLinkedItems = useCallback((entityId: string) => {
    const ticket = tickets.find(t => t.id === entityId)
    const workOrder = workOrders.find(w => w.id === entityId || w.ticketId === entityId)
    const relatedSafety = safetyTasks.filter(s => s.sourceTicketId === entityId || s.sourceWOId === entityId)
    const relatedCleaning = cleaningTasks.filter(c => c.sourceTicketId === entityId || c.sourceWOId === entityId)
    const relatedEvents = events.filter(e => e.entityId === entityId)
    return { ticket, workOrder, safetyTasks: relatedSafety, cleaningTasks: relatedCleaning, events: relatedEvents }
  }, [tickets, workOrders, safetyTasks, cleaningTasks, events])

  const getEventsByEntity = useCallback((entityId: string) => {
    return events.filter(e => e.entityId === entityId)
  }, [events])

  // إدارة الإشعارات
  const markNotificationRead = useCallback((notifId: string) => {
    setNotifications(prev => prev.map(n => n.id === notifId ? { ...n, read: true } : n))
  }, [])

  const markAllNotificationsRead = useCallback(() => {
    setNotifications(prev => prev.map(n => ({ ...n, read: true })))
  }, [])

  const getUnreadCount = useCallback(() => {
    return notifications.filter(n => !n.read).length
  }, [notifications])

  // حساب تنبيهات SLA
  const getSLAAlerts = useCallback(() => {
    const now = new Date()
    return tickets
      .filter(t => t.status !== "مغلق")
      .map(t => {
        const reportedAt = new Date(t.reportedAt)
        const hoursElapsed = (now.getTime() - reportedAt.getTime()) / (1000 * 60 * 60)
        const slaLimits = SLA_LIMITS[t.priority]
        
        // تحقق من SLA الاستجابة (للبلاغات الجديدة)
        if (t.status === "جديد" || t.status === "قيد التشخيص") {
          const isBreached = hoursElapsed > slaLimits.response
          const isWarning = hoursElapsed > slaLimits.response * 0.75
          if (isBreached || isWarning) {
            return { ticket: t, hoursElapsed: Math.round(hoursElapsed * 10) / 10, slaLimit: slaLimits.response, type: "response" as const, isBreached }
          }
        }
        
        // تحقق من SLA الحل (للبلاغات المحولة)
        if (t.status === "محول لأمر عمل" || t.status === "محول لمقاول") {
          const isBreached = hoursElapsed > slaLimits.resolution
          const isWarning = hoursElapsed > slaLimits.resolution * 0.75
          if (isBreached || isWarning) {
            return { ticket: t, hoursElapsed: Math.round(hoursElapsed * 10) / 10, slaLimit: slaLimits.resolution, type: "resolution" as const, isBreached }
          }
        }
        
        return null
      })
      .filter(Boolean) as { ticket: Ticket, hoursElapsed: number, slaLimit: number, type: "response" | "resolution", isBreached: boolean }[]
  }, [tickets])

  // مستويات التصعيد
  const ESCALATION_LEVELS = [
    { level: 0, title: "عادي", responsible: "فني الصيانة" },
    { level: 1, title: "مشرف", responsible: "مشرف تشغيل المرافق" },
    { level: 2, title: "مدير", responsible: "مدير إدارة المرافق" },
    { level: 3, title: "مدير عام", responsible: "المدير العام" },
  ]

  const escalateTicket = useCallback((ticketId: string, reason?: string) => {
    const ticket = tickets.find(t => t.id === ticketId)
    if (!ticket || ticket.status === "مغلق") return

    const currentLevel = ticket.escalationLevel ?? 0
    if (currentLevel >= 3) return // أعلى مستوى

    const nextLevel = currentLevel + 1
    const escalationTarget = ESCALATION_LEVELS[nextLevel]

    setTickets(prev => prev.map(t => t.id === ticketId ? {
      ...t,
      escalationLevel: nextLevel,
      escalatedAt: new Date().toISOString(),
      escalatedTo: escalationTarget.responsible,
      escalationReason: reason || `تجاوز مدة SLA - تصعيد تلقائي للمستوى ${nextLevel}`,
      isEscalated: true,
    } : t))

    addEvent({
      type: "تصعيد", sourceModule: "بلاغات", entityId: ticketId,
      description: `تم تصعيد البلاغ ${ticketId} إلى ${escalationTarget.responsible} (المستوى ${nextLevel})`,
      user: "النظام",
    })

    addNotification({
      type: "تصعيد",
      severity: nextLevel >= 2 ? "critical" : "warning",
      title: `تصعيد بلاغ إلى ${escalationTarget.title}`,
      message: `تم تصعيد البلاغ ${ticketId} (${ticket.title}) إلى ${escalationTarget.responsible}. السبب: ${reason || "تجاوز SLA"}`,
      entityId: ticketId, entityType: "بلاغ",
    })
  }, [tickets, addEvent, addNotification])

  // تصعيد تلقائي لجميع البلاغات المتجاوزة
  const autoEscalateOverdue = useCallback(() => {
    const now = new Date()
    let escalatedCount = 0

    tickets.forEach(t => {
      if (t.status === "مغلق") return
      const hoursElapsed = (now.getTime() - new Date(t.reportedAt).getTime()) / (1000 * 60 * 60)
      const limits = SLA_LIMITS[t.priority]
      const currentLevel = t.escalationLevel ?? 0

      // تصعيد إذا تجاوز مدة التصعيد ولم يصل للحد الأقصى
      if (hoursElapsed > limits.escalation && currentLevel < 3) {
        // تصعيد تدريجي حسب مضاعفات مدة التصعيد
        const expectedLevel = Math.min(3, Math.floor(hoursElapsed / limits.escalation))
        if (expectedLevel > currentLevel) {
          escalateTicket(t.id, `تصعيد تلقائي - تجاوز ${Math.round(hoursElapsed)}س من أصل ${limits.escalation}س`)
          escalatedCount++
        }
      }
    })

    if (escalatedCount > 0) {
      toast.warning(`تم تصعيد ${escalatedCount} بلاغ(ات) متأخرة تلقائياً`)
    }

    return escalatedCount
  }, [tickets, escalateTicket])

  const value = useMemo(() => ({
    tickets, workOrders, safetyTasks, cleaningTasks, events, notifications,
    addTicket, updateTicketStatus, convertTicketToWO, convertTicketToContractor,
    addWorkOrder, advanceWO, revertWO, updateWorkOrder,
    createSafetyTaskFromTicket, createSafetyTaskFromWO,
    createCleaningTaskFromTicket, createCleaningTaskFromWO,
    updateSafetyTaskStatus, updateCleaningTaskStatus,
    markNotificationRead, markAllNotificationsRead, getUnreadCount, getSLAAlerts,
    escalateTicket, autoEscalateOverdue,
    getLinkedItems, getEventsByEntity,
  }), [tickets, workOrders, safetyTasks, cleaningTasks, events, notifications, addTicket, updateTicketStatus, convertTicketToWO, convertTicketToContractor, addWorkOrder, advanceWO, revertWO, updateWorkOrder, createSafetyTaskFromTicket, createSafetyTaskFromWO, createCleaningTaskFromTicket, createCleaningTaskFromWO, updateSafetyTaskStatus, updateCleaningTaskStatus, markNotificationRead, markAllNotificationsRead, getUnreadCount, getSLAAlerts, escalateTicket, autoEscalateOverdue, getLinkedItems, getEventsByEntity])

  return <WorkflowContext.Provider value={value}>{children}</WorkflowContext.Provider>
}

export function useWorkflow() {
  const ctx = useContext(WorkflowContext)
  if (!ctx) throw new Error("useWorkflow must be used within WorkflowProvider")
  return ctx
}
