// cache-bust
import { useState, useMemo, useCallback } from "react"
import { Layout } from "@/components/Layout"
import { StatCard } from "@/components/StatCard"
import { Card, CardContent, CardHeader, CardTitle } from "@/components/ui/card"
import { Badge } from "@/components/ui/badge"
import { Button } from "@/components/ui/button"
import { Input } from "@/components/ui/input"
import { Label } from "@/components/ui/label"
import { Textarea } from "@/components/ui/textarea"
import { Table, TableBody, TableCell, TableHead, TableHeader, TableRow } from "@/components/ui/table"
import { Tabs, TabsContent, TabsList, TabsTrigger } from "@/components/ui/tabs"
import { FormTabs } from "@/components/ui/form-tabs"
import { Dialog, DialogContent, DialogHeader, DialogTitle, DialogFooter, DialogDescription } from "@/components/ui/dialog"
import { Select, SelectContent, SelectItem, SelectTrigger, SelectValue } from "@/components/ui/select"
import { Sheet, SheetContent, SheetHeader, SheetTitle } from "@/components/ui/sheet"
import { Separator } from "@/components/ui/separator"
import { Progress } from "@/components/ui/progress"
import { Skeleton } from "@/components/ui/skeleton"
import { ScrollArea } from "@/components/ui/scroll-area"
import { useNavigate } from "react-router-dom"
import { cn } from "@/lib/utils"
import { toast } from "@/components/ui/sonner"
import { ConfirmDialog } from "@/components/ConfirmDialog"
import { RowActionsMenu } from "@/components/RowActionsMenu"
import { useAuditLog, type AuditLogEntry } from "@/hooks/useAuditLog"
import { supabase } from "@/integrations/supabase/client"
import { useITTickets, useCreateITTicket, useUpdateITTicket, useDeleteITTicket, type ITTicket } from "@/hooks/useITTicketsData"
import { useITEquipment, type ITEquipmentItem } from "@/hooks/useITEquipmentData"
import {
  Search, Plus, TicketCheck, AlertCircle, Loader2, MessageSquare,
  CheckCircle2, XCircle, Zap, Shield, Clock, Activity,
  Headphones, Laptop, Wifi, Server, HardDrive, Send, FileText, Tag,
  Brain, Sparkles, Timer, Target, BarChart3, TrendingUp,
  ArrowRightLeft, UserCheck, Pencil, Eye, User, Building2, Calendar,
  Filter, RefreshCw, ChevronRight, AlertTriangle, Paperclip, Trash2, Download, Image,
  Star, Lock, MessageCircle, Upload, Phone, Printer, FileSpreadsheet, CalendarRange,
  Wrench, DollarSign, Package, ExternalLink, PlusCircle, ClipboardCheck, Lightbulb} from "lucide-react"
import ReactMarkdown from "react-markdown"
// ─── Constants ───
const priorities = ["حرجة", "عالية", "متوسطة", "منخفضة"]
const statuses = ["جديدة", "مفتوحة", "قيد التنفيذ", "بانتظار الرد", "تم الحل", "مغلقة"]
const categoryList = ["أجهزة", "شبكات", "برمجيات", "حسابات", "بريد إلكتروني", "طابعات", "أمن معلومات", "أخرى"]
const departments = ["المالية", "الحسابات", "الموارد البشرية", "التسويق", "تقنية المعلومات", "الإدارة العامة", "التشغيل", "الأكاديمية"]
const technicians = [
  { name: "خالد العتيبي", team: "فريق الدعم الميداني", specialty: "أجهزة" },
  { name: "محمد الشهري", team: "فريق البرمجيات", specialty: "برمجيات" },
  { name: "عبدالله الحربي", team: "فريق الشبكات", specialty: "شبكات" },
  { name: "فيصل الزهراني", team: "فريق الأمن", specialty: "أمن معلومات" },
  { name: "سلطان المالكي", team: "فريق الدعم الميداني", specialty: "طابعات" },
]

const slaByPriority: Record<string, { response: number; resolution: number }> = {
  "حرجة": { response: 0.5, resolution: 4 },
  "عالية": { response: 2, resolution: 8 },
  "متوسطة": { response: 4, resolution: 24 },
  "منخفضة": { response: 8, resolution: 48 },
}

const priorityColors: Record<string, string> = {
  "حرجة": "bg-destructive/15 text-destructive border-destructive/30",
  "عالية": "bg-warning/15 text-warning border-warning/30",
  "متوسطة": "bg-info/15 text-info border-info/30",
  "منخفضة": "bg-muted text-muted-foreground border-border",
}

const statusColors: Record<string, string> = {
  "جديدة": "bg-info/15 text-info",
  "مفتوحة": "bg-destructive/15 text-destructive",
  "قيد التنفيذ": "bg-warning/15 text-warning",
  "بانتظار الرد": "bg-accent text-accent-foreground",
  "تم الحل": "bg-success/15 text-success",
  "مغلقة": "bg-muted text-muted-foreground",
}

const statusTabs = [
  { key: "all", label: "الكل", icon: TicketCheck },
  { key: "جديدة", label: "جديدة", icon: AlertCircle },
  { key: "مفتوحة", label: "مفتوحة", icon: Zap },
  { key: "قيد التنفيذ", label: "قيد التنفيذ", icon: Loader2 },
  { key: "بانتظار الرد", label: "بانتظار الرد", icon: MessageSquare },
  { key: "تم الحل", label: "تم الحل", icon: CheckCircle2 },
  { key: "مغلقة", label: "مغلقة", icon: XCircle },
]

const catIcons: Record<string, React.ElementType> = {
  "أجهزة": Laptop, "شبكات": Wifi, "برمجيات": Server, "حسابات": HardDrive,
  "بريد إلكتروني": Send, "طابعات": FileText, "أمن معلومات": Shield, "أخرى": Tag,
}

function timeAgo(d: string) {
  const diff = Date.now() - new Date(d).getTime()
  const hours = Math.floor(diff / 3600000)


  if (hours < 1) return "أقل من ساعة"
  if (hours < 24) return `${hours} ساعة`
  return `${Math.floor(hours / 24)} يوم`
}

function formatDateTime(d: string) {
  return new Date(d).toLocaleDateString("ar-SA", { year: "numeric", month: "short", day: "numeric", hour: "2-digit", minute: "2-digit" })
}

function isSlaBreached(ticket: ITTicket): boolean {
  if (["تم الحل", "مغلقة"].includes(ticket.status)) return false
  const sla = slaByPriority[ticket.priority] || slaByPriority["متوسطة"]
  const deadline = new Date(new Date(ticket.createdAt).getTime() + sla.resolution * 3600000)
  return new Date() > deadline
}

function generateTicketNumber(tickets: ITTicket[]): string {
  const year = new Date().getFullYear()
  const maxNum = tickets
    .map(t => parseInt(t.ticketNumber.split("-").pop() || "0"))
    .reduce((a, b) => Math.max(a, b), 0)
  return `IT-${year}-${String(maxNum + 1).padStart(3, "0")}`
}

// ─── Main Component ───
export default function ITOpenTickets() {
  const navigate = useNavigate()
  const { data: tickets = [], isLoading } = useITTickets()
  const { data: equipmentList = [] } = useITEquipment()
  const createMutation = useCreateITTicket()
  const updateMutation = useUpdateITTicket()
  const deleteMutation = useDeleteITTicket()
  const { log: logAudit, fetchLogs } = useAuditLog()

  // Filters
  const [search, setSearch] = useState("")
  const [activeTab, setActiveTab] = useState("all")
  const [filterPriority, setFilterPriority] = useState("all")
  const [filterCategory, setFilterCategory] = useState("all")
  const [filterDepartment, setFilterDepartment] = useState("all")
  const [filterAssignee, setFilterAssignee] = useState("all")
  const [showFilters, setShowFilters] = useState(false)

  // Dialogs
  const [showCreate, setShowCreate] = useState(false)
  const [detailTicket, setDetailTicket] = useState<ITTicket | null>(null)
  const [editTicket, setEditTicket] = useState<ITTicket | null>(null)
  const [deleteConfirm, setDeleteConfirm] = useState<string | null>(null)
  const [statusChangeTicket, setStatusChangeTicket] = useState<ITTicket | null>(null)
  const [assigneeChangeTicket, setAssigneeChangeTicket] = useState<ITTicket | null>(null)

  // New dialogs
  const [repliesTicket, setRepliesTicket] = useState<ITTicket | null>(null)
  const [attachmentsTicket, setAttachmentsTicket] = useState<ITTicket | null>(null)
  const [closeTicket, setCloseTicket] = useState<ITTicket | null>(null)
  const [rateTicket, setRateTicket] = useState<ITTicket | null>(null)

  // Replies state
  const [replies, setReplies] = useState<any[]>([])
  const [repliesLoading, setRepliesLoading] = useState(false)
  const [replyText, setReplyText] = useState("")
  const [replySender, setReplySender] = useState("")
  const [replySenderRole, setReplySenderRole] = useState("فني")
  const [replyInternal, setReplyInternal] = useState(false)
  const [aiReplyLoading, setAiReplyLoading] = useState(false)
  const [replyDeleting, setReplyDeleting] = useState<string | null>(null)
  const [replyAttachFile, setReplyAttachFile] = useState<File | null>(null)
  const [replyAttachPreview, setReplyAttachPreview] = useState<string | null>(null)

  // Ticket attachments state
  const [ticketAttachments, setTicketAttachments] = useState<any[]>([])
  const [ticketAttLoading, setTicketAttLoading] = useState(false)
  const [attFileName, setAttFileName] = useState("")

  // Close ticket state
  const [closureReason, setClosureReason] = useState("")
  const [closureNotes, setClosureNotes] = useState("")

  // Rating state
  const [rating, setRating] = useState(0)
  const [qualityRating, setQualityRating] = useState(0)
  const [timeRating, setTimeRating] = useState(0)
  const [cooperationRating, setCooperationRating] = useState(0)
  const [ratingFeedback, setRatingFeedback] = useState("")
  const [existingRating, setExistingRating] = useState<any>(null)

  // Detail panel loaded data
  const [detailReplies, setDetailReplies] = useState<any[]>([])
  const [detailAttachments, setDetailAttachments] = useState<any[]>([])
  const [detailRating, setDetailRating] = useState<any>(null)
  const [detailStatusHistory, setDetailStatusHistory] = useState<AuditLogEntry[]>([])

  // Date range filter
  const [dateFrom, setDateFrom] = useState("")
  const [dateTo, setDateTo] = useState("")

  // Create form
  const [newTitle, setNewTitle] = useState("")
  const [newDesc, setNewDesc] = useState("")
  const [newRequester, setNewRequester] = useState("")
  const [newPhone, setNewPhone] = useState("")
  const [newDept, setNewDept] = useState("")
  const [newPriority, setNewPriority] = useState("متوسطة")
  const [newCategory, setNewCategory] = useState("")
  const [newAssignee, setNewAssignee] = useState("")
  const [newEquipmentId, setNewEquipmentId] = useState("")

  // Attachments
  const [attachments, setAttachments] = useState<{ name: string; file: File; preview?: string }[]>([])
  const [attachmentName, setAttachmentName] = useState("")
  const [createFormTab, setCreateFormTab] = useState("basic")
  const [editFormTab, setEditFormTab] = useState("basic")
  const [techFormTab, setTechFormTab] = useState("diagnosis")

  // AI
  const [aiOpen, setAiOpen] = useState(false)
  const [aiPrompt, setAiPrompt] = useState("")
  const [aiResult, setAiResult] = useState("")
  const [aiLoading, setAiLoading] = useState(false)
  const [aiDescLoading, setAiDescLoading] = useState(false)

  // ─── Technician Report State ───
  const [techReportTicket, setTechReportTicket] = useState<ITTicket | null>(null)
  const [techReport, setTechReport] = useState<any>(null)
  const [techReportLoading, setTechReportLoading] = useState(false)
  const [techDiagnosis, setTechDiagnosis] = useState("")
  const [techSolutionDesc, setTechSolutionDesc] = useState("")
  const [techSolutionType, setTechSolutionType] = useState<"internal" | "external">("internal")
  const [techExternalVendor, setTechExternalVendor] = useState("")
  const [techExternalRef, setTechExternalRef] = useState("")
  const [techSpareParts, setTechSpareParts] = useState<{ name: string; qty: number; unitCost: number }[]>([])
  const [techNewPartName, setTechNewPartName] = useState("")
  const [techNewPartQty, setTechNewPartQty] = useState(1)
  const [techNewPartCost, setTechNewPartCost] = useState(0)
  const [techLaborHours, setTechLaborHours] = useState(0)
  const [techRootCause, setTechRootCause] = useState("")
  const [techPreventive, setTechPreventive] = useState("")
  const [techAiLoading, setTechAiLoading] = useState(false)
  const [techAttachments, setTechAttachments] = useState<File[]>([])
  const [techExistingAttachments, setTechExistingAttachments] = useState<string[]>([])
  const [detailTechReport, setDetailTechReport] = useState<any>(null)

  // Filtered tickets
  const filtered = useMemo(() => {
    return tickets.filter(t => {
      if (activeTab !== "all" && t.status !== activeTab) return false
      if (filterPriority !== "all" && t.priority !== filterPriority) return false
      if (filterCategory !== "all" && t.category !== filterCategory) return false
      if (filterDepartment !== "all" && t.department !== filterDepartment) return false
      if (filterAssignee !== "all" && t.assignee !== filterAssignee) return false
      if (dateFrom && new Date(t.createdAt) < new Date(dateFrom)) return false
      if (dateTo && new Date(t.createdAt) > new Date(dateTo + "T23:59:59")) return false
      if (search) {
        const s = search.toLowerCase()


        return (t.title?.toLowerCase().includes(s) || t.ticketNumber?.toLowerCase().includes(s) || t.requester?.toLowerCase().includes(s) || t.description?.toLowerCase().includes(s))
      }
      return true
    })
  }, [tickets, activeTab, filterPriority, filterCategory, filterDepartment, filterAssignee, search, dateFrom, dateTo])

  // Stats
  const stats = useMemo(() => {
    const open = tickets.filter(t => ["جديدة", "مفتوحة"].includes(t.status)).length
    const inProgress = tickets.filter(t => ["قيد التنفيذ", "بانتظار الرد"].includes(t.status)).length
    const resolved = tickets.filter(t => ["تم الحل", "مغلقة"].includes(t.status)).length
    const breached = tickets.filter(t => isSlaBreached(t)).length
    const critical = tickets.filter(t => t.priority === "حرجة" && !["تم الحل", "مغلقة"].includes(t.status)).length
    return { total: tickets.length, open, inProgress, resolved, breached, critical }
  }, [tickets])

  const activeFiltersCount = [filterPriority, filterCategory, filterDepartment, filterAssignee].filter(f => f !== "all").length + (dateFrom ? 1 : 0) + (dateTo ? 1 : 0)

  const countByStatus = (status: string) => tickets.filter(t => status === "all" ? true : t.status === status).length

  // Handlers
  const resetCreateForm = () => {
    setNewTitle(""); setNewDesc(""); setNewRequester(""); setNewPhone("")
    setNewDept(""); setNewPriority("متوسطة"); setNewCategory(""); setNewAssignee("")
    setNewEquipmentId("")
    setAttachments([]); setAttachmentName("")
  }

  const handleAddAttachment = () => {
    const input = document.createElement("input")
    input.type = "file"
    input.accept = "image/*,.pdf,.doc,.docx,.xls,.xlsx,.txt"
    input.onchange = (e: any) => {
      const file = e.target.files?.[0]
      if (!file) return
      const name = attachmentName.trim() || file.name
      let preview: string | undefined
      if (file.type.startsWith("image/")) {
        preview = URL.createObjectURL(file)
      }
      setAttachments(prev => [...prev, { name, file, preview }])
      setAttachmentName("")
    }
    input.click()
  }

  const removeAttachment = (index: number) => {
    setAttachments(prev => {
      const item = prev[index]
      if (item.preview) URL.revokeObjectURL(item.preview)
      return prev.filter((_, i) => i !== index)
    })
  }

  const handleCreate = () => {
    if (!newTitle.trim() || !newRequester.trim() || !newCategory) {
      toast.error("يرجى تعبئة الحقول المطلوبة: العنوان، مقدم الطلب، التصنيف")
      return
    }
    const sla = slaByPriority[newPriority] || slaByPriority["متوسطة"]
    const tech = newAssignee || technicians.find(t => t.specialty === newCategory)?.name || technicians[0].name
    createMutation.mutate({
      ticket_number: generateTicketNumber(tickets),
      title: newTitle.trim(),
      description: newDesc.trim() || null,
      requester: newRequester.trim(),
      requester_phone: newPhone.trim() || null,
      department: newDept || null,
      priority: newPriority,
      status: "جديدة",
      category: newCategory,
      assignee: tech,
      sla_hours: sla.resolution,
      notes: "تم إنشاء التذكرة",
      equipment_id: newEquipmentId || null,
    } as any)
    setShowCreate(false)
    resetCreateForm()
  }

  const handleStatusChange = async (ticketId: string, newStatus: string) => {
    const currentTicket = tickets.find(t => t.id === ticketId)
    const previousStatus = currentTicket?.status || null
    updateMutation.mutate({ id: ticketId, status: newStatus, ...(newStatus === "تم الحل" ? { resolved_at: new Date().toISOString() } : {}) } as any)
    await logAudit({
      entityType: "it_support_ticket",
      entityId: ticketId,
      action: "status_changed",
      oldValue: { status: previousStatus },
      newValue: { status: newStatus },
      performedBy: currentTicket?.assignee || "النظام",
      notes: `تم تغيير الحالة من ${previousStatus || "—"} إلى ${newStatus}`,
    })
    setStatusChangeTicket(null)
  }

  const handleAssigneeChange = (ticketId: string, newAssigneeVal: string) => {
    updateMutation.mutate({ id: ticketId, assignee: newAssigneeVal } as any)
    setAssigneeChangeTicket(null)
  }

  const handleDelete = (ticketId: string) => {
    deleteMutation.mutate(ticketId)
    setDeleteConfirm(null)
  }

  const handleEditSave = () => {
    if (!editTicket) return
    updateMutation.mutate({
      id: editTicket.id,
      title: editTicket.title,
      description: editTicket.description,
      requester: editTicket.requester,
      requester_phone: editTicket.requesterPhone,
      department: editTicket.department,
      priority: editTicket.priority,
      category: editTicket.category,
      assignee: editTicket.assignee,
    } as any)
    setEditTicket(null)
  }

  // Load replies for a ticket
  const loadReplies = async (ticketId: string) => {
    setRepliesLoading(true)
    const { data } = await supabase.from("it_ticket_replies").select("*").eq("ticket_id", ticketId).order("created_at", { ascending: true })
    setReplies(data || [])
    setRepliesLoading(false)
  }

  const handleSendReply = async () => {
    if (!repliesTicket || !replyText.trim() || !replySender.trim()) {
      toast.error("يرجى كتابة الرد واسم المرسل")
      return
    }
    let attachmentUrl: string | null = null
    let attachmentName: string | null = null
    let attachmentType: string | null = null
    let attachmentSize: number | null = null

    // Upload attachment if exists
    if (replyAttachFile) {
      const ext = replyAttachFile.name.split('.').pop()
      const filePath = `replies/${repliesTicket.id}/${Date.now()}.${ext}`
      const { error: upErr } = await supabase.storage.from("it-ticket-attachments").upload(filePath, replyAttachFile)
      if (upErr) { toast.error("فشل رفع المرفق"); return }
      const { data: urlData } = supabase.storage.from("it-ticket-attachments").getPublicUrl(filePath)
      attachmentUrl = urlData.publicUrl
      attachmentName = replyAttachFile.name
      attachmentType = replyAttachFile.type
      attachmentSize = replyAttachFile.size
    }

    const { error } = await supabase.from("it_ticket_replies").insert({
      ticket_id: repliesTicket.id,
      sender_name: replySender.trim(),
      sender_role: replySenderRole,
      message: replyText.trim(),
      is_internal: replyInternal,
      attachment_url: attachmentUrl,
      attachment_name: attachmentName,
      attachment_type: attachmentType,
      attachment_size: attachmentSize,
    } as any)
    if (error) { toast.error("خطأ في إرسال الرد"); return }
    setReplyText("")
    setReplyInternal(false)
    setReplyAttachFile(null)
    if (replyAttachPreview) { URL.revokeObjectURL(replyAttachPreview); setReplyAttachPreview(null) }
    loadReplies(repliesTicket.id)
    // Auto-update status based on sender role
    if (repliesTicket.status === "جديدة") {
      updateMutation.mutate({ id: repliesTicket.id, status: "قيد التنفيذ" } as any)
    } else if (replySenderRole === "فني" && repliesTicket.status === "قيد التنفيذ") {
      updateMutation.mutate({ id: repliesTicket.id, status: "بانتظار الرد" } as any)
    } else if (replySenderRole === "مستخدم" && repliesTicket.status === "بانتظار الرد") {
      updateMutation.mutate({ id: repliesTicket.id, status: "قيد التنفيذ" } as any)
    }
    toast.success("تم إرسال الرد بنجاح")
  }

  const handleDeleteReply = async (replyId: string) => {
    setReplyDeleting(replyId)
    await supabase.from("it_ticket_replies").delete().eq("id", replyId)
    if (repliesTicket) loadReplies(repliesTicket.id)
    setReplyDeleting(null)
    toast.success("تم حذف الرد")
  }

  const handleAISuggestReply = async () => {
    if (!repliesTicket) return
    setAiReplyLoading(true)
    try {
      const context = `التذكرة: ${repliesTicket.ticketNumber}\nالعنوان: ${repliesTicket.title}\nالوصف: ${repliesTicket.description || "لا يوجد"}\nالتصنيف: ${repliesTicket.category}\nالأولوية: ${repliesTicket.priority}\nالحالة: ${repliesTicket.status}`
      const replyHistory = replies.map(r => `[${r.sender_name}]: ${r.message}`).join("\n")
      const { data, error } = await supabase.functions.invoke("it-support-ai", {
        body: {
          prompt: `بناءً على سياق التذكرة والردود السابقة، اقترح رداً مهنياً مناسباً يتضمن حلاً تقنياً أو خطوات المتابعة. الرد يجب أن يكون مباشراً وعملياً.\n\nسياق التذكرة:\n${context}\n\nالردود السابقة:\n${replyHistory || "لا توجد ردود سابقة"}`,
          type: "reply_suggest"
        }
      })
      if (error) throw error
      setReplyText(data?.result || data?.content || "")
    } catch (err: any) {
      if (err?.status === 429) toast.error("تم تجاوز حد الطلبات")
      else if (err?.status === 402) toast.error("يرجى إضافة رصيد")
      else toast.error("فشل في توليد الرد الذكي")
    } finally {
      setAiReplyLoading(false)
    }
  }

  const loadAttachments = async (ticketId: string) => {
    setTicketAttLoading(true)
    const { data } = await supabase.from("it_ticket_attachments").select("*").eq("ticket_id", ticketId).order("created_at", { ascending: false })
    setTicketAttachments(data || [])
    setTicketAttLoading(false)
  }

  const handleAddTicketAttachment = async () => {
    if (!attachmentsTicket) return
    const input = document.createElement("input")
    input.type = "file"
    input.accept = "image/*,.pdf,.doc,.docx,.xls,.xlsx,.txt"
    input.onchange = async (e: any) => {
      const file = e.target.files?.[0]
      if (!file) return
      const name = attFileName.trim() || file.name
      await supabase.from("it_ticket_attachments").insert({
        ticket_id: attachmentsTicket.id,
        file_name: name,
        file_type: file.type,
        file_size: file.size,
        uploaded_by: "المستخدم",
      } as any)
      setAttFileName("")
      loadAttachments(attachmentsTicket.id)
      toast.success("تم إضافة المرفق")
    }
    input.click()
  }

  const handleDeleteAttachment = async (attId: string) => {
    await supabase.from("it_ticket_attachments").delete().eq("id", attId)
    if (attachmentsTicket) loadAttachments(attachmentsTicket.id)
    toast.success("تم حذف المرفق")
  }

  // Close ticket
  const handleCloseTicket = async () => {
    if (!closeTicket || !closureReason) {
      toast.error("يرجى اختيار سبب الإغلاق")
      return
    }
    updateMutation.mutate({
      id: closeTicket.id,
      status: "مغلقة",
      closure_reason: closureReason,
      closure_notes: closureNotes.trim() || null,
      closed_at: new Date().toISOString(),
      closed_by: "المدير",
    } as any)
    await logAudit({
      entityType: "it_support_ticket",
      entityId: closeTicket.id,
      action: "ticket_closed",
      oldValue: { status: closeTicket.status },
      newValue: { status: "مغلقة", closure_reason: closureReason },
      performedBy: closeTicket.assignee || "المدير",
      notes: closureNotes.trim() || `تم إغلاق التذكرة بسبب: ${closureReason}`,
    })
    setCloseTicket(null)
    setClosureReason("")
    setClosureNotes("")
  }

  // Rating
  const loadRating = async (ticketId: string) => {
    const { data } = await supabase.from("it_ticket_ratings").select("*").eq("ticket_id", ticketId).maybeSingle()
    setExistingRating(data)
    if (data) {
      setRating((data as any).rating || 0)
      setQualityRating((data as any).quality_rating || 0)
      setTimeRating((data as any).time_rating || 0)
      setCooperationRating((data as any).cooperation_rating || 0)
      setRatingFeedback((data as any).feedback || "")
    } else {
      setRating(0); setQualityRating(0); setTimeRating(0); setCooperationRating(0)
      setRatingFeedback("")
    }
  }

  const handleSubmitRating = async () => {
    if (!rateTicket || qualityRating === 0 || timeRating === 0 || cooperationRating === 0) {
      toast.error("يرجى تقييم جميع المعايير")
      return
    }
    const overallRating = Math.round((qualityRating + timeRating + cooperationRating) / 3)
    const payload = {
      rating: overallRating,
      quality_rating: qualityRating,
      time_rating: timeRating,
      cooperation_rating: cooperationRating,
      feedback: ratingFeedback.trim() || null,
    }
    if (existingRating) {
      await supabase.from("it_ticket_ratings").update(payload as any).eq("id", existingRating.id)
    } else {
      await supabase.from("it_ticket_ratings").insert({
        ticket_id: rateTicket.id,
        ...payload,
        rated_by: rateTicket.requester || "المستخدم",
      } as any)
    }
    toast.success("تم حفظ التقييم بنجاح")
    // Auto-redirect to close ticket if not already closed
    const ticketToClose = rateTicket
    setRateTicket(null)
    if (!["مغلقة"].includes(ticketToClose.status)) {
      setCloseTicket(ticketToClose)
      setClosureReason("")
      setClosureNotes("")
    }
  }

  // AI Analysis
  const handleAIAnalysis = async (prompt?: string) => {
    setAiLoading(true)
    setAiResult("")
    const p = prompt || aiPrompt || "حلل تذاكر الدعم الفني الحالية واقترح تحسينات"
    try {
      const context = tickets.map(t => `[${t.ticketNumber}] ${t.title} | الحالة: ${t.status} | الأولوية: ${t.priority} | التصنيف: ${t.category} | المسؤول: ${t.assignee}`).join("\n")
      const { data, error } = await supabase.functions.invoke("it-support-ai", {
        body: { prompt: p, context, type: "analyze" }
      })
      if (error) throw error
      setAiResult(data?.result || data?.content || "لا توجد نتائج")
    } catch (err: any) {
      console.error("AI error:", err)
      if (err?.status === 429) toast.error("تم تجاوز حد الطلبات، يرجى المحاولة لاحقاً")
      else if (err?.status === 402) toast.error("يرجى إضافة رصيد للاستمرار")
      else toast.error("فشل في الاتصال بالذكاء الاصطناعي")
    } finally {
      setAiLoading(false)
    }
  }

  const clearFilters = () => {
    setFilterPriority("all"); setFilterCategory("all"); setFilterDepartment("all"); setFilterAssignee("all")
    setSearch(""); setDateFrom(""); setDateTo("")
  }

  // Resolution time helper
  function getResolutionTime(ticket: ITTicket): string {
    if (!ticket.resolvedAt) return "—"
    const diff = new Date(ticket.resolvedAt).getTime() - new Date(ticket.createdAt).getTime()
    const hours = Math.floor(diff / 3600000)
    if (hours < 1) return `${Math.floor(diff / 60000)} دقيقة`
    if (hours < 24) return `${hours} ساعة`
    return `${Math.floor(hours / 24)} يوم ${hours % 24} ساعة`
  }

  // Load detail data (replies, attachments, rating, tech report, status history)
  const loadDetailData = async (ticketId: string) => {
    const [repliesRes, attRes, ratingRes, techRes, auditRes] = await Promise.all([
      supabase.from("it_ticket_replies").select("*").eq("ticket_id", ticketId).order("created_at", { ascending: true }),
      supabase.from("it_ticket_attachments").select("*").eq("ticket_id", ticketId).order("created_at", { ascending: false }),
      supabase.from("it_ticket_ratings").select("*").eq("ticket_id", ticketId).maybeSingle(),
      supabase.from("it_technician_reports").select("*").eq("ticket_id", ticketId).maybeSingle(),
      fetchLogs({ entityType: "it_support_ticket", entityId: ticketId, limit: 50 }),
    ])
    setDetailReplies(repliesRes.data || [])
    setDetailAttachments(attRes.data || [])
    setDetailRating(ratingRes.data)
    setDetailTechReport(techRes.data)
    setDetailStatusHistory((auditRes || []).filter(log => log.action === "status_changed" || log.action === "ticket_closed"))
  }

  // ─── Technician Report Handlers ───
  const loadTechReport = async (ticketId: string) => {
    setTechReportLoading(true)
    const { data } = await supabase.from("it_technician_reports").select("*").eq("ticket_id", ticketId).maybeSingle()
    if (data) {
      setTechReport(data)
      setTechDiagnosis((data as any).diagnosis || "")
      setTechSolutionDesc((data as any).solution_description || "")
      setTechSolutionType((data as any).solution_type || "internal")
      setTechExternalVendor((data as any).external_vendor || "")
      setTechExternalRef((data as any).external_reference || "")
      setTechSpareParts(((data as any).spare_parts as any[]) || [])
      setTechLaborHours((data as any).labor_hours || 0)
      setTechRootCause((data as any).root_cause || "")
      setTechPreventive((data as any).preventive_recommendation || "")
    } else {
      setTechReport(null)
      setTechDiagnosis(""); setTechSolutionDesc(""); setTechSolutionType("internal")
      setTechExternalVendor(""); setTechExternalRef(""); setTechSpareParts([])
      setTechLaborHours(0); setTechRootCause(""); setTechPreventive("")
      setTechAttachments([]); setTechExistingAttachments([])
    }
    setTechReportLoading(false)
  }

  const techEstimatedCost = useMemo(() => {
    return techSpareParts.reduce((sum, p) => sum + (p.qty * p.unitCost), 0)
  }, [techSpareParts])

  const handleAddSparePart = () => {
    if (!techNewPartName.trim()) { toast.error("أدخل اسم القطعة"); return }
    setTechSpareParts(prev => [...prev, { name: techNewPartName.trim(), qty: techNewPartQty, unitCost: techNewPartCost }])
    setTechNewPartName(""); setTechNewPartQty(1); setTechNewPartCost(0)
  }

  const handleRemoveSparePart = (idx: number) => {
    setTechSpareParts(prev => prev.filter((_, i) => i !== idx))
  }

  const handleSaveTechReport = async () => {
    if (!techReportTicket) return
    const payload = {
      ticket_id: techReportTicket.id,
      technician_name: techReportTicket.assignee || "غير محدد",
      diagnosis: techDiagnosis.trim() || null,
      solution_description: techSolutionDesc.trim() || null,
      solution_type: techSolutionType,
      external_vendor: techSolutionType === "external" ? techExternalVendor.trim() || null : null,
      external_reference: techSolutionType === "external" ? techExternalRef.trim() || null : null,
      spare_parts: techSpareParts,
      estimated_cost: techEstimatedCost,
      labor_hours: techLaborHours || null,
      root_cause: techRootCause.trim() || null,
      preventive_recommendation: techPreventive.trim() || null,
      status: "submitted",
      updated_at: new Date().toISOString(),
    }
    let error
    if (techReport) {
      ({ error } = await supabase.from("it_technician_reports").update(payload as any).eq("id", techReport.id))
    } else {
      ({ error } = await supabase.from("it_technician_reports").insert(payload as any))
    }
    if (error) { toast.error("خطأ في حفظ التقرير: " + error.message); return }
    toast.success(techReport ? "تم تحديث تقرير الفني" : "تم حفظ تقرير الفني بنجاح")
    setTechReportTicket(null)
  }

  const handleTechAIDiagnosis = async () => {
    if (!techReportTicket) return
    setTechAiLoading(true)
    try {
      const context = `التذكرة: ${techReportTicket.ticketNumber}\nالعنوان: ${techReportTicket.title}\nالوصف: ${techReportTicket.description || "لا يوجد"}\nالتصنيف: ${techReportTicket.category}\nالأولوية: ${techReportTicket.priority}`
      const { data, error } = await supabase.functions.invoke("it-support-ai", {
        body: {
          prompt: `بصفتك فني دعم فني خبير، حلل المشكلة التالية واكتب تقريراً فنياً مختصراً يتضمن:\n1. التشخيص الأولي\n2. السبب الجذري المحتمل\n3. خطوات الحل المقترحة\n4. قطع الغيار المطلوبة (إن وجدت) مع التكلفة التقديرية\n5. هل الحل داخلي أم يحتاج مزود خارجي\n6. توصيات وقائية\n\nبيانات التذكرة:\n${context}`,
          context,
          type: "analyze"
        }
      })
      if (error) throw error
      const result = data?.result || ""
      // Try to auto-fill diagnosis
      if (!techDiagnosis && result) setTechDiagnosis(result.split("\n").slice(0, 3).join("\n"))
      toast.success("تم التحليل بنجاح - راجع النتائج أدناه")
      // Show result in a separate area
      setTechSolutionDesc(prev => prev || result)
    } catch (err: any) {
      if (err?.status === 429) toast.error("تم تجاوز حد الطلبات")
      else toast.error("فشل التحليل الذكي")
    } finally {
      setTechAiLoading(false)
    }
  }

  // Export to CSV
  const handleExportCSV = () => {
    const headers = ["رقم التذكرة", "العنوان", "مقدم الطلب", "القسم", "التصنيف", "الأولوية", "الحالة", "المسؤول", "تاريخ الإنشاء", "وقت الحل"]
    const rows = filtered.map(t => [
      t.ticketNumber, t.title, t.requester || "", t.department || "", t.category,
      t.priority, t.status, t.assignee || "", formatDateTime(t.createdAt), getResolutionTime(t)
    ])
    const bom = "\uFEFF"
    const csv = bom + [headers.join(","), ...rows.map(r => r.map(c => `"${String(c).replace(/"/g, '""')}"`).join(","))].join("\n")
    const blob = new Blob([csv], { type: "text/csv;charset=utf-8" })
    const url = URL.createObjectURL(blob)
    const a = document.createElement("a")
    a.href = url; a.download = `تذاكر_الدعم_الفني_${new Date().toISOString().split("T")[0]}.csv`
    a.click(); URL.revokeObjectURL(url)
    toast.success("تم تصدير التذاكر بنجاح")
  }

  // Print
  const handlePrint = () => { window.print() }

  if (isLoading) {
    return (
      <Layout title="طلبات التذاكر" subtitle="إدارة ومتابعة جميع تذاكر الدعم الفني">
        <div className="p-6 space-y-6" dir="rtl">
          <div className="grid grid-cols-2 lg:grid-cols-6 gap-3">
            {[...Array(6)].map((_, i) => <Skeleton key={i} className="h-20 rounded-2xl" />)}
          </div>
          <Skeleton className="h-12 rounded-xl" />
          <Skeleton className="h-96 rounded-2xl" />
        </div>
      </Layout>
    )
  }

  return (
    <Layout title="طلبات التذاكر" subtitle="إدارة ومتابعة جميع تذاكر الدعم الفني">
      <div className="p-6 space-y-6" dir="rtl">
        {/* Header */}
        <div className="flex items-center justify-between flex-wrap gap-3">
          <div className="flex items-center gap-3">
            <div className="p-2.5 rounded-xl bg-primary/10">
              <TicketCheck className="h-6 w-6 text-primary" />
            </div>
            <div>
              <h1 className="text-2xl font-bold text-foreground">طلبات التذاكر</h1>
              <p className="text-sm text-muted-foreground">إدارة ومتابعة جميع تذاكر الدعم الفني ({tickets.length} تذكرة)</p>
            </div>
          </div>
          <div className="flex gap-2">
            <Button variant="outline" size="sm" onClick={handleExportCSV} className="gap-1.5">
              <FileSpreadsheet className="h-4 w-4 text-primary" /> تصدير
            </Button>
            <Button variant="outline" size="sm" onClick={handlePrint} className="gap-1.5">
              <Printer className="h-4 w-4 text-muted-foreground" /> طباعة
            </Button>
            <Button variant="outline" size="sm" onClick={() => setAiOpen(true)} className="gap-1.5">
              <Sparkles className="h-4 w-4 text-amber-500" />
              تحليل ذكي
              <Badge variant="secondary" className="text-[9px] px-1 py-0"><Brain className="h-2.5 w-2.5" /></Badge>
            </Button>
            <Button size="sm" className="gap-2" onClick={() => { resetCreateForm(); setShowCreate(true) }}>
              <Plus className="h-4 w-4" /> تذكرة جديدة
            </Button>
          </div>
        </div>

        {/* KPI Cards */}
        <div className="grid grid-cols-2 sm:grid-cols-3 lg:grid-cols-6 gap-3">
          <StatCard title="إجمالي التذاكر" value={stats.total} icon={BarChart3} variant="info" />
          <StatCard title="مفتوحة" value={stats.open} icon={AlertTriangle} variant="rose" />
          <StatCard title="قيد المعالجة" value={stats.inProgress} icon={RefreshCw} variant="warning" />
          <StatCard title="تم الحل" value={stats.resolved} icon={CheckCircle2} variant="success" />
          <StatCard title="حرجة" value={stats.critical} icon={Zap} variant="peach" />
          <StatCard title="تجاوز SLA" value={stats.breached} icon={Timer} variant="amber" />
        </div>

        {/* SLA Compliance Bar */}
        <Card className="rounded-2xl border-border/50 shadow-sm">
          <CardContent className="p-4">
            <div className="flex items-center gap-3 mb-3">
              <Shield className="h-5 w-5 text-info" />
              <h3 className="text-sm font-bold">مؤشرات SLA حسب الأولوية</h3>
            </div>
            <div className="grid grid-cols-2 md:grid-cols-4 gap-4">
              {priorities.map(p => {
                const sla = slaByPriority[p]
                const active = tickets.filter(t => t.priority === p && !["تم الحل", "مغلقة"].includes(t.status))
                const breached = active.filter(t => isSlaBreached(t)).length
                const compliance = active.length > 0 ? Math.round(((active.length - breached) / active.length) * 100) : 100
                return (
                  <div key={p} className="space-y-2">
                    <div className="flex items-center justify-between">
                      <Badge className={cn("text-xs", priorityColors[p])}>{p}</Badge>
                      <span className="text-[10px] text-muted-foreground">استجابة: {sla.response}س | حل: {sla.resolution}س</span>
                    </div>
                    <Progress value={compliance} className="h-2" />
                    <p className="text-[10px] text-muted-foreground text-center">الالتزام: {compliance}% ({active.length} نشطة)</p>
                  </div>
                )
              })}
            </div>
          </CardContent>
        </Card>

        {/* Search & Filters */}
        <div className="flex items-center gap-3 flex-wrap">
          <div className="relative flex-1 min-w-[250px]">
            <Search className="absolute right-3 top-1/2 -translate-y-1/2 h-4 w-4 text-muted-foreground" />
            <Input placeholder="بحث بالرقم، العنوان، مقدم الطلب..." className="pr-9" value={search} onChange={e => setSearch(e.target.value)} />
          </div>
          <Button variant={showFilters ? "default" : "outline"} size="sm" onClick={() => setShowFilters(!showFilters)} className="gap-1.5">
            <Filter className="h-4 w-4" />
            فلاتر
            {activeFiltersCount > 0 && <Badge variant="secondary" className="text-[10px] px-1.5 py-0">{activeFiltersCount}</Badge>}
          </Button>
          {activeFiltersCount > 0 && (
            <Button variant="ghost" size="sm" onClick={clearFilters} className="text-xs text-muted-foreground">مسح الفلاتر</Button>
          )}
        </div>

        {showFilters && (
          <Card className="rounded-2xl border-border/50 shadow-sm">
            <CardContent className="p-4">
              <div className="grid grid-cols-2 md:grid-cols-3 lg:grid-cols-6 gap-3">
                <div>
                  <Label className="text-xs">الأولوية</Label>
                  <Select value={filterPriority} onValueChange={setFilterPriority}>
                    <SelectTrigger className="h-9"><SelectValue /></SelectTrigger>
                    <SelectContent>
                      <SelectItem value="all">الكل</SelectItem>
                      {priorities.map(p => <SelectItem key={p} value={p}>{p}</SelectItem>)}
                    </SelectContent>
                  </Select>
                </div>
                <div>
                  <Label className="text-xs">التصنيف</Label>
                  <Select value={filterCategory} onValueChange={setFilterCategory}>
                    <SelectTrigger className="h-9"><SelectValue /></SelectTrigger>
                    <SelectContent>
                      <SelectItem value="all">الكل</SelectItem>
                      {categoryList.map(c => <SelectItem key={c} value={c}>{c}</SelectItem>)}
                    </SelectContent>
                  </Select>
                </div>
                <div>
                  <Label className="text-xs">القسم</Label>
                  <Select value={filterDepartment} onValueChange={setFilterDepartment}>
                    <SelectTrigger className="h-9"><SelectValue /></SelectTrigger>
                    <SelectContent>
                      <SelectItem value="all">الكل</SelectItem>
                      {departments.map(d => <SelectItem key={d} value={d}>{d}</SelectItem>)}
                    </SelectContent>
                  </Select>
                </div>
                <div>
                  <Label className="text-xs">المسؤول</Label>
                  <Select value={filterAssignee} onValueChange={setFilterAssignee}>
                    <SelectTrigger className="h-9"><SelectValue /></SelectTrigger>
                    <SelectContent>
                      <SelectItem value="all">الكل</SelectItem>
                      {technicians.map(t => <SelectItem key={t.name} value={t.name}>{t.name}</SelectItem>)}
                    </SelectContent>
                  </Select>
                </div>
                <div>
                  <Label className="text-xs flex items-center gap-1"><CalendarRange className="h-3 w-3" /> من تاريخ</Label>
                  <Input type="date" className="h-9 text-foreground" value={dateFrom} onChange={e => setDateFrom(e.target.value)} />
                </div>
                <div>
                  <Label className="text-xs flex items-center gap-1"><CalendarRange className="h-3 w-3" /> إلى تاريخ</Label>
                  <Input type="date" className="h-9 text-foreground" value={dateTo} onChange={e => setDateTo(e.target.value)} />
                </div>
              </div>
            </CardContent>
          </Card>
        )}

        {/* Status Tabs + Table */}
        <Tabs value={activeTab} onValueChange={setActiveTab} className="w-full">
          <TabsList className="grid h-auto gap-2 rounded-2xl bg-gradient-to-l from-muted/60 to-muted/30 backdrop-blur-md p-2 mb-4 border border-border/40 shadow-sm" style={{ gridTemplateColumns: `repeat(${statusTabs.length}, 1fr)`, direction: 'rtl' }}>
            {statusTabs.map(tab => (
              <TabsTrigger
                key={tab.key}
                value={tab.key}
                className="gap-2 text-sm rounded-xl py-3 px-4 font-semibold transition-all duration-300 border border-transparent text-muted-foreground data-[state=active]:bg-background data-[state=active]:shadow-lg data-[state=active]:text-primary data-[state=active]:border-primary/30 data-[state=active]:scale-[1.02] hover:bg-background/80 hover:text-foreground hover:shadow-sm hover:border-border/50"
              >
                <tab.icon className="h-4 w-4" />
                <span>{tab.label}</span>
                <Badge className="text-[11px] px-2 py-0.5 min-w-[24px] h-6 rounded-full font-bold bg-primary/15 text-primary border border-primary/20 data-[state=active]:bg-primary data-[state=active]:text-primary-foreground">
                  {countByStatus(tab.key)}
                </Badge>
              </TabsTrigger>
            ))}
          </TabsList>

          {statusTabs.map(tab => (
            <TabsContent key={tab.key} value={tab.key} className="mt-0">
              <Card className="rounded-2xl border-border/50 shadow-sm">
                <CardHeader className="pb-3" dir="rtl">
                  <CardTitle className="text-lg flex items-center gap-2">
                    <tab.icon className="h-5 w-5" />
                    {tab.key === "all" ? "جميع التذاكر" : `التذاكر - ${tab.label}`}
                    <Badge variant="outline" className="text-xs">{filtered.length}</Badge>
                  </CardTitle>
                </CardHeader>
                <CardContent>
                  <div className="rounded-lg border border-border overflow-x-auto" dir="rtl">
                    <Table>
                      <TableHeader>
                        <TableRow className="bg-muted/50">
                          <TableHead className="text-right">رقم التذكرة</TableHead>
                          <TableHead className="text-right">الموضوع</TableHead>
                          <TableHead className="text-right">مقدم الطلب</TableHead>
                          <TableHead className="text-right">التصنيف</TableHead>
                          <TableHead className="text-right">الأولوية</TableHead>
                          <TableHead className="text-right">الحالة</TableHead>
                          <TableHead className="text-right">SLA</TableHead>
                          <TableHead className="text-right">المسؤول</TableHead>
                          <TableHead className="text-right">منذ</TableHead>
                          <TableHead className="text-right w-[120px]">إجراءات</TableHead>
                        </TableRow>
                      </TableHeader>
                      <TableBody>
                        {filtered.length === 0 ? (
                          <TableRow><TableCell colSpan={10} className="text-center py-12 text-muted-foreground">لا توجد تذاكر مطابقة 🎉</TableCell></TableRow>
                        ) : filtered.map(ticket => {
                          const breached = isSlaBreached(ticket)
                          const CatIcon = catIcons[ticket.category] || Tag
                          return (
                            <TableRow key={ticket.id} className="hover:bg-muted/30 cursor-pointer group" onClick={() => { setDetailTicket(ticket); loadDetailData(ticket.id) }}>
                              <TableCell className="font-mono text-sm font-medium text-primary">{ticket.ticketNumber}</TableCell>
                              <TableCell className="font-medium max-w-[220px] truncate">{ticket.title}</TableCell>
                              <TableCell>
                                <div>
                                  <p className="text-sm">{ticket.requester || "—"}</p>
                                  <p className="text-xs text-muted-foreground">{ticket.department || ""}</p>
                                </div>
                              </TableCell>
                              <TableCell>
                                <Badge variant="outline" className="gap-1 text-xs">
                                  <CatIcon className="h-3 w-3" />{ticket.category}
                                </Badge>
                              </TableCell>
                              <TableCell><Badge className={cn("text-xs", priorityColors[ticket.priority])}>{ticket.priority}</Badge></TableCell>
                              <TableCell><Badge className={cn("text-xs", statusColors[ticket.status])}>{ticket.status}</Badge></TableCell>
                              <TableCell>
                                {!["تم الحل", "مغلقة"].includes(ticket.status) ? (
                                  breached ? (
                                    <Badge variant="destructive" className="text-[10px] gap-0.5"><AlertCircle className="h-3 w-3" />متجاوز</Badge>
                                  ) : (
                                    <Badge variant="outline" className="text-[10px] text-success border-success/30">ضمن SLA</Badge>
                                  )
                                ) : <span className="text-xs text-muted-foreground">—</span>}
                              </TableCell>
                              <TableCell className="text-sm">{ticket.assignee || "غير معيّن"}</TableCell>
                              <TableCell className="text-xs text-muted-foreground">{timeAgo(ticket.createdAt)}</TableCell>
                              <TableCell onClick={e => e.stopPropagation()}>
                                <RowActionsMenu
                                  onView={() => { setDetailTicket(ticket); loadDetailData(ticket.id) }}
                                  onEdit={() => setEditTicket({ ...ticket })}
                                  onDelete={() => setDeleteConfirm(ticket.id)}
                                  extraActions={[
                                    { label: "الردود والتعليقات", icon: <MessageCircle className="h-3.5 w-3.5 text-info" />, onClick: () => { setRepliesTicket(ticket); setReplyText(""); setReplySender(""); loadReplies(ticket.id) }},
                                    { label: "المرفقات", icon: <Paperclip className="h-3.5 w-3.5 text-primary" />, onClick: () => { setAttachmentsTicket(ticket); setAttFileName(""); loadAttachments(ticket.id) }},
                                    { label: "تغيير الحالة", icon: <ArrowRightLeft className="h-3.5 w-3.5" />, onClick: () => setStatusChangeTicket(ticket) },
                                    { label: "تعيين المسؤول", icon: <UserCheck className="h-3.5 w-3.5" />, onClick: () => setAssigneeChangeTicket(ticket) },
                                    { label: "تقرير الفني", icon: <ClipboardCheck className="h-3.5 w-3.5 text-info" />, onClick: () => { setTechReportTicket(ticket); loadTechReport(ticket.id) }},
                                    ...(!["مغلقة"].includes(ticket.status) ? [{ label: "إغلاق التذكرة", icon: <Lock className="h-3.5 w-3.5 text-destructive" />, onClick: () => { setCloseTicket(ticket); setClosureReason(""); setClosureNotes("") }}] : []),
                                    ...(["تم الحل", "مغلقة"].includes(ticket.status) ? [{ label: "تقييم الخدمة", icon: <Star className="h-3.5 w-3.5 text-amber-500" />, onClick: () => { setRateTicket(ticket); loadRating(ticket.id) }}] : []),
                                    { label: "تحليل AI", icon: <Sparkles className="h-3.5 w-3.5 text-amber-500" />, onClick: () => {
                                      setAiPrompt(`حلل التذكرة ${ticket.ticketNumber}: ${ticket.title}\nالوصف: ${ticket.description}\nالتصنيف: ${ticket.category}\nالأولوية: ${ticket.priority}\nاقترح حلولاً تقنية`)
                                      setAiOpen(true)
                                    }},
                                  ]}
                                />
                              </TableCell>
                            </TableRow>
                          )
                        })}
                      </TableBody>
                    </Table>
                  </div>
                </CardContent>
              </Card>
            </TabsContent>
          ))}
        </Tabs>
      </div>

      {/* ════════ Create Ticket Dialog ════════ */}
      <Dialog open={showCreate} onOpenChange={setShowCreate}>
        <DialogContent className="max-w-2xl p-0 gap-0 overflow-hidden" dir="rtl">
          <div className="dialog-header-brand p-5 pb-4">
            <DialogHeader>
              <DialogTitle className="flex items-center gap-2 text-lg font-bold" style={{ color: 'hsl(82 40% 25%)' }}>
                <div className="p-1.5 rounded-lg bg-primary/15"><Plus className="h-5 w-5 text-primary" /></div>
                إنشاء تذكرة دعم فني جديدة
              </DialogTitle>
              <DialogDescription className="text-sm font-medium" style={{ color: 'hsl(82 35% 35%)' }}>أدخل بيانات التذكرة الجديدة لتسجيلها في النظام</DialogDescription>
            </DialogHeader>
          </div>
          <div className="flex flex-col max-h-[65vh]">
             <Tabs value={createFormTab} onValueChange={setCreateFormTab} className="flex flex-col flex-1">
               <div className="px-5 pt-3">
                 <FormTabs
                   tabs={[
                     { id: "basic", label: "البيانات ومقدم الطلب", icon: FileText },
                     { id: "classification", label: "التصنيف والتعيين", icon: Tag },
                     { id: "attachments", label: "المرفقات", icon: Paperclip, badge: attachments.length > 0 ? attachments.length : undefined },
                   ]}
                   activeTab={createFormTab}
                   onTabChange={setCreateFormTab}
                 />
               </div>
              <div className="flex-1 overflow-y-auto form-container px-5 py-4">
                <TabsContent value="basic" className="space-y-4 mt-0">
                  <div>
                    <Label className="text-sm font-bold text-foreground">عنوان التذكرة <span className="text-destructive">*</span></Label>
                    <Input className="mt-1.5 text-foreground font-medium" placeholder="وصف مختصر للمشكلة..." value={newTitle} onChange={e => setNewTitle(e.target.value)} />
                  </div>
                  <div>
                    <div className="flex items-center justify-between mb-1.5">
                      <Label className="text-sm font-bold text-foreground">التفاصيل</Label>
                      {newTitle.trim().length >= 3 && (
                        <Button
                          type="button"
                          variant="ghost"
                          size="sm"
                          className="gap-1.5 text-xs text-amber-600 hover:text-amber-700 hover:bg-amber-50 h-7 px-2"
                          disabled={aiDescLoading}
                          onClick={async () => {
                            setAiDescLoading(true);
                            try {
                              const res = await supabase.functions.invoke('it-support-ai', {
                                body: {
                                  prompt: `بناءً على عنوان تذكرة الدعم الفني التالي: "${newTitle}"، اكتب وصفاً تفصيلياً احترافياً للمشكلة يتضمن: وصف المشكلة، الخطوات المتوقعة لإعادة الإنتاج، والأثر على العمل. اكتب الوصف فقط بدون عناوين أو ترقيم، في فقرة واحدة أو فقرتين باللغة العربية.`,
                                  type: 'suggestion'
                                }
                              });
                              if (res.data?.result) {
                                setNewDesc(res.data.result);
                              } else if (res.data?.choices?.[0]?.message?.content) {
                                setNewDesc(res.data.choices[0].message.content);
                              } else {
                                throw new Error('no result');
                              }
                            } catch {
                              const templates: Record<string, string> = {
                                'طابع': `تم الإبلاغ عن مشكلة تتعلق بالطابعة: "${newTitle}". يرجى فحص اتصال الطابعة بالشبكة والتأكد من توفر الأحبار والورق. المشكلة تؤثر على سير العمل اليومي وتحتاج معالجة عاجلة.`,
                                'شبك': `تم رصد مشكلة في الشبكة: "${newTitle}". يرجى التحقق من حالة السويتشات ونقاط الوصول اللاسلكية وكابلات الشبكة. المشكلة قد تؤثر على عدة مستخدمين.`,
                                'بريد': `تم الإبلاغ عن مشكلة في البريد الإلكتروني: "${newTitle}". يرجى التحقق من إعدادات الحساب وصلاحيات الوصول وحالة الخادم.`,
                                'جهاز': `تم الإبلاغ عن مشكلة في الجهاز: "${newTitle}". يرجى فحص المكونات المادية والبرمجية للجهاز وتحديد ما إذا كان يحتاج صيانة أو استبدال.`,
                                'نظام': `تم الإبلاغ عن مشكلة في النظام: "${newTitle}". يرجى التحقق من حالة الخوادم والتحديثات وصلاحيات المستخدم المتأثر.`,
                              };
                              const key = Object.keys(templates).find(k => newTitle.includes(k));
                              setNewDesc(key ? templates[key] : `تم الإبلاغ عن مشكلة: "${newTitle}". يرجى فحص المشكلة وتحديد السبب الجذري واتخاذ الإجراء التصحيحي المناسب. المشكلة تؤثر على إنتاجية العمل وتحتاج متابعة فورية.`);
                            } finally {
                              setAiDescLoading(false);
                            }
                          }}
                        >
                          {aiDescLoading ? (
                            <><Loader2 className="h-3.5 w-3.5 animate-spin" /> جارٍ التوليد...</>
                          ) : (
                            <><Sparkles className="h-3.5 w-3.5" /> اقتراح بالذكاء الاصطناعي</>
                          )}
                        </Button>
                      )}
                    </div>
                    <Textarea className="mt-0 text-foreground font-medium" placeholder="وصف تفصيلي للمشكلة..." rows={3} value={newDesc} onChange={e => setNewDesc(e.target.value)} />
                  </div>
                  <Separator className="my-2" />
                  <div className="grid grid-cols-3 gap-4" style={{ direction: 'rtl' }}>
                    <div>
                      <Label className="text-sm font-bold text-foreground">اسم مقدم الطلب <span className="text-destructive">*</span></Label>
                      <Input className="mt-1.5 text-foreground font-medium" placeholder="الاسم الكامل" value={newRequester} onChange={e => setNewRequester(e.target.value)} />
                    </div>
                    <div>
                      <Label className="text-sm font-bold text-foreground">القسم</Label>
                      <Select value={newDept} onValueChange={setNewDept}>
                        <SelectTrigger className="mt-1.5 text-foreground font-medium"><SelectValue placeholder="اختر القسم" /></SelectTrigger>
                        <SelectContent>{departments.map(d => <SelectItem key={d} value={d}>{d}</SelectItem>)}</SelectContent>
                      </Select>
                    </div>
                    <div>
                      <Label className="text-sm font-bold text-foreground">رقم الجوال</Label>
                      <Input className="mt-1.5 text-foreground font-medium" placeholder="05XXXXXXXX" value={newPhone} onChange={e => setNewPhone(e.target.value)} />
                    </div>
                  </div>
                </TabsContent>
                <TabsContent value="classification" className="space-y-4 mt-0">
                  <div className="grid grid-cols-2 gap-4">
                    <div>
                      <Label className="text-sm font-semibold">التصنيف الرئيسي <span className="text-destructive">*</span></Label>
                      <Select value={newCategory} onValueChange={setNewCategory}>
                        <SelectTrigger className="mt-1.5"><SelectValue placeholder="اختر التصنيف" /></SelectTrigger>
                        <SelectContent>{categoryList.map(c => <SelectItem key={c} value={c}>{c}</SelectItem>)}</SelectContent>
                      </Select>
                    </div>
                    <div>
                      <Label className="text-sm font-semibold">الأولوية</Label>
                      <Select value={newPriority} onValueChange={setNewPriority}>
                        <SelectTrigger className="mt-1.5"><SelectValue /></SelectTrigger>
                        <SelectContent>{priorities.map(p => <SelectItem key={p} value={p}>{p}</SelectItem>)}</SelectContent>
                      </Select>
                    </div>
                  </div>
                  <div className="grid grid-cols-2 gap-4">
                    <div>
                      <Label className="text-sm font-semibold">تعيين الفني المسؤول</Label>
                      <Select value={newAssignee} onValueChange={setNewAssignee}>
                        <SelectTrigger className="mt-1.5"><SelectValue placeholder="تعيين تلقائي" /></SelectTrigger>
                        <SelectContent>{technicians.map(t => <SelectItem key={t.name} value={t.name}>{t.name} - {t.team}</SelectItem>)}</SelectContent>
                      </Select>
                    </div>
                    <div>
                      <Label className="text-sm font-semibold flex items-center gap-1"><Laptop className="h-3.5 w-3.5" /> الجهاز المرتبط</Label>
                      <Select value={newEquipmentId} onValueChange={setNewEquipmentId}>
                        <SelectTrigger className="mt-1.5"><SelectValue placeholder="اختر الجهاز (اختياري)" /></SelectTrigger>
                        <SelectContent>
                          <SelectItem value="__none__">بدون جهاز محدد</SelectItem>
                          {equipmentList.map(eq => (
                            <SelectItem key={eq.id} value={eq.id}>
                              {eq.equipmentNumber} - {eq.name} {eq.assignee ? `(${eq.assignee})` : ""}
                            </SelectItem>
                          ))}
                        </SelectContent>
                      </Select>
                    </div>
                  </div>
                  {newPriority && (
                    <Card className="border-primary/20 bg-primary/5">
                      <CardContent className="p-3">
                        <p className="text-xs font-semibold text-primary flex items-center gap-1"><Timer className="h-3.5 w-3.5" /> مؤشرات SLA المتوقعة:</p>
                        <div className="grid grid-cols-2 gap-3 mt-2 text-xs">
                          <div className="bg-background/60 rounded-lg p-2 text-center border border-border/30">
                            <p className="text-muted-foreground">وقت الاستجابة</p>
                            <p className="font-bold text-foreground text-sm">{slaByPriority[newPriority]?.response} ساعة</p>
                          </div>
                          <div className="bg-background/60 rounded-lg p-2 text-center border border-border/30">
                            <p className="text-muted-foreground">وقت الحل</p>
                            <p className="font-bold text-foreground text-sm">{slaByPriority[newPriority]?.resolution} ساعة</p>
                          </div>
                        </div>
                      </CardContent>
                    </Card>
                  )}
                </TabsContent>
                <TabsContent value="attachments" className="space-y-4 mt-0">
                  <div className="space-y-3">
                    <div className="flex items-end gap-3">
                      <div className="flex-1">
                        <Label className="text-sm font-semibold">اسم المرفق</Label>
                        <Input
                          className="mt-1.5"
                          placeholder="أدخل اسم المرفق (اختياري)..."
                          value={attachmentName}
                          onChange={e => setAttachmentName(e.target.value)}
                        />
                      </div>
                      <Button type="button" size="sm" className="gap-1.5 h-9" onClick={handleAddAttachment}>
                        <Plus className="h-4 w-4" /> إضافة مرفق
                      </Button>
                    </div>

                    {attachments.length === 0 ? (
                      <div className="border-2 border-dashed border-border/60 rounded-xl p-8 text-center">
                        <Paperclip className="h-10 w-10 mx-auto text-muted-foreground/40 mb-3" />
                        <p className="text-sm text-muted-foreground font-medium">لا توجد مرفقات</p>
                        <p className="text-xs text-muted-foreground/70 mt-1">أضف مرفقات للتذكرة (صور، مستندات، ملفات PDF)</p>
                      </div>
                    ) : (
                      <div className="space-y-2">
                        {attachments.map((att, idx) => (
                          <Card key={idx} className="border-border/50 shadow-sm">
                            <CardContent className="p-3 flex items-center gap-3">
                              {att.preview ? (
                                <div className="w-14 h-14 rounded-lg overflow-hidden border border-border/50 flex-shrink-0">
                                  <img src={att.preview} alt={att.name} className="w-full h-full object-cover" />
                                </div>
                              ) : (
                                <div className="w-14 h-14 rounded-lg bg-muted/50 border border-border/50 flex items-center justify-center flex-shrink-0">
                                  <FileText className="h-6 w-6 text-muted-foreground" />
                                </div>
                              )}
                              <div className="flex-1 min-w-0">
                                <p className="text-sm font-semibold text-foreground truncate">{att.name}</p>
                                <p className="text-xs text-muted-foreground mt-0.5">
                                  {att.file.type.startsWith("image/") ? "صورة" : "مستند"} • {(att.file.size / 1024).toFixed(0)} KB
                                </p>
                              </div>
                              <div className="flex items-center gap-1">
                                {att.preview && (
                                  <Button
                                    variant="ghost"
                                    size="icon"
                                    className="h-8 w-8 text-muted-foreground hover:text-info"
                                    onClick={() => window.open(att.preview, "_blank")}
                                  >
                                    <Eye className="h-4 w-4" />
                                  </Button>
                                )}
                                <Button
                                  variant="ghost"
                                  size="icon"
                                  className="h-8 w-8 text-muted-foreground hover:text-destructive"
                                  onClick={() => removeAttachment(idx)}
                                >
                                  <Trash2 className="h-4 w-4" />
                                </Button>
                              </div>
                            </CardContent>
                          </Card>
                        ))}
                      </div>
                    )}
                  </div>
                </TabsContent>
              </div>
            </Tabs>
            <div className="border-t border-border/50 bg-muted/30 p-4 flex items-center justify-between gap-3">
              <Button variant="ghost" size="sm" className="gap-1.5 text-amber-600 hover:text-amber-700 hover:bg-amber-50" onClick={() => {
                setAiPrompt("أنشئ تذكرة دعم فني نموذجية بعنوان احترافي ووصف تفصيلي للمشكلة")
                setAiOpen(true)
              }}>
                <Sparkles className="h-4 w-4" /> ملء ذكي بالـ AI
              </Button>
              <div className="flex gap-2">
                <Button variant="outline" onClick={() => setShowCreate(false)}>إلغاء</Button>
                <Button onClick={handleCreate} disabled={createMutation.isPending} className="gap-1.5">
                  {createMutation.isPending ? <Loader2 className="h-4 w-4 animate-spin" /> : <Plus className="h-4 w-4" />}
                  إنشاء التذكرة
                </Button>
              </div>
            </div>
          </div>
        </DialogContent>
      </Dialog>

      {/* ════════ Detail Sheet ════════ */}
      <Sheet open={!!detailTicket} onOpenChange={open => { if (!open) setDetailTicket(null) }}>
        <SheetContent side="left" className="w-full sm:max-w-2xl overflow-y-auto" dir="rtl">
          {detailTicket && (
            <>
              <SheetHeader>
                <SheetTitle className="flex items-center gap-2 text-lg pt-2">
                  <Headphones className="h-5 w-5 text-primary" />
                  تفاصيل التذكرة {detailTicket.ticketNumber}
                </SheetTitle>
              </SheetHeader>
              <div className="mt-6 space-y-5">
                <div>
                  <h3 className="font-bold text-foreground text-base">{detailTicket.title}</h3>
                  <p className="text-sm text-muted-foreground mt-1">{detailTicket.description || "لا يوجد وصف"}</p>
                </div>

                <div className="flex flex-wrap gap-2">
                  <Badge className={cn("text-xs", priorityColors[detailTicket.priority])}>الأولوية: {detailTicket.priority}</Badge>
                  <Badge className={cn("text-xs", statusColors[detailTicket.status])}>{detailTicket.status}</Badge>
                  <Badge variant="outline" className="gap-1">
                    {(() => { const CatIcon = catIcons[detailTicket.category] || Tag; return <CatIcon className="h-3 w-3" /> })()}
                    {detailTicket.category}
                  </Badge>
                  {isSlaBreached(detailTicket) && (
                    <Badge variant="destructive" className="text-xs gap-0.5"><AlertCircle className="h-3 w-3" /> SLA متجاوز</Badge>
                  )}
                </div>

                <Separator />

                <div className="grid grid-cols-2 gap-4 text-sm">
                  <div className="flex items-center gap-2"><User className="h-4 w-4 text-muted-foreground" /><div><p className="text-xs text-muted-foreground">مقدم الطلب</p><p className="font-medium text-foreground">{detailTicket.requester || "—"}</p></div></div>
                  <div className="flex items-center gap-2"><Building2 className="h-4 w-4 text-muted-foreground" /><div><p className="text-xs text-muted-foreground">القسم</p><p className="font-medium text-foreground">{detailTicket.department || "—"}</p></div></div>
                  <div className="flex items-center gap-2"><Phone className="h-4 w-4 text-muted-foreground" /><div><p className="text-xs text-muted-foreground">الجوال</p><p className="font-medium text-foreground">{detailTicket.requesterPhone || "—"}</p></div></div>
                  <div className="flex items-center gap-2"><UserCheck className="h-4 w-4 text-muted-foreground" /><div><p className="text-xs text-muted-foreground">المسؤول</p><p className="font-medium text-foreground">{detailTicket.assignee || "غير معيّن"}</p></div></div>
                  <div className="flex items-center gap-2"><Calendar className="h-4 w-4 text-muted-foreground" /><div><p className="text-xs text-muted-foreground">تاريخ الإنشاء</p><p className="font-medium text-foreground">{formatDateTime(detailTicket.createdAt)}</p></div></div>
                  <div className="flex items-center gap-2"><Clock className="h-4 w-4 text-muted-foreground" /><div><p className="text-xs text-muted-foreground">وقت الحل الفعلي</p><p className="font-medium text-foreground">{getResolutionTime(detailTicket)}</p></div></div>
                  {detailTicket.equipmentId && (() => {
                    const eq = equipmentList.find(e => e.id === detailTicket.equipmentId)
                    return eq ? (
                      <div className="flex items-center gap-2 col-span-2">
                        <Laptop className="h-4 w-4 text-info" />
                        <div>
                          <p className="text-xs text-muted-foreground">الجهاز المرتبط</p>
                          <p className="font-medium text-info">{eq.equipmentNumber} - {eq.name} {eq.assignee ? `(عهدة: ${eq.assignee})` : ""}</p>
                        </div>
                      </div>
                    ) : null
                  })()}
                </div>

                {/* SLA Card */}
                <Card className="border-border/50">
                  <CardContent className="p-3 space-y-2">
                    <p className="text-xs font-semibold flex items-center gap-1"><Shield className="h-3.5 w-3.5 text-info" /> مؤشرات SLA</p>
                    <div className="grid grid-cols-3 gap-3 text-xs">
                      <div>
                        <p className="text-muted-foreground">وقت الاستجابة</p>
                        <p className="font-medium text-foreground">{slaByPriority[detailTicket.priority]?.response || "—"} ساعة</p>
                      </div>
                      <div>
                        <p className="text-muted-foreground">وقت الحل المستهدف</p>
                        <p className="font-medium text-foreground">{detailTicket.slaHours || slaByPriority[detailTicket.priority]?.resolution || "—"} ساعة</p>
                      </div>
                      <div>
                        <p className="text-muted-foreground">الحالة</p>
                        <p className={cn("font-bold", isSlaBreached(detailTicket) ? "text-destructive" : "text-success")}>
                          {isSlaBreached(detailTicket) ? "متجاوز ⚠️" : ["تم الحل", "مغلقة"].includes(detailTicket.status) ? "مُنجز ✅" : "ضمن SLA ✅"}
                        </p>
                      </div>
                    </div>
                  </CardContent>
                </Card>

                {/* Rating */}
                {detailRating && (
                  <Card className="border-amber-200/50 bg-amber-50/30">
                    <CardContent className="p-3 space-y-2">
                      <p className="text-xs font-semibold flex items-center gap-1"><Star className="h-3.5 w-3.5 text-amber-500" /> تقييم الخدمة</p>
                      <div className="grid grid-cols-3 gap-3 text-xs">
                        {[
                          { label: "الجودة", val: (detailRating as any).quality_rating },
                          { label: "الوقت", val: (detailRating as any).time_rating },
                          { label: "التعاون", val: (detailRating as any).cooperation_rating },
                        ].map(c => (
                          <div key={c.label}>
                            <p className="text-muted-foreground mb-0.5">{c.label}</p>
                            <div className="flex items-center gap-0.5">
                              {[1, 2, 3, 4, 5].map(s => (
                                <Star key={s} className={cn("h-3 w-3", s <= (c.val || 0) ? "text-amber-400 fill-amber-400" : "text-muted-foreground/20")} />
                              ))}
                            </div>
                          </div>
                        ))}
                      </div>
                      <div className="flex items-center gap-1.5 pt-1 border-t border-amber-200/30">
                        <span className="text-xs text-muted-foreground">المعدل العام:</span>
                        <span className="text-sm font-bold text-amber-600">{(detailRating as any).rating}/5</span>
                      </div>
                      {(detailRating as any).feedback && <p className="text-xs text-muted-foreground">{(detailRating as any).feedback}</p>}
                    </CardContent>
                  </Card>
                )}

                {/* Attachments */}
                {detailAttachments.length > 0 && (
                  <>
                    <Separator />
                    <div>
                      <h4 className="font-semibold text-foreground flex items-center gap-1.5 mb-2"><Paperclip className="h-4 w-4" /> المرفقات ({detailAttachments.length})</h4>
                      <div className="space-y-2">
                        {detailAttachments.map((att: any) => (
                          <div key={att.id} className="flex items-center gap-2 p-2 rounded-lg border border-border/50 bg-muted/20">
                            <div className="w-8 h-8 rounded bg-primary/10 flex items-center justify-center flex-shrink-0">
                              {att.file_type?.startsWith("image") ? <Image className="h-4 w-4 text-primary" /> : <FileText className="h-4 w-4 text-primary" />}
                            </div>
                            <div className="flex-1 min-w-0">
                              <p className="text-xs font-medium text-foreground truncate">{att.file_name}</p>
                              <p className="text-[10px] text-muted-foreground">{att.uploaded_by || "—"} • {formatDateTime(att.created_at)}</p>
                            </div>
                          </div>
                        ))}
                      </div>
                    </div>
                  </>
                )}

                {/* Replies */}
                {detailReplies.length > 0 && (
                  <>
                    <Separator />
                    <div>
                      <h4 className="font-semibold text-foreground flex items-center gap-1.5 mb-2"><MessageCircle className="h-4 w-4" /> الردود والتعليقات ({detailReplies.length})</h4>
                      <div className="space-y-2 max-h-64 overflow-y-auto">
                        {detailReplies.map((r: any) => (
                          <div key={r.id} className={cn("rounded-lg p-2.5 border text-xs", r.is_internal ? "bg-amber-50/40 border-amber-200/50" : "bg-background border-border/50")}>
                            <div className="flex items-center gap-1.5 mb-1">
                              <span className="font-bold text-foreground">{r.sender_name}</span>
                              <Badge variant="outline" className="text-[8px] py-0">{r.sender_role}</Badge>
                              {r.is_internal && <Badge className="text-[8px] py-0 bg-amber-100 text-amber-700 border-amber-300">داخلي</Badge>}
                              <span className="text-[10px] text-muted-foreground mr-auto">{formatDateTime(r.created_at)}</span>
                            </div>
                            <p className="text-foreground leading-relaxed whitespace-pre-wrap">{r.message}</p>
                            {r.attachment_url && (
                              <a href={r.attachment_url} target="_blank" rel="noopener noreferrer" className="inline-flex items-center gap-1 mt-1 text-primary hover:underline">
                                <Paperclip className="h-3 w-3" /> {r.attachment_name || "مرفق"}
                              </a>
                            )}
                          </div>
                        ))}
                      </div>
                    </div>
                  </>
                )}

                {/* Status History */}
                {detailStatusHistory.length > 0 && (
                  <>
                    <Separator />
                    <div>
                      <h4 className="font-semibold text-foreground flex items-center gap-1.5 mb-2"><Clock className="h-4 w-4 text-info" /> السجل التاريخي للحالة ({detailStatusHistory.length})</h4>
                      <div className="space-y-2">
                        {detailStatusHistory.map((entry) => {
                          const fromStatus = entry.oldValue?.status as string | undefined
                          const toStatus = entry.newValue?.status as string | undefined
                          return (
                            <div key={entry.id} className="rounded-xl border border-border/50 bg-muted/20 p-3">
                              <div className="flex items-center gap-2 flex-wrap text-xs">
                                {fromStatus && <Badge className={cn("text-[10px]", statusColors[fromStatus] || "bg-muted text-muted-foreground")}>{fromStatus}</Badge>}
                                <ChevronRight className="h-3.5 w-3.5 text-muted-foreground" />
                                {toStatus && <Badge className={cn("text-[10px]", statusColors[toStatus] || "bg-muted text-muted-foreground")}>{toStatus}</Badge>}
                                <span className="mr-auto text-[10px] text-muted-foreground">{formatDateTime(entry.createdAt)}</span>
                              </div>
                              <p className="mt-2 text-xs font-medium text-foreground">{entry.notes || (entry.action === "ticket_closed" ? "تم إغلاق التذكرة" : "تم تغيير حالة التذكرة")}</p>
                              <p className="mt-1 text-[10px] text-muted-foreground">بواسطة: {entry.performedBy || "النظام"}</p>
                            </div>
                          )
                        })}
                      </div>
                    </div>
                  </>
                )}

                {/* Technician Report in Detail */}
                {detailTechReport && (
                  <>
                    <Separator />
                    <Card className="border-info/30 bg-info/5">
                      <CardContent className="p-3 space-y-2">
                        <p className="text-xs font-semibold flex items-center gap-1"><ClipboardCheck className="h-3.5 w-3.5 text-info" /> تقرير الفني المختص</p>
                        <div className="grid grid-cols-2 gap-3 text-xs">
                          <div>
                            <p className="text-muted-foreground">نوع الحل</p>
                            <Badge className={cn("text-[10px]", (detailTechReport as any).solution_type === "external" ? "bg-warning/15 text-warning" : "bg-success/15 text-success")}>
                              {(detailTechReport as any).solution_type === "external" ? "خارجي" : "داخلي"}
                            </Badge>
                          </div>
                          <div>
                            <p className="text-muted-foreground">التكلفة التقديرية</p>
                            <p className="font-bold text-foreground">{Number((detailTechReport as any).estimated_cost || 0).toLocaleString("ar-SA")} ر.س</p>
                          </div>
                        </div>
                        {(detailTechReport as any).diagnosis && (
                          <div className="text-xs"><p className="text-muted-foreground">التشخيص:</p><p className="text-foreground">{(detailTechReport as any).diagnosis}</p></div>
                        )}
                        {((detailTechReport as any).spare_parts as any[])?.length > 0 && (
                          <div className="text-xs">
                            <p className="text-muted-foreground mb-1">قطع الغيار:</p>
                            {((detailTechReport as any).spare_parts as any[]).map((p: any, i: number) => (
                              <div key={i} className="flex items-center justify-between py-0.5">
                                <span className="text-foreground">{p.name} × {p.qty}</span>
                                <span className="font-medium text-foreground">{(p.qty * p.unitCost).toLocaleString("ar-SA")} ر.س</span>
                              </div>
                            ))}
                          </div>
                        )}
                        {(detailTechReport as any).solution_type === "external" && (detailTechReport as any).external_vendor && (
                          <div className="text-xs"><p className="text-muted-foreground">المزود الخارجي:</p><p className="text-foreground">{(detailTechReport as any).external_vendor}</p></div>
                        )}
                      </CardContent>
                    </Card>
                  </>
                )}

                {detailTicket.notes && (
                  <>
                    <Separator />
                    <div>
                      <h4 className="font-semibold text-foreground flex items-center gap-1.5 mb-2"><MessageSquare className="h-4 w-4" /> الملاحظات</h4>
                      <div className="p-3 rounded-lg bg-muted/50 text-sm border border-border/50">{detailTicket.notes}</div>
                    </div>
                  </>
                )}

                <Separator />

                <div className="flex flex-wrap gap-2">
                  <Button variant="outline" size="sm" onClick={() => { setDetailTicket(null); setRepliesTicket(detailTicket); setReplyText(""); setReplySender(""); loadReplies(detailTicket.id) }}>
                    <MessageCircle className="h-3.5 w-3.5 ml-1 text-info" /> الردود
                  </Button>
                  <Button variant="outline" size="sm" onClick={() => { setDetailTicket(null); setAttachmentsTicket(detailTicket); setAttFileName(""); loadAttachments(detailTicket.id) }}>
                    <Paperclip className="h-3.5 w-3.5 ml-1 text-primary" /> المرفقات
                  </Button>
                  <Button variant="outline" size="sm" onClick={() => { setDetailTicket(null); setTechReportTicket(detailTicket); loadTechReport(detailTicket.id) }}>
                    <ClipboardCheck className="h-3.5 w-3.5 ml-1 text-info" /> تقرير الفني
                  </Button>
                  <Button variant="outline" size="sm" onClick={() => { setDetailTicket(null); setStatusChangeTicket(detailTicket) }}>
                    <ArrowRightLeft className="h-3.5 w-3.5 ml-1" /> تغيير الحالة
                  </Button>
                  <Button variant="outline" size="sm" onClick={() => { setDetailTicket(null); setAssigneeChangeTicket(detailTicket) }}>
                    <UserCheck className="h-3.5 w-3.5 ml-1" /> تغيير المسؤول
                  </Button>
                  <Button variant="outline" size="sm" onClick={() => { setDetailTicket(null); setEditTicket({ ...detailTicket }) }}>
                    <Pencil className="h-3.5 w-3.5 ml-1" /> تعديل
                  </Button>
                  <Button variant="outline" size="sm" className="gap-1" onClick={() => {
                    setAiPrompt(`حلل التذكرة ${detailTicket.ticketNumber}: ${detailTicket.title}\nالوصف: ${detailTicket.description}\nالتصنيف: ${detailTicket.category}\nالأولوية: ${detailTicket.priority}\nاقترح حلولاً تقنية`)
                    setDetailTicket(null)
                    setAiOpen(true)
                  }}>
                    <Sparkles className="h-3.5 w-3.5 text-amber-500" /> تحليل AI
                  </Button>
                </div>
              </div>
            </>
          )}
        </SheetContent>
      </Sheet>

      {/* ════════ Edit Dialog ════════ */}
      <Dialog open={!!editTicket} onOpenChange={open => { if (!open) setEditTicket(null) }}>
        <DialogContent className="max-w-2xl p-0 gap-0 overflow-hidden" dir="rtl">
          <div className="dialog-header-brand p-5 pb-4">
            <DialogHeader>
              <DialogTitle className="flex items-center gap-2 text-lg font-bold" style={{ color: 'hsl(82 40% 25%)' }}>
                <div className="p-1.5 rounded-lg bg-primary/15"><Pencil className="h-5 w-5 text-primary" /></div>
                تعديل التذكرة {editTicket?.ticketNumber}
              </DialogTitle>
              <DialogDescription className="text-sm font-medium" style={{ color: 'hsl(82 35% 35%)' }}>تعديل بيانات التذكرة</DialogDescription>
            </DialogHeader>
          </div>
          {editTicket && (
            <div className="flex flex-col max-h-[65vh]">
               <Tabs value={editFormTab} onValueChange={setEditFormTab} className="flex flex-col flex-1">
                 <div className="px-5 pt-3">
                   <FormTabs
                     tabs={[
                       { id: "basic", label: "البيانات ومقدم الطلب", icon: FileText },
                       { id: "classification", label: "التصنيف والتعيين", icon: Tag },
                     ]}
                     activeTab={editFormTab}
                     onTabChange={setEditFormTab}
                   />
                 </div>
                <div className="flex-1 overflow-y-auto form-container px-5 py-4">
                  <TabsContent value="basic" className="space-y-4 mt-0">
                    <div>
                      <Label className="text-sm font-bold text-foreground">عنوان التذكرة <span className="text-destructive">*</span></Label>
                      <Input className="mt-1.5 text-foreground font-medium" value={editTicket.title} onChange={e => setEditTicket({ ...editTicket, title: e.target.value })} />
                    </div>
                    <div>
                      <Label className="text-sm font-bold text-foreground">التفاصيل</Label>
                      <Textarea className="mt-1.5 text-foreground font-medium" rows={3} value={editTicket.description || ""} onChange={e => setEditTicket({ ...editTicket, description: e.target.value })} />
                    </div>
                    <Separator className="my-2" />
                    <div className="grid grid-cols-3 gap-4" style={{ direction: 'rtl' }}>
                      <div>
                        <Label className="text-sm font-bold text-foreground">اسم مقدم الطلب <span className="text-destructive">*</span></Label>
                        <Input className="mt-1.5 text-foreground font-medium" value={editTicket.requester || ""} onChange={e => setEditTicket({ ...editTicket, requester: e.target.value })} />
                      </div>
                      <div>
                        <Label className="text-sm font-bold text-foreground">القسم</Label>
                        <Select value={editTicket.department || ""} onValueChange={v => setEditTicket({ ...editTicket, department: v })}>
                          <SelectTrigger className="mt-1.5 text-foreground font-medium"><SelectValue placeholder="اختر القسم" /></SelectTrigger>
                          <SelectContent>{departments.map(d => <SelectItem key={d} value={d}>{d}</SelectItem>)}</SelectContent>
                        </Select>
                      </div>
                      <div>
                        <Label className="text-sm font-bold text-foreground">رقم الجوال</Label>
                        <Input className="mt-1.5 text-foreground font-medium" value={editTicket.requesterPhone || ""} onChange={e => setEditTicket({ ...editTicket, requesterPhone: e.target.value })} />
                      </div>
                    </div>
                  </TabsContent>
                  <TabsContent value="classification" className="space-y-4 mt-0">
                    <div className="grid grid-cols-2 gap-4">
                      <div>
                        <Label className="text-sm font-bold text-foreground">التصنيف الرئيسي <span className="text-destructive">*</span></Label>
                        <Select value={editTicket.category} onValueChange={v => setEditTicket({ ...editTicket, category: v })}>
                          <SelectTrigger className="mt-1.5 text-foreground font-medium"><SelectValue /></SelectTrigger>
                          <SelectContent>{categoryList.map(c => <SelectItem key={c} value={c}>{c}</SelectItem>)}</SelectContent>
                        </Select>
                      </div>
                      <div>
                        <Label className="text-sm font-bold text-foreground">الأولوية</Label>
                        <Select value={editTicket.priority} onValueChange={v => setEditTicket({ ...editTicket, priority: v })}>
                          <SelectTrigger className="mt-1.5 text-foreground font-medium"><SelectValue /></SelectTrigger>
                          <SelectContent>{priorities.map(p => <SelectItem key={p} value={p}>{p}</SelectItem>)}</SelectContent>
                        </Select>
                      </div>
                    </div>
                    <div>
                      <Label className="text-sm font-bold text-foreground">تعيين الفني المسؤول</Label>
                      <Select value={editTicket.assignee || ""} onValueChange={v => setEditTicket({ ...editTicket, assignee: v })}>
                        <SelectTrigger className="mt-1.5 text-foreground font-medium"><SelectValue placeholder="تعيين تلقائي" /></SelectTrigger>
                        <SelectContent>{technicians.map(t => <SelectItem key={t.name} value={t.name}>{t.name} - {t.team}</SelectItem>)}</SelectContent>
                      </Select>
                    </div>
                    {editTicket.priority && (
                      <Card className="border-primary/20 bg-primary/5">
                        <CardContent className="p-3">
                          <p className="text-xs font-semibold text-primary flex items-center gap-1"><Timer className="h-3.5 w-3.5" /> مؤشرات SLA المتوقعة:</p>
                          <div className="grid grid-cols-2 gap-3 mt-2 text-xs">
                            <div className="bg-background/60 rounded-lg p-2 text-center border border-border/30">
                              <p className="text-muted-foreground">وقت الاستجابة</p>
                              <p className="font-bold text-foreground text-sm">{slaByPriority[editTicket.priority]?.response} ساعة</p>
                            </div>
                            <div className="bg-background/60 rounded-lg p-2 text-center border border-border/30">
                              <p className="text-muted-foreground">وقت الحل</p>
                              <p className="font-bold text-foreground text-sm">{slaByPriority[editTicket.priority]?.resolution} ساعة</p>
                            </div>
                          </div>
                        </CardContent>
                      </Card>
                    )}
                  </TabsContent>
                </div>
              </Tabs>
              <div className="border-t border-border/50 bg-muted/30 p-4 flex justify-end gap-2">
                <Button variant="outline" onClick={() => setEditTicket(null)}>إلغاء</Button>
                <Button onClick={handleEditSave} disabled={updateMutation.isPending} className="gap-1.5">
                  {updateMutation.isPending ? <Loader2 className="h-4 w-4 animate-spin" /> : <Pencil className="h-4 w-4" />}
                  حفظ التعديلات
                </Button>
              </div>
            </div>
          )}
        </DialogContent>
      </Dialog>

      {/* ════════ Status Change Dialog ════════ */}
      <Dialog open={!!statusChangeTicket} onOpenChange={open => { if (!open) setStatusChangeTicket(null) }}>
        <DialogContent className="w-[calc(100vw-2rem)] max-w-2xl p-0 gap-0 overflow-hidden" dir="rtl">
          <div className="dialog-header-brand p-5 pb-4">
            <DialogHeader>
              <DialogTitle className="flex items-center gap-2 text-lg font-bold" style={{ color: 'hsl(82 40% 25%)' }}>
                <div className="p-1.5 rounded-lg bg-info/15"><ArrowRightLeft className="h-5 w-5 text-info" /></div>
                تغيير حالة التذكرة
              </DialogTitle>
              <DialogDescription className="text-sm font-medium" style={{ color: 'hsl(82 35% 35%)' }}>اختر الحالة الجديدة للتذكرة</DialogDescription>
            </DialogHeader>
          </div>
          {statusChangeTicket && (
            <div className="flex flex-col max-h-[80vh] min-h-0">
              <div className="px-5 py-4 space-y-3 shrink-0">
                <Card className="border-border/50 bg-muted/30">
                  <CardContent className="p-3 text-xs space-y-1">
                    <p><span className="text-muted-foreground">التذكرة:</span> <span className="font-bold text-foreground">{statusChangeTicket.ticketNumber}</span></p>
                    <p><span className="text-muted-foreground">العنوان:</span> <span className="font-medium text-foreground">{statusChangeTicket.title}</span></p>
                    <p><span className="text-muted-foreground">الحالة الحالية:</span> <Badge className={cn("text-xs mr-1", statusColors[statusChangeTicket.status])}>{statusChangeTicket.status}</Badge></p>
                  </CardContent>
                </Card>
              </div>
              <ScrollArea className="flex-1 min-h-0 px-5 pb-4">
                <div className="space-y-4">
                  <div className="grid grid-cols-6 gap-2" style={{ direction: 'rtl' }}>
                    {statuses.map((s) => (
                      <div key={s} className={cn("rounded-xl border px-2 py-2 text-center text-[11px] font-bold transition-all", s === statusChangeTicket.status ? "bg-primary text-primary-foreground border-primary shadow-sm" : "bg-muted/50 text-muted-foreground border-border/50")}>
                        {s}
                      </div>
                    ))}
                  </div>
                  <Separator />
                  <div className="grid grid-cols-1 md:grid-cols-2 gap-2">
                    {statuses.filter(s => s !== statusChangeTicket.status).map(s => (
                      <Button key={s} variant="outline" className="justify-between gap-2 h-11 px-4" onClick={() => handleStatusChange(statusChangeTicket.id, s)}>
                        <Badge className={cn("text-xs", statusColors[s])}>{s}</Badge>
                        <ChevronRight className="h-4 w-4 text-muted-foreground" />
                      </Button>
                    ))}
                  </div>
                </div>
              </ScrollArea>
            </div>
          )}
        </DialogContent>
      </Dialog>

      {/* ════════ Assignee Change Dialog ════════ */}
      <Dialog open={!!assigneeChangeTicket} onOpenChange={open => { if (!open) setAssigneeChangeTicket(null) }}>
        <DialogContent className="max-w-md p-0 gap-0 overflow-hidden" dir="rtl">
          <div className="dialog-header-brand p-5 pb-4">
            <DialogHeader>
              <DialogTitle className="flex items-center gap-2 text-lg font-bold" style={{ color: 'hsl(82 40% 25%)' }}>
                <div className="p-1.5 rounded-lg bg-info/15"><UserCheck className="h-5 w-5 text-info" /></div>
                تعيين المسؤول
              </DialogTitle>
              <DialogDescription className="text-sm font-medium" style={{ color: 'hsl(82 35% 35%)' }}>اختر الفني المسؤول الجديد</DialogDescription>
            </DialogHeader>
          </div>
          {assigneeChangeTicket && (
            <div className="px-5 py-4 space-y-3">
              <Card className="border-border/50 bg-muted/30">
                <CardContent className="p-3 text-xs space-y-1">
                  <p><span className="text-muted-foreground">التذكرة:</span> <span className="font-bold text-foreground">{assigneeChangeTicket.ticketNumber}</span></p>
                  <p><span className="text-muted-foreground">المسؤول الحالي:</span> <span className="font-medium text-foreground">{assigneeChangeTicket.assignee || "غير معيّن"}</span></p>
                </CardContent>
              </Card>
              <Separator />
              <div className="flex flex-col gap-2">
                {technicians.filter(t => t.name !== assigneeChangeTicket.assignee).map(tech => (
                  <Button key={tech.name} variant="outline" className="justify-start gap-2 h-auto py-2.5" onClick={() => handleAssigneeChange(assigneeChangeTicket.id, tech.name)}>
                    <div className="w-8 h-8 rounded-full bg-info/10 flex items-center justify-center flex-shrink-0">
                      <UserCheck className="h-4 w-4 text-info" />
                    </div>
                    <div className="text-right">
                      <p className="text-sm font-medium text-foreground">{tech.name}</p>
                      <p className="text-[10px] text-muted-foreground">{tech.team} - {tech.specialty}</p>
                    </div>
                  </Button>
                ))}
              </div>
            </div>
          )}
        </DialogContent>
      </Dialog>

      {/* ════════ AI Analysis Panel ════════ */}
      <Dialog open={aiOpen} onOpenChange={setAiOpen}>
        <DialogContent className="max-w-2xl p-0 gap-0 overflow-hidden" dir="rtl">
          <div className="bg-gradient-to-l from-amber-500 to-amber-600 p-5 pb-4">
            <DialogHeader>
              <DialogTitle className="flex items-center gap-2 text-lg text-white">
                <div className="p-1.5 rounded-lg bg-white/20"><Sparkles className="h-5 w-5" /></div>
                التحليل الذكي للدعم الفني
              </DialogTitle>
              <DialogDescription className="text-white/80 text-sm">استخدم الذكاء الاصطناعي لتحليل التذاكر واقتراح تحسينات</DialogDescription>
            </DialogHeader>
          </div>
          <div className="flex flex-col max-h-[65vh]">
            <div className="flex-1 overflow-y-auto px-5 py-4 space-y-4">
              <div className="space-y-2">
                <Label className="text-sm font-semibold">اسأل الذكاء الاصطناعي</Label>
                <Textarea value={aiPrompt} onChange={e => setAiPrompt(e.target.value)} placeholder="مثال: حلل أنماط التذاكر واقترح تحسينات..." rows={3} />
              </div>
              <div className="grid grid-cols-2 gap-2">
                {[
                  "حلل أنماط التذاكر المتكررة واقترح حلولاً وقائية",
                  "قيّم أداء فريق الدعم وتوزيع العمل",
                  "اقترح تحسينات لتقليل وقت الحل",
                  "حلل مؤشرات SLA واقترح تعديلات",
                ].map((p, i) => (
                  <Badge key={i} variant="outline" className="cursor-pointer hover:bg-amber-50 hover:border-amber-300 text-[11px] py-1.5 justify-center transition-colors" onClick={() => setAiPrompt(p)}>
                    <Brain className="h-3 w-3 ml-1 text-amber-500" />
                    {p.slice(0, 35)}...
                  </Badge>
                ))}
              </div>
              <Button onClick={() => handleAIAnalysis()} disabled={aiLoading || !aiPrompt.trim()} className="w-full gap-2 bg-amber-500 hover:bg-amber-600 text-white">
                {aiLoading ? <Loader2 className="h-4 w-4 animate-spin" /> : <Brain className="h-4 w-4" />}
                {aiLoading ? "جاري التحليل..." : "بدء التحليل"}
              </Button>
              {aiResult && (
                <Card className="border-amber-200 bg-amber-50/50">
                  <CardContent className="p-4">
                    <h4 className="text-sm font-bold flex items-center gap-2 mb-3"><CheckCircle2 className="h-4 w-4 text-success" /> نتيجة التحليل</h4>
                    <div className="text-sm leading-relaxed bg-background rounded-lg p-4 border max-h-80 overflow-y-auto prose prose-sm max-w-none">
                      <ReactMarkdown>{aiResult}</ReactMarkdown>
                    </div>
                  </CardContent>
                </Card>
              )}
            </div>
            <div className="border-t border-border/50 bg-muted/30 p-4 flex justify-end">
              <Button variant="outline" onClick={() => setAiOpen(false)}>إغلاق</Button>
            </div>
          </div>
        </DialogContent>
      </Dialog>

      {/* ════════ Delete Confirm ════════ */}
      <ConfirmDialog
        open={!!deleteConfirm}
        onOpenChange={open => { if (!open) setDeleteConfirm(null) }}
        title="حذف التذكرة"
        description="هل أنت متأكد من حذف هذه التذكرة؟ لا يمكن التراجع عن هذا الإجراء."
        onConfirm={() => deleteConfirm && handleDelete(deleteConfirm)}
        confirmText="حذف"
        variant="danger"
      />

      {/* ════════ Replies Dialog ════════ */}
      <Dialog open={!!repliesTicket} onOpenChange={open => { if (!open) setRepliesTicket(null) }}>
        <DialogContent className="max-w-2xl p-0 gap-0 overflow-hidden" dir="rtl">
          <div className="dialog-header-brand p-5 pb-4">
            <DialogHeader>
              <DialogTitle className="flex items-center gap-2 text-lg font-bold" style={{ color: 'hsl(82 40% 25%)' }}>
                <div className="p-1.5 rounded-lg bg-primary/15"><MessageCircle className="h-5 w-5 text-primary" /></div>
                الردود والتعليقات - {repliesTicket?.ticketNumber}
              </DialogTitle>
              <DialogDescription className="text-sm font-medium" style={{ color: 'hsl(82 35% 35%)' }}>
                {repliesTicket?.title} • <Badge className={cn("text-[10px]", statusColors[repliesTicket?.status || ""])}>{repliesTicket?.status}</Badge>
              </DialogDescription>
            </DialogHeader>
          </div>

          {/* Ticket summary bar */}
          {repliesTicket && (
            <div className="px-5 pt-3 pb-0">
              <div className="grid grid-cols-4 gap-2 text-center">
                <div className="bg-muted/40 rounded-lg p-2">
                  <p className="text-[10px] text-muted-foreground">التصنيف</p>
                  <p className="text-xs font-bold text-foreground">{repliesTicket.category}</p>
                </div>
                <div className="bg-muted/40 rounded-lg p-2">
                  <p className="text-[10px] text-muted-foreground">الأولوية</p>
                  <Badge className={cn("text-[10px]", priorityColors[repliesTicket.priority])}>{repliesTicket.priority}</Badge>
                </div>
                <div className="bg-muted/40 rounded-lg p-2">
                  <p className="text-[10px] text-muted-foreground">المسؤول</p>
                  <p className="text-xs font-bold text-foreground">{repliesTicket.assignee || "—"}</p>
                </div>
                <div className="bg-muted/40 rounded-lg p-2">
                  <p className="text-[10px] text-muted-foreground">عدد الردود</p>
                  <p className="text-xs font-bold text-primary">{replies.length}</p>
                </div>
              </div>
            </div>
          )}

          <div className="flex flex-col" style={{ maxHeight: '55vh' }}>
            <div className="flex-1 overflow-y-auto px-5 py-4 space-y-3">
              {repliesLoading ? (
                <div className="text-center py-8"><Loader2 className="h-6 w-6 animate-spin mx-auto text-primary" /></div>
              ) : replies.length === 0 ? (
                <div className="text-center py-10 text-muted-foreground">
                  <MessageCircle className="h-12 w-12 mx-auto mb-3 opacity-20" />
                  <p className="text-sm font-bold">لا توجد ردود بعد</p>
                  <p className="text-xs mt-1 opacity-70">ابدأ بإرسال أول رد أو استخدم الذكاء الاصطناعي لاقتراح حل</p>
                </div>
              ) : replies.map((r: any, idx: number) => (
                <div key={r.id} className={cn(
                  "rounded-xl p-3.5 border transition-all",
                  r.is_internal ? "bg-amber-50/60 border-amber-200/70" : "bg-background border-border/50 shadow-sm"
                )}>
                  <div className="flex items-start justify-between mb-2">
                    <div className="flex items-center gap-2">
                      <div className={cn("w-8 h-8 rounded-full flex items-center justify-center text-xs font-bold",
                        r.sender_role === "فني" ? "bg-info/15 text-info" :
                        r.sender_role === "مدير" ? "bg-primary/15 text-primary" :
                        r.sender_role === "مستخدم" ? "bg-secondary/15 text-secondary" : "bg-muted text-muted-foreground"
                      )}>
                        {r.sender_name?.charAt(0) || "؟"}
                      </div>
                      <div>
                        <div className="flex items-center gap-1.5">
                          <span className="text-sm font-bold text-foreground">{r.sender_name}</span>
                          <Badge variant="outline" className="text-[9px] py-0">{r.sender_role || "فني"}</Badge>
                          {r.is_internal && (
                            <Badge className="text-[9px] py-0 bg-amber-100 text-amber-700 border-amber-300 gap-0.5">
                              <Shield className="h-2.5 w-2.5" /> داخلي
                            </Badge>
                          )}
                        </div>
                        <span className="text-[10px] text-muted-foreground">{formatDateTime(r.created_at)}</span>
                      </div>
                    </div>
                    <div className="flex items-center gap-1">
                      <span className="text-[9px] text-muted-foreground/60">#{idx + 1}</span>
                      <Button
                        variant="ghost"
                        size="icon"
                        className="h-6 w-6 text-muted-foreground/50 hover:text-destructive"
                        onClick={() => handleDeleteReply(r.id)}
                        disabled={replyDeleting === r.id}
                      >
                        {replyDeleting === r.id ? <Loader2 className="h-3 w-3 animate-spin" /> : <Trash2 className="h-3 w-3" />}
                      </Button>
                    </div>
                  </div>
                  <p className="text-sm text-foreground leading-relaxed pr-10 whitespace-pre-wrap">{r.message}</p>
                  {/* Reply attachment */}
                  {r.attachment_url && (
                    <div className="mt-2 pr-10">
                      {r.attachment_type?.startsWith("image/") ? (
                        <a href={r.attachment_url} target="_blank" rel="noopener noreferrer" className="block">
                          <img src={r.attachment_url} alt={r.attachment_name || "مرفق"} className="max-w-[200px] max-h-[150px] rounded-lg border border-border/50 object-cover hover:opacity-80 transition-opacity" />
                          <span className="text-[10px] text-muted-foreground mt-1 block">{r.attachment_name}</span>
                        </a>
                      ) : (
                        <a href={r.attachment_url} target="_blank" rel="noopener noreferrer"
                          className="inline-flex items-center gap-2 px-3 py-2 rounded-lg border border-border/50 bg-muted/30 hover:bg-muted/50 transition-colors text-sm">
                          <FileText className="h-4 w-4 text-primary" />
                          <span className="text-foreground font-medium">{r.attachment_name || "مرفق"}</span>
                          {r.attachment_size && <span className="text-[10px] text-muted-foreground">({(r.attachment_size / 1024).toFixed(0)} KB)</span>}
                          <Download className="h-3.5 w-3.5 text-muted-foreground" />
                        </a>
                      )}
                    </div>
                  )}
                </div>
              ))}
            </div>

            {/* Reply input area */}
            <div className="border-t border-border/50 bg-muted/20 p-4 space-y-3">
              <div className="grid grid-cols-3 gap-3" style={{ direction: 'rtl' }}>
                <div>
                  <Label className="text-xs font-bold text-foreground">اسم المرسل <span className="text-destructive">*</span></Label>
                  <Input className="mt-1 text-foreground font-medium" placeholder="الاسم" value={replySender} onChange={e => setReplySender(e.target.value)} />
                </div>
                <div>
                  <Label className="text-xs font-bold text-foreground">الدور</Label>
                  <Select value={replySenderRole} onValueChange={setReplySenderRole}>
                    <SelectTrigger className="mt-1 text-foreground font-medium"><SelectValue /></SelectTrigger>
                    <SelectContent>
                      {["فني", "مدير", "مستخدم", "مشرف"].map(r => <SelectItem key={r} value={r}>{r}</SelectItem>)}
                    </SelectContent>
                  </Select>
                </div>
                <div className="flex items-end">
                  <label className="flex items-center gap-1.5 text-xs font-medium cursor-pointer pb-2.5">
                    <input type="checkbox" checked={replyInternal} onChange={e => setReplyInternal(e.target.checked)} className="rounded border-border accent-amber-500" />
                    <Shield className="h-3.5 w-3.5 text-amber-500" /> ملاحظة داخلية
                  </label>
                </div>
              </div>
              {/* Attachment preview */}
              {replyAttachFile && (
                <div className="flex items-center gap-2 px-2 py-1.5 rounded-lg border border-primary/20 bg-primary/5">
                  {replyAttachPreview ? (
                    <img src={replyAttachPreview} alt="" className="w-10 h-10 rounded object-cover border border-border/50" />
                  ) : (
                    <div className="w-10 h-10 rounded bg-muted flex items-center justify-center"><FileText className="h-5 w-5 text-primary" /></div>
                  )}
                  <div className="flex-1 min-w-0">
                    <p className="text-xs font-medium text-foreground truncate">{replyAttachFile.name}</p>
                    <p className="text-[10px] text-muted-foreground">{(replyAttachFile.size / 1024).toFixed(0)} KB</p>
                  </div>
                  <Button variant="ghost" size="icon" className="h-6 w-6 text-destructive/60 hover:text-destructive" onClick={() => {
                    if (replyAttachPreview) URL.revokeObjectURL(replyAttachPreview)
                    setReplyAttachFile(null); setReplyAttachPreview(null)
                  }}><XCircle className="h-4 w-4" /></Button>
                </div>
              )}
              <div className="flex gap-2">
                <div className="flex-1 relative">
                  <Textarea className="text-foreground font-medium pr-3" placeholder="اكتب ردك هنا..." rows={2} value={replyText} onChange={e => setReplyText(e.target.value)} />
                </div>
                <div className="flex flex-col gap-1.5 self-end">
                  <Button
                    variant="outline"
                    size="sm"
                    className="gap-1 text-[11px] h-8"
                    onClick={() => {
                      const input = document.createElement("input")
                      input.type = "file"
                      input.accept = "image/*,.pdf,.doc,.docx,.xls,.xlsx,.txt"
                      input.onchange = (e: any) => {
                        const file = e.target.files?.[0]
                        if (!file) return
                        setReplyAttachFile(file)
                        if (file.type.startsWith("image/")) {
                          setReplyAttachPreview(URL.createObjectURL(file))
                        } else {
                          setReplyAttachPreview(null)
                        }
                      }
                      input.click()
                    }}
                  >
                    <Paperclip className="h-3 w-3" /> مرفق
                  </Button>
                  <Button
                    variant="outline"
                    size="sm"
                    className="gap-1 text-[11px] h-8 text-amber-600 border-amber-200 hover:bg-amber-50"
                    onClick={handleAISuggestReply}
                    disabled={aiReplyLoading}
                  >
                    {aiReplyLoading ? <Loader2 className="h-3 w-3 animate-spin" /> : <Sparkles className="h-3 w-3" />}
                    رد ذكي
                  </Button>
                  <Button size="sm" className="gap-1 h-8" onClick={handleSendReply} disabled={!replyText.trim() || !replySender.trim()}>
                    <Send className="h-3.5 w-3.5" /> إرسال
                  </Button>
                </div>
              </div>
            </div>
          </div>
        </DialogContent>
      </Dialog>

      {/* ════════ Ticket Attachments Dialog ════════ */}
      <Dialog open={!!attachmentsTicket} onOpenChange={open => { if (!open) setAttachmentsTicket(null) }}>
        <DialogContent className="max-w-lg p-0 gap-0 overflow-hidden" dir="rtl">
          <div className="dialog-header-brand p-5 pb-4">
            <DialogHeader>
              <DialogTitle className="flex items-center gap-2 text-lg font-bold" style={{ color: 'hsl(82 40% 25%)' }}>
                <div className="p-1.5 rounded-lg bg-primary/15"><Paperclip className="h-5 w-5 text-primary" /></div>
                مرفقات التذكرة - {attachmentsTicket?.ticketNumber}
              </DialogTitle>
              <DialogDescription className="text-sm font-medium" style={{ color: 'hsl(82 35% 35%)' }}>إدارة مرفقات التذكرة</DialogDescription>
            </DialogHeader>
          </div>
          <div className="flex flex-col max-h-[60vh]">
            <div className="flex-1 overflow-y-auto px-5 py-4 space-y-3">
              {ticketAttLoading ? (
                <div className="text-center py-8"><Loader2 className="h-6 w-6 animate-spin mx-auto text-primary" /></div>
              ) : ticketAttachments.length === 0 ? (
                <div className="text-center py-8 text-muted-foreground">
                  <Paperclip className="h-10 w-10 mx-auto mb-3 opacity-30" />
                  <p className="text-sm font-medium">لا توجد مرفقات</p>
                </div>
              ) : ticketAttachments.map((att: any) => (
                <Card key={att.id} className="border-border/50 shadow-sm">
                  <CardContent className="p-3 flex items-center gap-3">
                    <div className="w-10 h-10 rounded-lg bg-primary/10 flex items-center justify-center flex-shrink-0">
                      {att.file_type?.startsWith("image") ? <Image className="h-5 w-5 text-primary" /> : <FileText className="h-5 w-5 text-primary" />}
                    </div>
                    <div className="flex-1 min-w-0">
                      <p className="text-sm font-semibold text-foreground truncate">{att.file_name}</p>
                      <p className="text-[10px] text-muted-foreground mt-0.5">
                        {att.uploaded_by || "—"} • {att.file_size ? `${(att.file_size / 1024).toFixed(0)} KB` : "—"} • {formatDateTime(att.created_at)}
                      </p>
                    </div>
                    <Button variant="ghost" size="icon" className="h-8 w-8 text-muted-foreground hover:text-destructive" onClick={() => handleDeleteAttachment(att.id)}>
                      <Trash2 className="h-4 w-4" />
                    </Button>
                  </CardContent>
                </Card>
              ))}
            </div>
            <div className="border-t border-border/50 bg-muted/30 p-4">
              <div className="flex items-end gap-3">
                <div className="flex-1">
                  <Label className="text-xs font-bold text-foreground">اسم المرفق (اختياري)</Label>
                  <Input className="mt-1 text-foreground" placeholder="وصف المرفق..." value={attFileName} onChange={e => setAttFileName(e.target.value)} />
                </div>
                <Button size="sm" className="gap-1.5 h-9" onClick={handleAddTicketAttachment}>
                  <Upload className="h-4 w-4" /> رفع مرفق
                </Button>
              </div>
            </div>
          </div>
        </DialogContent>
      </Dialog>

      {/* ════════ Close Ticket Dialog ════════ */}
      <Dialog open={!!closeTicket} onOpenChange={open => { if (!open) setCloseTicket(null) }}>
        <DialogContent className="max-w-md p-0 gap-0 overflow-hidden" dir="rtl">
          <div className="dialog-header-brand p-5 pb-4">
            <DialogHeader>
              <DialogTitle className="flex items-center gap-2 text-lg font-bold" style={{ color: 'hsl(82 40% 25%)' }}>
                <div className="p-1.5 rounded-lg bg-destructive/15"><Lock className="h-5 w-5 text-destructive" /></div>
                إغلاق التذكرة - {closeTicket?.ticketNumber}
              </DialogTitle>
              <DialogDescription className="text-sm font-medium" style={{ color: 'hsl(82 35% 35%)' }}>تأكيد إغلاق التذكرة مع بيان السبب</DialogDescription>
            </DialogHeader>
          </div>
          <div className="px-5 py-4 space-y-4">
            <div>
              <Label className="text-sm font-bold text-foreground">سبب الإغلاق <span className="text-destructive">*</span></Label>
              <Select value={closureReason} onValueChange={setClosureReason}>
                <SelectTrigger className="mt-1.5 text-foreground font-medium"><SelectValue placeholder="اختر سبب الإغلاق" /></SelectTrigger>
                <SelectContent>
                  {["تم حل المشكلة", "لم يعد ذا صلة", "مكرر", "لا يمكن إعادة إنتاجه", "رفض من المستخدم", "حل بديل", "أخرى"].map(r => (
                    <SelectItem key={r} value={r}>{r}</SelectItem>
                  ))}
                </SelectContent>
              </Select>
            </div>
            <div>
              <Label className="text-sm font-bold text-foreground">ملاحظات الإغلاق</Label>
              <Textarea className="mt-1.5 text-foreground" placeholder="أضف ملاحظات إضافية..." rows={3} value={closureNotes} onChange={e => setClosureNotes(e.target.value)} />
            </div>
            {closeTicket && (
              <Card className="border-border/50 bg-muted/30">
                <CardContent className="p-3 text-xs space-y-1">
                  <p><span className="text-muted-foreground">العنوان:</span> <span className="font-medium text-foreground">{closeTicket.title}</span></p>
                  <p><span className="text-muted-foreground">الحالة الحالية:</span> <Badge className={cn("text-xs mr-1", statusColors[closeTicket.status])}>{closeTicket.status}</Badge></p>
                  <p><span className="text-muted-foreground">المسؤول:</span> <span className="font-medium text-foreground">{closeTicket.assignee || "—"}</span></p>
                </CardContent>
              </Card>
            )}
          </div>
          <div className="border-t border-border/50 bg-muted/30 p-4 flex justify-end gap-2">
            <Button variant="outline" onClick={() => setCloseTicket(null)}>إلغاء</Button>
            <Button variant="destructive" className="gap-1.5" onClick={handleCloseTicket} disabled={!closureReason}>
              <Lock className="h-4 w-4" /> إغلاق التذكرة
            </Button>
          </div>
        </DialogContent>
      </Dialog>

      {/* ════════ Rating Dialog ════════ */}
      <Dialog open={!!rateTicket} onOpenChange={open => { if (!open) setRateTicket(null) }}>
        <DialogContent className="w-[calc(100vw-2rem)] max-w-lg p-0 gap-0 overflow-hidden" dir="rtl">
          <div className="dialog-header-brand p-5 pb-4">
            <DialogHeader>
              <DialogTitle className="flex items-center gap-2 text-lg font-bold" style={{ color: 'hsl(82 40% 25%)' }}>
                <div className="p-1.5 rounded-lg bg-amber-100"><Star className="h-5 w-5 text-amber-500" /></div>
                تقييم الخدمة - {rateTicket?.ticketNumber}
              </DialogTitle>
              <DialogDescription className="text-sm font-medium" style={{ color: 'hsl(82 35% 35%)' }}>قيّم مستوى الخدمة المقدمة من حيث الجودة والوقت والتعاون</DialogDescription>
            </DialogHeader>
          </div>
          <ScrollArea className="max-h-[60vh]">
            <div className="px-5 py-5 space-y-5">
              {/* Quality Rating */}
              {[
                { label: "جودة الحل", desc: "مدى فعالية ودقة الحل المقدم", value: qualityRating, setter: setQualityRating, icon: <Target className="h-4 w-4 text-primary" /> },
                { label: "سرعة الاستجابة", desc: "الالتزام بالوقت المتوقع للحل", value: timeRating, setter: setTimeRating, icon: <Timer className="h-4 w-4 text-info" /> },
                { label: "التعاون والتواصل", desc: "مستوى التواصل والاحترافية", value: cooperationRating, setter: setCooperationRating, icon: <UserCheck className="h-4 w-4 text-success" /> },
              ].map((criterion) => (
                <Card key={criterion.label} className="border-border/50">
                  <CardContent className="p-4">
                    <div className="flex items-center gap-2 mb-2">
                      {criterion.icon}
                      <div>
                        <p className="text-sm font-bold text-foreground">{criterion.label}</p>
                        <p className="text-[10px] text-muted-foreground">{criterion.desc}</p>
                      </div>
                    </div>
                    <div className="flex items-center gap-1.5 mt-2">
                      {[1, 2, 3, 4, 5].map(s => (
                        <button
                          key={s}
                          type="button"
                          className={cn("p-0.5 rounded-lg transition-all duration-200 hover:scale-110", s <= criterion.value ? "text-amber-400" : "text-muted-foreground/20")}
                          onClick={() => criterion.setter(s)}
                        >
                          <Star className={cn("h-7 w-7", s <= criterion.value && "fill-amber-400")} />
                        </button>
                      ))}
                      <span className="text-xs font-bold text-foreground mr-2">
                        {criterion.value === 0 && "—"}
                        {criterion.value === 1 && "ضعيف جداً"}
                        {criterion.value === 2 && "ضعيف"}
                        {criterion.value === 3 && "مقبول"}
                        {criterion.value === 4 && "جيد"}
                        {criterion.value === 5 && "ممتاز"}
                      </span>
                    </div>
                  </CardContent>
                </Card>
              ))}

              {/* Overall Score */}
              {qualityRating > 0 && timeRating > 0 && cooperationRating > 0 && (
                <Card className="border-primary/30 bg-primary/5">
                  <CardContent className="p-3 flex items-center justify-between">
                    <span className="text-sm font-bold text-foreground">المعدل العام</span>
                    <div className="flex items-center gap-2">
                      <span className="text-2xl font-bold text-primary">{((qualityRating + timeRating + cooperationRating) / 3).toFixed(1)}</span>
                      <span className="text-xs text-muted-foreground">/ 5</span>
                    </div>
                  </CardContent>
                </Card>
              )}

              <div>
                <Label className="text-sm font-bold text-foreground">ملاحظات إضافية</Label>
                <Textarea className="mt-1.5 text-foreground" placeholder="شاركنا رأيك لتحسين الخدمة..." rows={3} value={ratingFeedback} onChange={e => setRatingFeedback(e.target.value)} />
              </div>
              {existingRating && (
                <p className="text-xs text-muted-foreground text-center">⚠️ تم تقييم هذه التذكرة سابقاً - سيتم تحديث التقييم</p>
              )}
            </div>
          </ScrollArea>
          <div className="border-t border-border/50 bg-muted/30 p-4 flex justify-end gap-2">
            <Button variant="outline" onClick={() => setRateTicket(null)}>إلغاء</Button>
            <Button className="gap-1.5 bg-amber-500 hover:bg-amber-600 text-white" onClick={handleSubmitRating} disabled={qualityRating === 0 || timeRating === 0 || cooperationRating === 0}>
              <Star className="h-4 w-4" /> إرسال التقييم وإغلاق التذكرة
            </Button>
          </div>
        </DialogContent>
      </Dialog>

      {/* ════════ Technician Report Dialog ════════ */}
      <Dialog open={!!techReportTicket} onOpenChange={open => { if (!open) setTechReportTicket(null) }}>
        <DialogContent className="max-w-2xl p-0 gap-0 overflow-hidden" dir="rtl">
          <div className="dialog-header-brand p-5 pb-4">
            <DialogHeader>
              <DialogTitle className="flex items-center gap-2 text-lg font-bold" style={{ color: 'hsl(82 40% 25%)' }}>
                <div className="p-1.5 rounded-lg bg-info/15"><ClipboardCheck className="h-5 w-5 text-info" /></div>
                تقرير الفني المختص - {techReportTicket?.ticketNumber}
              </DialogTitle>
              <DialogDescription className="text-sm font-medium" style={{ color: 'hsl(82 35% 35%)' }}>
                {techReport ? "تعديل التقرير الفني" : "إنشاء تقرير فني جديد"} • {techReportTicket?.title}
              </DialogDescription>
            </DialogHeader>
          </div>
          {techReportLoading ? (
            <div className="text-center py-12"><Loader2 className="h-8 w-8 animate-spin mx-auto text-primary" /></div>
          ) : (
            <div className="flex flex-col" style={{ maxHeight: 'calc(80vh - 100px)' }}>
               <Tabs value={techFormTab} onValueChange={setTechFormTab} className="flex flex-col flex-1 min-h-0">
                 <div className="px-5 pt-3 shrink-0">
                   <FormTabs
                     tabs={[
                       { id: "diagnosis", label: "التشخيص والحل", icon: Wrench },
                       { id: "parts", label: "قطع الغيار والتكلفة", icon: Package },
                       { id: "prevention", label: "التحليل والتوصيات", icon: Shield },
                     ]}
                     activeTab={techFormTab}
                     onTabChange={setTechFormTab}
                   />
                 </div>
                <ScrollArea className="flex-1 min-h-0" style={{ maxHeight: 'calc(80vh - 220px)' }}>
                  <div className="px-5 py-4">
                  {/* Tab 1: Diagnosis & Solution */}
                  <TabsContent value="diagnosis" className="space-y-4 mt-0">
                    <div className="flex items-center justify-between">
                      <Label className="text-sm font-bold text-foreground">التشخيص الفني</Label>
                      <Button variant="outline" size="sm" className="gap-1 text-[11px] text-amber-600 border-amber-200 hover:bg-amber-50" onClick={handleTechAIDiagnosis} disabled={techAiLoading}>
                        {techAiLoading ? <Loader2 className="h-3 w-3 animate-spin" /> : <Sparkles className="h-3 w-3" />}
                        تشخيص ذكي AI
                      </Button>
                    </div>
                    <Textarea className="text-foreground font-medium" rows={3} placeholder="وصف المشكلة الفنية والفحص الأولي..." value={techDiagnosis} onChange={e => setTechDiagnosis(e.target.value)} />

                    <div>
                      <Label className="text-sm font-bold text-foreground">وصف الحل المطبق</Label>
                      <Textarea className="mt-1.5 text-foreground font-medium" rows={3} placeholder="الخطوات التي تم اتخاذها لحل المشكلة..." value={techSolutionDesc} onChange={e => setTechSolutionDesc(e.target.value)} />
                    </div>

                    <Separator className="my-2" />

                    <div>
                      <Label className="text-sm font-bold text-foreground mb-2 block">نوع الحل <span className="text-destructive">*</span></Label>
                      <div className="grid grid-cols-2 gap-3">
                        <button
                          type="button"
                          className={cn("p-3 rounded-xl border-2 text-center transition-all",
                            techSolutionType === "internal"
                              ? "border-success bg-success/10 shadow-sm"
                              : "border-border/50 bg-background hover:border-muted-foreground/30"
                          )}
                          onClick={() => setTechSolutionType("internal")}
                        >
                          <Wrench className={cn("h-6 w-6 mx-auto mb-1", techSolutionType === "internal" ? "text-success" : "text-muted-foreground")} />
                          <p className={cn("text-sm font-bold", techSolutionType === "internal" ? "text-success" : "text-foreground")}>حل داخلي</p>
                          <p className="text-[10px] text-muted-foreground mt-0.5">تم الحل بالموارد الداخلية</p>
                        </button>
                        <button
                          type="button"
                          className={cn("p-3 rounded-xl border-2 text-center transition-all",
                            techSolutionType === "external"
                              ? "border-warning bg-warning/10 shadow-sm"
                              : "border-border/50 bg-background hover:border-muted-foreground/30"
                          )}
                          onClick={() => setTechSolutionType("external")}
                        >
                          <ExternalLink className={cn("h-6 w-6 mx-auto mb-1", techSolutionType === "external" ? "text-warning" : "text-muted-foreground")} />
                          <p className={cn("text-sm font-bold", techSolutionType === "external" ? "text-warning" : "text-foreground")}>حل خارجي</p>
                          <p className="text-[10px] text-muted-foreground mt-0.5">يتطلب مزود خدمة خارجي</p>
                        </button>
                      </div>
                    </div>

                    {techSolutionType === "external" && (
                      <div className="grid grid-cols-2 gap-4 p-3 rounded-xl border border-warning/30 bg-warning/5">
                        <div>
                          <Label className="text-sm font-bold text-foreground">اسم المزود الخارجي</Label>
                          <Input className="mt-1.5 text-foreground font-medium" placeholder="اسم الشركة / المزود" value={techExternalVendor} onChange={e => setTechExternalVendor(e.target.value)} />
                        </div>
                        <div>
                          <Label className="text-sm font-bold text-foreground">رقم المرجع / أمر العمل</Label>
                          <Input className="mt-1.5 text-foreground font-medium" placeholder="رقم مرجعي" value={techExternalRef} onChange={e => setTechExternalRef(e.target.value)} />
                        </div>
                      </div>
                    )}

                    <div>
                      <Label className="text-sm font-bold text-foreground">ساعات العمل</Label>
                      <Input type="number" min={0} step={0.5} className="mt-1.5 text-foreground font-medium w-40" placeholder="0" value={techLaborHours || ""} onChange={e => setTechLaborHours(Number(e.target.value))} />
                    </div>
                  </TabsContent>

                  {/* Tab 2: Spare Parts & Cost */}
                  <TabsContent value="parts" className="space-y-4 mt-0">
                    <div className="flex items-center justify-between">
                      <h4 className="text-sm font-bold text-foreground flex items-center gap-1.5"><Package className="h-4 w-4 text-info" /> قطع الغيار المستخدمة</h4>
                      <Badge variant="outline" className="text-xs font-bold">
                        {techSpareParts.length} قطعة
                      </Badge>
                    </div>

                    {/* Add part form */}
                    <Card className="border-border/50">
                      <CardContent className="p-3">
                        <div className="grid grid-cols-4 gap-3 items-end" style={{ direction: 'rtl' }}>
                          <div className="col-span-2">
                            <Label className="text-xs font-bold text-foreground">اسم القطعة</Label>
                            <Input className="mt-1 text-foreground font-medium text-sm" placeholder="مثال: هارد ديسك SSD 256GB" value={techNewPartName} onChange={e => setTechNewPartName(e.target.value)} />
                          </div>
                          <div>
                            <Label className="text-xs font-bold text-foreground">الكمية</Label>
                            <Input type="number" min={1} className="mt-1 text-foreground font-medium text-sm" value={techNewPartQty} onChange={e => setTechNewPartQty(Number(e.target.value))} />
                          </div>
                          <div>
                            <Label className="text-xs font-bold text-foreground">سعر الوحدة (ر.س)</Label>
                            <Input type="number" min={0} className="mt-1 text-foreground font-medium text-sm" value={techNewPartCost || ""} onChange={e => setTechNewPartCost(Number(e.target.value))} />
                          </div>
                        </div>
                        <Button variant="outline" size="sm" className="mt-3 gap-1.5" onClick={handleAddSparePart}>
                          <PlusCircle className="h-3.5 w-3.5 text-primary" /> إضافة قطعة
                        </Button>
                      </CardContent>
                    </Card>

                    {/* Parts list */}
                    {techSpareParts.length > 0 ? (
                      <div className="space-y-2">
                        {techSpareParts.map((part, idx) => (
                          <div key={idx} className="flex items-center justify-between p-3 rounded-xl border border-border/50 bg-background">
                            <div className="flex items-center gap-3">
                              <div className="w-8 h-8 rounded-lg bg-info/10 flex items-center justify-center">
                                <Package className="h-4 w-4 text-info" />
                              </div>
                              <div>
                                <p className="text-sm font-semibold text-foreground">{part.name}</p>
                                <p className="text-[10px] text-muted-foreground">{part.qty} × {part.unitCost.toLocaleString("ar-SA")} ر.س</p>
                              </div>
                            </div>
                            <div className="flex items-center gap-3">
                              <span className="text-sm font-bold text-foreground">{(part.qty * part.unitCost).toLocaleString("ar-SA")} ر.س</span>
                              <Button variant="ghost" size="icon" className="h-7 w-7 text-muted-foreground hover:text-destructive" onClick={() => handleRemoveSparePart(idx)}>
                                <Trash2 className="h-3.5 w-3.5" />
                              </Button>
                            </div>
                          </div>
                        ))}
                      </div>
                    ) : (
                      <div className="text-center py-6 text-muted-foreground">
                        <Package className="h-10 w-10 mx-auto mb-2 opacity-20" />
                        <p className="text-sm font-medium">لم تتم إضافة قطع غيار</p>
                        <p className="text-xs opacity-70">أضف القطع المستخدمة في الحل أعلاه</p>
                      </div>
                    )}

                    {/* Cost Summary */}
                    <Card className="border-primary/30 bg-primary/5">
                      <CardContent className="p-4">
                        <h4 className="text-sm font-bold text-foreground flex items-center gap-1.5 mb-3"><DollarSign className="h-4 w-4 text-primary" /> ملخص التكلفة التقديرية</h4>
                        <div className="space-y-2 text-sm">
                          <div className="flex justify-between">
                            <span className="text-muted-foreground">قطع الغيار ({techSpareParts.length})</span>
                            <span className="font-medium text-foreground">{techEstimatedCost.toLocaleString("ar-SA")} ر.س</span>
                          </div>
                          {techLaborHours > 0 && (
                            <div className="flex justify-between">
                              <span className="text-muted-foreground">ساعات العمل</span>
                              <span className="font-medium text-foreground">{techLaborHours} ساعة</span>
                            </div>
                          )}
                          <Separator />
                          <div className="flex justify-between">
                            <span className="font-bold text-foreground">الإجمالي التقديري</span>
                            <span className="font-bold text-primary text-lg">{techEstimatedCost.toLocaleString("ar-SA")} ر.س</span>
                          </div>
                        </div>
                      </CardContent>
                    </Card>
                  </TabsContent>

                  {/* Tab 3: Root Cause & Prevention & Attachments */}
                  <TabsContent value="prevention" className="space-y-4 mt-0">
                    <div>
                      <Label className="text-sm font-bold text-foreground">السبب الجذري للمشكلة</Label>
                      <Textarea className="mt-1.5 text-foreground font-medium" rows={3} placeholder="ما السبب الأساسي الذي أدى لهذه المشكلة..." value={techRootCause} onChange={e => setTechRootCause(e.target.value)} />
                    </div>
                    <div>
                      <Label className="text-sm font-bold text-foreground">التوصيات الوقائية</Label>
                      <Textarea className="mt-1.5 text-foreground font-medium" rows={3} placeholder="إجراءات مقترحة لمنع تكرار المشكلة..." value={techPreventive} onChange={e => setTechPreventive(e.target.value)} />
                    </div>

                    <Separator className="my-2" />

                    {/* Attachments Section */}
                    <div>
                      <Label className="text-sm font-bold text-foreground flex items-center gap-1.5 mb-2">
                        <Paperclip className="h-4 w-4 text-info" /> المرفقات
                      </Label>
                      <div
                        className="border-2 border-dashed border-border/60 rounded-xl p-4 text-center cursor-pointer hover:border-primary/40 hover:bg-primary/5 transition-all"
                        onClick={() => document.getElementById("tech-report-file-input")?.click()}
                      >
                        <Upload className="h-8 w-8 mx-auto mb-2 text-muted-foreground/50" />
                        <p className="text-sm font-medium text-muted-foreground">اضغط لإرفاق ملفات</p>
                        <p className="text-[10px] text-muted-foreground/70 mt-1">PDF, صور, مستندات — بحد أقصى 10 ميجابايت لكل ملف</p>
                        <input
                          id="tech-report-file-input"
                          type="file"
                          multiple
                          accept=".pdf,.png,.jpg,.jpeg,.doc,.docx,.xls,.xlsx"
                          className="hidden"
                          onChange={(e) => {
                            const files = Array.from(e.target.files || [])
                            const validFiles = files.filter(f => f.size <= 10 * 1024 * 1024)
                            if (validFiles.length < files.length) toast.error("بعض الملفات تجاوزت الحد الأقصى 10 ميجابايت")
                            setTechAttachments(prev => [...prev, ...validFiles])
                            e.target.value = ""
                          }}
                        />
                      </div>

                      {/* New attachments */}
                      {techAttachments.length > 0 && (
                        <div className="space-y-1.5 mt-3">
                          {techAttachments.map((file, idx) => (
                            <div key={idx} className="flex items-center justify-between p-2.5 rounded-lg border border-border/50 bg-background">
                              <div className="flex items-center gap-2.5">
                                <div className="w-8 h-8 rounded-lg bg-info/10 flex items-center justify-center">
                                  {file.type.startsWith("image/") ? <Image className="h-4 w-4 text-info" /> : <FileText className="h-4 w-4 text-info" />}
                                </div>
                                <div>
                                  <p className="text-xs font-semibold text-foreground truncate max-w-[200px]">{file.name}</p>
                                  <p className="text-[10px] text-muted-foreground">{(file.size / 1024).toFixed(0)} KB</p>
                                </div>
                              </div>
                              <Button variant="ghost" size="icon" className="h-7 w-7 text-muted-foreground hover:text-destructive" onClick={() => setTechAttachments(prev => prev.filter((_, i) => i !== idx))}>
                                <Trash2 className="h-3.5 w-3.5" />
                              </Button>
                            </div>
                          ))}
                        </div>
                      )}
                    </div>

                    {/* Summary card */}
                    <Card className="border-border/50 bg-muted/30">
                      <CardContent className="p-3 space-y-2 text-xs">
                        <p className="font-bold text-foreground">ملخص التقرير</p>
                        <div className="grid grid-cols-2 gap-2">
                          <div><span className="text-muted-foreground">نوع الحل:</span> <Badge className={cn("text-[10px] mr-1", techSolutionType === "external" ? "bg-warning/15 text-warning" : "bg-success/15 text-success")}>{techSolutionType === "external" ? "خارجي" : "داخلي"}</Badge></div>
                          <div><span className="text-muted-foreground">قطع الغيار:</span> <span className="font-medium text-foreground">{techSpareParts.length} قطعة</span></div>
                          <div><span className="text-muted-foreground">التكلفة:</span> <span className="font-bold text-primary">{techEstimatedCost.toLocaleString("ar-SA")} ر.س</span></div>
                          <div><span className="text-muted-foreground">ساعات العمل:</span> <span className="font-medium text-foreground">{techLaborHours || "—"}</span></div>
                          <div><span className="text-muted-foreground">المرفقات:</span> <span className="font-medium text-foreground">{techAttachments.length} ملف</span></div>
                          {techSolutionType === "external" && techExternalVendor && (
                            <div className="col-span-2"><span className="text-muted-foreground">المزود:</span> <span className="font-medium text-foreground">{techExternalVendor}</span></div>
                          )}
                        </div>
                      </CardContent>
                    </Card>
                  </TabsContent>
                  </div>
                </ScrollArea>
              </Tabs>
              <div className="border-t border-border/50 bg-muted/30 p-4 flex justify-end gap-2 shrink-0">
                <Button variant="outline" onClick={() => setTechReportTicket(null)}>إلغاء</Button>
                <Button onClick={handleSaveTechReport} className="gap-1.5">
                  <ClipboardCheck className="h-4 w-4" /> {techReport ? "تحديث التقرير" : "حفظ التقرير"}
                </Button>
              </div>
            </div>
          )}
        </DialogContent>
      </Dialog>
      </Layout>
  )
}
