import { Layout } from "@/components/Layout"
import { Card, CardContent, CardHeader, CardTitle } from "@/components/ui/card"
import { Badge } from "@/components/ui/badge"
import { Button } from "@/components/ui/button"
import { Input } from "@/components/ui/input"
import { Label } from "@/components/ui/label"
import { Textarea } from "@/components/ui/textarea"
import { Table, TableBody, TableCell, TableHead, TableHeader, TableRow } from "@/components/ui/table"
import { Tabs, TabsContent, TabsList, TabsTrigger } from "@/components/ui/tabs"
import { FormTabs } from "@/components/ui/form-tabs"
import { StatCard } from "@/components/StatCard"
import { Dialog, DialogContent, DialogHeader, DialogTitle, DialogFooter } from "@/components/ui/dialog"
import { Select, SelectContent, SelectItem, SelectTrigger, SelectValue } from "@/components/ui/select"
import { Sheet, SheetContent, SheetHeader, SheetTitle } from "@/components/ui/sheet"
import { Separator } from "@/components/ui/separator"
import { Progress } from "@/components/ui/progress"
import {
  Plus, Search, Clock, CheckCircle2, AlertTriangle,
  Headphones, Laptop, Wifi, Server, HardDrive, RefreshCw,
  Eye, Pencil, Trash2, UserCheck, ArrowRightLeft,
  MessageSquare, Calendar, User, Building2, Tag,
  Sparkles, Loader2, TrendingUp, BarChart3, Timer,
  Shield, Zap, ChevronRight, Activity, Target,
  FileText, Send, Brain, AlertCircle, ArrowUp, ArrowDown, Lightbulb} from "lucide-react"
import { useState, useMemo, useCallback } from "react"
import { cn } from "@/lib/utils"
import { toast } from "@/components/ui/sonner"
import { ConfirmDialog } from "@/components/ConfirmDialog"
import { RowActionsMenu } from "@/components/RowActionsMenu"
import { supabase } from "@/integrations/supabase/client"
import { useNavigate } from "react-router-dom"
import { PageAIAnalysisPanel, type AIQuickAction } from "@/components/fixed-assets/PageAIAnalysisPanel"

// ─── Types ───
interface TicketNote {
  text: string
  date: string
  author: string
  type: "comment" | "status_change" | "assignment" | "system"
}

interface SLAInfo {
  responseTime: number // hours
  resolutionTime: number // hours
  responseDeadline: string
  resolutionDeadline: string
  responseBreached: boolean
  resolutionBreached: boolean
}

export interface Ticket {
  id: string
  title: string
  description: string
  requester: string
  requesterEmail: string
  requesterPhone: string
  department: string
  priority: "حرجة" | "عالية" | "متوسطة" | "منخفضة"
  status: "جديدة" | "مفتوحة" | "قيد التنفيذ" | "بانتظار الرد" | "تم الحل" | "مغلقة"
  category: string
  subCategory: string
  created: string
  updated: string
  assignee: string
  assigneeTeam: string
  notes: TicketNote[]
  sla: SLAInfo
  resolution: string
  satisfaction: number | null
  tags: string[]
  relatedTickets: string[]
  attachments: number
}

// ─── Constants ───
export const priorities: Ticket["priority"][] = ["حرجة", "عالية", "متوسطة", "منخفضة"]
export const statuses: Ticket["status"][] = ["جديدة", "مفتوحة", "قيد التنفيذ", "بانتظار الرد", "تم الحل", "مغلقة"]
export const categoryList = ["أجهزة", "شبكات", "برمجيات", "حسابات", "بريد إلكتروني", "طابعات", "أمن معلومات", "أخرى"]
export const subCategories: Record<string, string[]> = {
  "أجهزة": ["كمبيوتر مكتبي", "لابتوب", "شاشة", "لوحة مفاتيح/ماوس", "أخرى"],
  "شبكات": ["انقطاع الشبكة", "بطء الاتصال", "VPN", "Wi-Fi", "أخرى"],
  "برمجيات": ["تثبيت", "تحديث", "ترخيص", "خطأ برمجي", "أخرى"],
  "حسابات": ["إنشاء حساب", "إعادة كلمة مرور", "صلاحيات", "تعطيل حساب", "أخرى"],
  "بريد إلكتروني": ["إعداد", "مشكلة إرسال/استقبال", "مساحة تخزين", "أخرى"],
  "طابعات": ["عطل", "تثبيت", "حبر/ورق", "مسح ضوئي", "أخرى"],
  "أمن معلومات": ["فيروسات", "اختراق", "تشفير", "نسخ احتياطي", "أخرى"],
  "أخرى": ["أخرى"],
}
export const departments = ["المالية", "الحسابات", "الموارد البشرية", "التسويق", "تقنية المعلومات", "الإدارة العامة", "التشغيل", "الأكاديمية"]
export const technicians = [
  { name: "خالد العتيبي", team: "فريق الدعم الميداني", specialty: "أجهزة" },
  { name: "محمد الشهري", team: "فريق البرمجيات", specialty: "برمجيات" },
  { name: "عبدالله الحربي", team: "فريق الشبكات", specialty: "شبكات" },
  { name: "فيصل الزهراني", team: "فريق الأمن", specialty: "أمن معلومات" },
  { name: "سلطان المالكي", team: "فريق الدعم الميداني", specialty: "أجهزة" },
]

export const priorityColors: Record<string, string> = {
  "حرجة": "bg-destructive/15 text-destructive border-destructive/30",
  "عالية": "bg-warning/15 text-warning border-warning/30",
  "متوسطة": "bg-info/15 text-info border-info/30",
  "منخفضة": "bg-muted text-muted-foreground border-border",
}

export const statusColors: Record<string, string> = {
  "جديدة": "bg-info/15 text-info",
  "مفتوحة": "bg-destructive/15 text-destructive",
  "قيد التنفيذ": "bg-warning/15 text-warning",
  "بانتظار الرد": "bg-accent text-accent-foreground",
  "تم الحل": "bg-success/15 text-success",
  "مغلقة": "bg-muted text-muted-foreground",
}

const slaByPriority: Record<string, { response: number; resolution: number }> = {
  "حرجة": { response: 0.5, resolution: 4 },
  "عالية": { response: 2, resolution: 8 },
  "متوسطة": { response: 4, resolution: 24 },
  "منخفضة": { response: 8, resolution: 48 },
}

function calcSLA(priority: string, created: string): SLAInfo {
  const sla = slaByPriority[priority] || slaByPriority["متوسطة"]
  const createdDate = new Date(created)
  const responseDeadline = new Date(createdDate.getTime() + sla.response * 3600000)
  const resolutionDeadline = new Date(createdDate.getTime() + sla.resolution * 3600000)
  const now = new Date()
  return {
    responseTime: sla.response,
    resolutionTime: sla.resolution,
    responseDeadline: responseDeadline.toISOString(),
    resolutionDeadline: resolutionDeadline.toISOString(),
    responseBreached: now > responseDeadline,
    resolutionBreached: now > resolutionDeadline,
  }
}

export const initialTickets: Ticket[] = [
  {
    id: "IT-2025-001", title: "عطل في جهاز الطباعة - المبنى A", description: "جهاز الطباعة في الطابق الثاني لا يعمل منذ الصباح، تم التأكد من التوصيلات الكهربائية وكابل USB. الجهاز يصدر صوت تشغيل لكن لا يظهر في قائمة الطابعات.",
    requester: "أحمد محمد", requesterEmail: "ahmed@org.sa", requesterPhone: "0551234567", department: "المالية",
    priority: "عالية", status: "مفتوحة", category: "طابعات", subCategory: "عطل",
    created: "2025-03-01T08:30:00", updated: "2025-03-01T09:15:00", assignee: "خالد العتيبي", assigneeTeam: "فريق الدعم الميداني",
    notes: [
      { text: "تم استلام البلاغ وتسجيله", date: "2025-03-01T08:30:00", author: "النظام", type: "system" },
      { text: "تم التواصل مع مقدم الطلب وتحديد موعد الزيارة", date: "2025-03-01T09:15:00", author: "خالد العتيبي", type: "comment" },
    ],
    sla: calcSLA("عالية", "2025-03-01T08:30:00"), resolution: "", satisfaction: null,
    tags: ["طابعة", "عطل أجهزة", "المبنى A"], relatedTickets: [], attachments: 2,
  },
  {
    id: "IT-2025-002", title: "طلب تثبيت برنامج محاسبة QuickBooks", description: "مطلوب تثبيت برنامج QuickBooks Desktop Pro على جهاز الموظفة مع تفعيل الترخيص وربطه بقاعدة البيانات المركزية.",
    requester: "سارة أحمد", requesterEmail: "sara@org.sa", requesterPhone: "0559876543", department: "الحسابات",
    priority: "متوسطة", status: "قيد التنفيذ", category: "برمجيات", subCategory: "تثبيت",
    created: "2025-03-02T10:00:00", updated: "2025-03-02T14:30:00", assignee: "محمد الشهري", assigneeTeam: "فريق البرمجيات",
    notes: [
      { text: "تم تحميل البرنامج وجاري التثبيت", date: "2025-03-02T14:30:00", author: "محمد الشهري", type: "comment" },
      { text: "تم تغيير الحالة إلى: قيد التنفيذ", date: "2025-03-02T11:00:00", author: "النظام", type: "status_change" },
    ],
    sla: calcSLA("متوسطة", "2025-03-02T10:00:00"), resolution: "", satisfaction: null,
    tags: ["برمجيات", "تثبيت", "QuickBooks"], relatedTickets: [], attachments: 1,
  },
  {
    id: "IT-2025-003", title: "انقطاع متكرر في الشبكة اللاسلكية", description: "انقطاع متكرر في الشبكة اللاسلكية في قاعة الاجتماعات الرئيسية مما يعيق عمل الاجتماعات والعروض التقديمية. المشكلة تتكرر عدة مرات يومياً.",
    requester: "فهد العمري", requesterEmail: "fahd@org.sa", requesterPhone: "0555551234", department: "الإدارة العامة",
    priority: "حرجة", status: "مفتوحة", category: "شبكات", subCategory: "Wi-Fi",
    created: "2025-03-03T07:00:00", updated: "2025-03-03T07:30:00", assignee: "عبدالله الحربي", assigneeTeam: "فريق الشبكات",
    notes: [
      { text: "بلاغ حرج - يؤثر على اجتماعات الإدارة العليا", date: "2025-03-03T07:00:00", author: "النظام", type: "system" },
    ],
    sla: calcSLA("حرجة", "2025-03-03T07:00:00"), resolution: "", satisfaction: null,
    tags: ["شبكات", "Wi-Fi", "قاعة اجتماعات", "حرج"], relatedTickets: [], attachments: 0,
  },
  {
    id: "IT-2025-004", title: "إعادة تعيين كلمة المرور", description: "الموظفة نسيت كلمة مرور حسابها في النظام المالي",
    requester: "نورة السالم", requesterEmail: "noura@org.sa", requesterPhone: "0558765432", department: "التسويق",
    priority: "منخفضة", status: "مغلقة", category: "حسابات", subCategory: "إعادة كلمة مرور",
    created: "2025-02-28T09:00:00", updated: "2025-02-28T10:00:00", assignee: "خالد العتيبي", assigneeTeam: "فريق الدعم الميداني",
    notes: [
      { text: "تم إعادة تعيين كلمة المرور وإرسال البيانات الجديدة بالبريد", date: "2025-02-28T09:30:00", author: "خالد العتيبي", type: "comment" },
      { text: "تم إغلاق التذكرة بعد تأكيد المستخدمة", date: "2025-02-28T10:00:00", author: "النظام", type: "status_change" },
    ],
    sla: calcSLA("منخفضة", "2025-02-28T09:00:00"), resolution: "تم إعادة تعيين كلمة المرور بنجاح وتم إبلاغ المستخدمة", satisfaction: 5,
    tags: ["حسابات", "كلمة مرور"], relatedTickets: [], attachments: 0,
  },
  {
    id: "IT-2025-005", title: "ترقية ذاكرة جهاز حاسب - قسم IT", description: "الجهاز بطيء جداً ويحتاج ترقية الذاكرة من 8GB إلى 16GB RAM. الجهاز مخصص لأعمال التطوير ويتأثر أداؤه بشكل كبير.",
    requester: "ياسر الدوسري", requesterEmail: "yaser@org.sa", requesterPhone: "0553216547", department: "تقنية المعلومات",
    priority: "متوسطة", status: "بانتظار الرد", category: "أجهزة", subCategory: "لابتوب",
    created: "2025-03-04T11:00:00", updated: "2025-03-05T08:00:00", assignee: "محمد الشهري", assigneeTeam: "فريق البرمجيات",
    notes: [
      { text: "تم طلب قطعة الذاكرة من المستودع", date: "2025-03-04T14:00:00", author: "محمد الشهري", type: "comment" },
      { text: "بانتظار وصول القطعة من المورد", date: "2025-03-05T08:00:00", author: "محمد الشهري", type: "comment" },
    ],
    sla: calcSLA("متوسطة", "2025-03-04T11:00:00"), resolution: "", satisfaction: null,
    tags: ["ترقية", "ذاكرة", "RAM"], relatedTickets: [], attachments: 1,
  },
  {
    id: "IT-2025-006", title: "إنشاء بريد إلكتروني لموظف جديد", description: "إنشاء حساب بريد إلكتروني رسمي وحساب Active Directory للموظف الجديد في قسم الموارد البشرية",
    requester: "هند الغامدي", requesterEmail: "hind@org.sa", requesterPhone: "0551239876", department: "الموارد البشرية",
    priority: "عالية", status: "تم الحل", category: "بريد إلكتروني", subCategory: "إعداد",
    created: "2025-02-25T13:00:00", updated: "2025-02-26T09:00:00", assignee: "عبدالله الحربي", assigneeTeam: "فريق الشبكات",
    notes: [
      { text: "تم إنشاء الحساب: newuser@org.sa", date: "2025-02-25T15:00:00", author: "عبدالله الحربي", type: "comment" },
      { text: "تم إنشاء حساب AD وإضافته للمجموعات المطلوبة", date: "2025-02-25T16:00:00", author: "عبدالله الحربي", type: "comment" },
      { text: "تم تسليم البيانات لقسم HR", date: "2025-02-26T09:00:00", author: "عبدالله الحربي", type: "comment" },
    ],
    sla: calcSLA("عالية", "2025-02-25T13:00:00"), resolution: "تم إنشاء جميع الحسابات المطلوبة وتسليم بيانات الدخول", satisfaction: 4,
    tags: ["بريد إلكتروني", "موظف جديد", "AD"], relatedTickets: [], attachments: 0,
  },
  {
    id: "IT-2025-007", title: "اشتباه في محاولة اختراق", description: "تنبيه من نظام الحماية بوجود محاولات دخول متكررة من IP غير معروف على خادم قاعدة البيانات",
    requester: "فيصل الزهراني", requesterEmail: "faisal@org.sa", requesterPhone: "0557654321", department: "تقنية المعلومات",
    priority: "حرجة", status: "قيد التنفيذ", category: "أمن معلومات", subCategory: "اختراق",
    created: "2025-03-05T06:00:00", updated: "2025-03-05T07:00:00", assignee: "فيصل الزهراني", assigneeTeam: "فريق الأمن",
    notes: [
      { text: "تم حظر الـ IP المشبوه وتفعيل المراقبة المكثفة", date: "2025-03-05T06:15:00", author: "فيصل الزهراني", type: "comment" },
      { text: "جاري تحليل سجلات الدخول للتأكد من عدم وجود اختراق فعلي", date: "2025-03-05T07:00:00", author: "فيصل الزهراني", type: "comment" },
    ],
    sla: calcSLA("حرجة", "2025-03-05T06:00:00"), resolution: "", satisfaction: null,
    tags: ["أمن معلومات", "اختراق", "حرج", "خادم"], relatedTickets: [], attachments: 3,
  },
]

// ─── Helper ───
export function generateId(tickets: Ticket[]): string {
  const year = new Date().getFullYear()
  const maxNum = tickets
    .map(t => parseInt(t.id.split("-").pop() || "0"))
    .reduce((a, b) => Math.max(a, b), 0)
  return `IT-${year}-${String(maxNum + 1).padStart(3, "0")}`
}

function todayStr(): string {
  return new Date().toISOString()
}

function formatDate(d: string) {
  return new Date(d).toLocaleDateString("ar-SA", { year: "numeric", month: "short", day: "numeric" })
}

function formatDateTime(d: string) {
  return new Date(d).toLocaleDateString("ar-SA", { year: "numeric", month: "short", day: "numeric", hour: "2-digit", minute: "2-digit" })
}

function timeAgo(d: string) {
  const diff = Date.now() - new Date(d).getTime()
  const hours = Math.floor(diff / 3600000)
  if (hours < 1) return "أقل من ساعة"
  if (hours < 24) return `${hours} ساعة`
  const days = Math.floor(hours / 24)
  return `${days} يوم`
}

// ─── Component ───
export default function ITSupportTickets() {
  const navigate = useNavigate()
  const [tickets, setTickets] = useState<Ticket[]>(initialTickets)
  const [search, setSearch] = useState("")
  const [activeTab, setActiveTab] = useState("all")
  const [selectedCategory, setSelectedCategory] = useState<string | null>(null)

  // Dialogs
  const [createOpen, setCreateOpen] = useState(false)
  const [detailTicket, setDetailTicket] = useState<Ticket | null>(null)
  const [editTicket, setEditTicket] = useState<Ticket | null>(null)
  const [deleteConfirm, setDeleteConfirm] = useState<string | null>(null)
  const [statusChangeTicket, setStatusChangeTicket] = useState<Ticket | null>(null)
  const [assigneeChangeTicket, setAssigneeChangeTicket] = useState<Ticket | null>(null)
  const [aiPanelOpen, setAiPanelOpen] = useState(false)

  // Create form state
  const [newTitle, setNewTitle] = useState("")
  const [newDesc, setNewDesc] = useState("")
  const [newRequester, setNewRequester] = useState("")
  const [newRequesterEmail, setNewRequesterEmail] = useState("")
  const [newRequesterPhone, setNewRequesterPhone] = useState("")
  const [newDept, setNewDept] = useState("")
  const [newPriority, setNewPriority] = useState<Ticket["priority"]>("متوسطة")
  const [newCategory, setNewCategory] = useState("")
  const [newSubCategory, setNewSubCategory] = useState("")
  const [newAssignee, setNewAssignee] = useState("")
  const [newTags, setNewTags] = useState("")

  // Note & AI
  const [newNote, setNewNote] = useState("")
  const [aiPrompt, setAiPrompt] = useState("")
  const [aiResult, setAiResult] = useState("")
  const [aiLoading, setAiLoading] = useState(false)

  // ─── Computed ───
  const filtered = useMemo(() => tickets.filter(t => {
    const matchSearch = !search || t.title.includes(search) || t.id.includes(search) || t.requester.includes(search) || t.tags.some(tag => tag.includes(search))
    const matchTab = activeTab === "all" ||
      (activeTab === "new" && t.status === "جديدة") ||
      (activeTab === "open" && t.status === "مفتوحة") ||
      (activeTab === "progress" && t.status === "قيد التنفيذ") ||
      (activeTab === "waiting" && t.status === "بانتظار الرد") ||
      (activeTab === "resolved" && t.status === "تم الحل") ||
      (activeTab === "closed" && t.status === "مغلقة")
    const matchCategory = !selectedCategory || t.category === selectedCategory
    return matchSearch && matchTab && matchCategory
  }), [tickets, search, activeTab, selectedCategory])

  const stats = useMemo(() => {
    const open = tickets.filter(t => ["جديدة", "مفتوحة"].includes(t.status)).length
    const inProgress = tickets.filter(t => ["قيد التنفيذ", "بانتظار الرد"].includes(t.status)).length
    const resolved = tickets.filter(t => ["تم الحل", "مغلقة"].includes(t.status)).length
    const breached = tickets.filter(t => t.sla.resolutionBreached && !["تم الحل", "مغلقة"].includes(t.status)).length
    const avgSatisfaction = tickets.filter(t => t.satisfaction !== null).reduce((a, t) => a + (t.satisfaction || 0), 0) / (tickets.filter(t => t.satisfaction !== null).length || 1)
    return { open, inProgress, resolved, breached, total: tickets.length, avgSatisfaction }
  }, [tickets])

  // ─── Handlers ───
  const resetCreateForm = useCallback(() => {
    setNewTitle(""); setNewDesc(""); setNewRequester(""); setNewRequesterEmail(""); setNewRequesterPhone("")
    setNewDept(""); setNewPriority("متوسطة"); setNewCategory(""); setNewSubCategory(""); setNewAssignee(""); setNewTags("")
  }, [])

  const handleCreate = useCallback(() => {
    if (!newTitle.trim() || !newRequester.trim() || !newDept || !newCategory) {
      toast.error("يرجى تعبئة جميع الحقول المطلوبة"); return
    }
    const tech = technicians.find(t => t.name === newAssignee)
    const now = todayStr()
    const ticket: Ticket = {
      id: generateId(tickets), title: newTitle.trim(), description: newDesc.trim(),
      requester: newRequester.trim(), requesterEmail: newRequesterEmail.trim(), requesterPhone: newRequesterPhone.trim(),
      department: newDept, priority: newPriority, status: "جديدة",
      category: newCategory, subCategory: newSubCategory || "أخرى",
      created: now, updated: now,
      assignee: newAssignee || "غير معيّن", assigneeTeam: tech?.team || "غير محدد",
      notes: [{ text: "تم إنشاء التذكرة", date: now, author: "النظام", type: "system" }],
      sla: calcSLA(newPriority, now), resolution: "", satisfaction: null,
      tags: newTags ? newTags.split(",").map(t => t.trim()).filter(Boolean) : [],
      relatedTickets: [], attachments: 0,
    }
    setTickets(prev => [ticket, ...prev])
    setCreateOpen(false)
    resetCreateForm()
    toast.success(`تم إنشاء التذكرة ${ticket.id} بنجاح`)
  }, [tickets, newTitle, newDesc, newRequester, newRequesterEmail, newRequesterPhone, newDept, newPriority, newCategory, newSubCategory, newAssignee, newTags, resetCreateForm])

  const handleStatusChange = useCallback((ticketId: string, newStatus: Ticket["status"]) => {
    const now = todayStr()
    setTickets(prev => prev.map(t => t.id === ticketId ? {
      ...t, status: newStatus, updated: now,
      notes: [...t.notes, { text: `تم تغيير الحالة إلى: ${newStatus}`, date: now, author: "النظام", type: "status_change" as const }]
    } : t))
    setStatusChangeTicket(null)
    toast.success(`تم تغيير حالة التذكرة إلى "${newStatus}"`)
  }, [])

  const handleAssigneeChange = useCallback((ticketId: string, newAssigneeVal: string) => {
    const now = todayStr()
    const tech = technicians.find(t => t.name === newAssigneeVal)
    setTickets(prev => prev.map(t => t.id === ticketId ? {
      ...t, assignee: newAssigneeVal, assigneeTeam: tech?.team || t.assigneeTeam, updated: now,
      notes: [...t.notes, { text: `تم تعيين "${newAssigneeVal}" كمسؤول`, date: now, author: "النظام", type: "assignment" as const }]
    } : t))
    setAssigneeChangeTicket(null)
    toast.success(`تم تعيين "${newAssigneeVal}" كمسؤول`)
  }, [])

  const handleDelete = useCallback((ticketId: string) => {
    setTickets(prev => prev.filter(t => t.id !== ticketId))
    setDeleteConfirm(null)
    toast.success("تم حذف التذكرة")
  }, [])

  const handleEditSave = useCallback(() => {
    if (!editTicket) return
    setTickets(prev => prev.map(t => t.id === editTicket.id ? { ...editTicket, updated: todayStr() } : t))
    setEditTicket(null)
    toast.success("تم تحديث التذكرة")
  }, [editTicket])

  const handleAddNote = useCallback(() => {
    if (!detailTicket || !newNote.trim()) return
    const note: TicketNote = { text: newNote.trim(), date: todayStr(), author: "المستخدم الحالي", type: "comment" }
    const updated = { ...detailTicket, notes: [...detailTicket.notes, note], updated: todayStr() }
    setTickets(prev => prev.map(t => t.id === updated.id ? updated : t))
    setDetailTicket(updated)
    setNewNote("")
    toast.success("تمت إضافة الملاحظة")
  }, [detailTicket, newNote])

  // AI Analysis
  const handleAIAnalysis = async (context?: string) => {
    setAiLoading(true)
    setAiResult("")
    const prompt = context || aiPrompt || "حلل تذاكر الدعم الفني الحالية واقترح تحسينات"
    try {
      const ticketsSummary = tickets.map(t => `[${t.id}] ${t.title} | الحالة: ${t.status} | الأولوية: ${t.priority} | التصنيف: ${t.category}`).join("\n")
      const { data, error } = await supabase.functions.invoke("it-support-ai", {
        body: { prompt, context: ticketsSummary, type: "analyze" }
      })
      if (error) throw error
      setAiResult(data?.result || data?.content || "لا توجد نتائج")
    } catch (err) {
      console.error("AI error:", err)
      toast.error("فشل في الاتصال بالذكاء الاصطناعي")
    } finally {
      setAiLoading(false)
    }
  }

  const noteTypeIcon = (type: string) => {
    switch (type) {
      case "status_change": return <ArrowRightLeft className="h-3 w-3 text-info" />
      case "assignment": return <UserCheck className="h-3 w-3 text-warning" />
      case "system": return <Activity className="h-3 w-3 text-muted-foreground" />
      default: return <MessageSquare className="h-3 w-3 text-primary" />
    }
  }

  const catIcons: Record<string, any> = {
    "أجهزة": Laptop, "شبكات": Wifi, "برمجيات": Server, "حسابات": HardDrive,
    "بريد إلكتروني": Send, "طابعات": FileText, "أمن معلومات": Shield, "أخرى": Tag,
  }

  const aiActions: AIQuickAction[] = [
    { id: "overview", label: "تحليل شامل", icon: TrendingUp, color: "text-blue-500", bgColor: "bg-blue-500/10", prompt: "قدم تحليلاً شاملاً لبيانات تقنية المعلومات" },
    { id: "performance", label: "تحليل الأداء", icon: BarChart3, color: "text-emerald-500", bgColor: "bg-emerald-500/10", prompt: "حلل مؤشرات الأداء وحدد نقاط التحسين" },
    { id: "recommendations", label: "توصيات ذكية", icon: Lightbulb, color: "text-amber-500", bgColor: "bg-amber-500/10", prompt: "قدم توصيات لتحسين الخدمات التقنية" },
  ]
  const buildContext = (actionId: string) => `الصفحة: تحليلات تذاكر الدعم`



  return (
    <Layout title="تذاكر الدعم الفني">
      <div className="p-6 space-y-6" dir="rtl">
        {/* Header */}
        <div className="flex items-center justify-between flex-wrap gap-3">
          <div className="flex items-center gap-3">
            <div className="p-2.5 rounded-xl bg-info/10">
              <Headphones className="h-6 w-6 text-info" />
            </div>
            <div>
              <h1 className="text-2xl font-bold text-foreground">مركز الدعم الفني</h1>
              <p className="text-sm text-muted-foreground">إدارة ومتابعة طلبات الدعم التقني وفق أفضل الممارسات (ITIL)</p>
            </div>
          </div>
          <div className="flex items-center gap-2">
            <Button variant="outline" className="gap-2" onClick={() => setAiPanelOpen(true)}>
              <Sparkles className="h-4 w-4 text-amber-500" />
              تحليل ذكي
            </Button>
            <Button className="gap-2" onClick={() => { resetCreateForm(); setCreateOpen(true) }}>
              <Plus className="h-4 w-4" />
              تذكرة جديدة
            </Button>
          </div>
        </div>

        {/* KPI Cards */}
        <div className="grid grid-cols-2 sm:grid-cols-3 lg:grid-cols-6 gap-3">
          <StatCard title="مفتوحة" value={stats.open} icon={AlertTriangle} variant="rose" />
          <StatCard title="قيد المعالجة" value={stats.inProgress} icon={RefreshCw} variant="warning" />
          <StatCard title="تم الحل" value={stats.resolved} icon={CheckCircle2} variant="green" />
          <StatCard title="تجاوز SLA" value={stats.breached} icon={Timer} variant="rose" />
          <StatCard title="الإجمالي" value={stats.total} icon={BarChart3} variant="info" />
          <StatCard title="رضا العملاء" value={`${stats.avgSatisfaction.toFixed(1)}/5`} icon={Target} variant="success" />
        </div>

        {/* SLA Overview */}
        <Card className="border-border/50">
          <CardHeader className="pb-2">
            <CardTitle className="text-sm flex items-center gap-2">
              <Shield className="h-4 w-4 text-info" />
              مؤشرات اتفاقية مستوى الخدمة (SLA)
            </CardTitle>
          </CardHeader>
          <CardContent>
            <div className="grid grid-cols-2 md:grid-cols-4 gap-4">
              {priorities.map(p => {
                const sla = slaByPriority[p]
                const active = tickets.filter(t => t.priority === p && !["تم الحل", "مغلقة"].includes(t.status))
                const breached = active.filter(t => t.sla.resolutionBreached).length
                const compliance = active.length > 0 ? Math.round(((active.length - breached) / active.length) * 100) : 100
                return (
                  <div key={p} className="space-y-2">
                    <div className="flex items-center justify-between">
                      <Badge className={cn("text-xs", priorityColors[p])}>{p}</Badge>
                      <span className="text-xs text-muted-foreground">استجابة: {sla.response}س | حل: {sla.resolution}س</span>
                    </div>
                    <Progress value={compliance} className="h-2" />
                    <p className="text-xs text-muted-foreground text-center">الالتزام: {compliance}% ({active.length} نشطة)</p>
                  </div>
                )
              })}
            </div>
          </CardContent>
        </Card>

        {/* Categories */}
        <div className="grid grid-cols-2 sm:grid-cols-4 lg:grid-cols-8 gap-2">
          {Object.entries(catIcons).map(([key, Icon]) => {
            const count = tickets.filter(t => t.category === key).length
            const isActive = selectedCategory === key
            return (
              <Card key={key}
                className={cn("border-border/50 hover:shadow-md transition-all cursor-pointer", isActive && "ring-2 ring-info border-info")}
                onClick={() => setSelectedCategory(isActive ? null : key)}>
                <CardContent className="p-3 text-center space-y-1">
                  <Icon className={cn("h-5 w-5 mx-auto", isActive ? "text-info" : "text-muted-foreground")} />
                  <p className="text-xs font-medium text-foreground truncate">{key}</p>
                  <Badge variant="secondary" className="text-[10px]">{count}</Badge>
                </CardContent>
              </Card>
            )
          })}
        </div>

        {/* Tickets Table */}
        <Card className="border-border/50">
          <CardHeader className="pb-3">
            <div className="flex items-center justify-between flex-wrap gap-3">
              <CardTitle className="text-lg">سجل التذاكر ({filtered.length})</CardTitle>
              <div className="relative">
                <Search className="absolute right-3 top-1/2 -translate-y-1/2 h-4 w-4 text-muted-foreground" />
                <Input placeholder="بحث بالرقم، العنوان، مقدم الطلب..." className="pr-9 w-72" value={search} onChange={e => setSearch(e.target.value)} />
              </div>
            </div>
          </CardHeader>
          <CardContent>
            <Tabs value={activeTab} onValueChange={setActiveTab}>
              <TabsList className="mb-4 flex-wrap">
                <TabsTrigger value="all">الكل ({tickets.length})</TabsTrigger>
                <TabsTrigger value="new">جديدة</TabsTrigger>
                <TabsTrigger value="open">مفتوحة</TabsTrigger>
                <TabsTrigger value="progress">قيد التنفيذ</TabsTrigger>
                <TabsTrigger value="waiting">بانتظار الرد</TabsTrigger>
                <TabsTrigger value="resolved">تم الحل</TabsTrigger>
                <TabsTrigger value="closed">مغلقة</TabsTrigger>
              </TabsList>
              <TabsContent value={activeTab}>
                <div className="rounded-lg border border-border overflow-hidden">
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
                        <TableHead className="text-right w-12"></TableHead>
                      </TableRow>
                    </TableHeader>
                    <TableBody>
                      {filtered.length === 0 ? (
                        <TableRow>
                          <TableCell colSpan={10} className="text-center py-12 text-muted-foreground">لا توجد تذاكر مطابقة</TableCell>
                        </TableRow>
                      ) : filtered.map(ticket => (
                        <TableRow key={ticket.id} className="hover:bg-muted/30 cursor-pointer group" onClick={() => setDetailTicket(ticket)}>
                          <TableCell className="font-mono text-sm font-medium text-primary">{ticket.id}</TableCell>
                          <TableCell>
                            <div className="max-w-[200px]">
                              <p className="font-medium truncate text-foreground">{ticket.title}</p>
                              <div className="flex gap-1 mt-0.5">
                                {ticket.tags.slice(0, 2).map((tag, i) => (
                                  <Badge key={i} variant="outline" className="text-[9px] py-0">{tag}</Badge>
                                ))}
                              </div>
                            </div>
                          </TableCell>
                          <TableCell>
                            <div>
                              <p className="text-sm">{ticket.requester}</p>
                              <p className="text-xs text-muted-foreground">{ticket.department}</p>
                            </div>
                          </TableCell>
                          <TableCell>
                            <Badge variant="outline" className="gap-1 text-xs">
                              {(() => { const CatIcon = catIcons[ticket.category] || Tag; return <CatIcon className="h-3 w-3" /> })()}
                              {ticket.category}
                            </Badge>
                          </TableCell>
                          <TableCell><Badge className={cn("text-xs", priorityColors[ticket.priority])}>{ticket.priority}</Badge></TableCell>
                          <TableCell><Badge className={cn("text-xs", statusColors[ticket.status])}>{ticket.status}</Badge></TableCell>
                          <TableCell>
                            {!["تم الحل", "مغلقة"].includes(ticket.status) ? (
                              <div className="flex items-center gap-1">
                                {ticket.sla.resolutionBreached ? (
                                  <Badge variant="destructive" className="text-[10px] gap-0.5"><AlertCircle className="h-3 w-3" />متجاوز</Badge>
                                ) : (
                                  <Badge variant="outline" className="text-[10px] text-success border-success/30">ضمن SLA</Badge>
                                )}
                              </div>
                            ) : (
                              <span className="text-xs text-muted-foreground">—</span>
                            )}
                          </TableCell>
                          <TableCell className="text-sm">{ticket.assignee}</TableCell>
                          <TableCell className="text-xs text-muted-foreground">{timeAgo(ticket.created)}</TableCell>
                          <TableCell onClick={e => e.stopPropagation()}>
                            <RowActionsMenu
                              onView={() => setDetailTicket(ticket)}
                              onEdit={() => setEditTicket({ ...ticket })}
                              onDelete={() => setDeleteConfirm(ticket.id)}
                              extraActions={[
                                { label: "تغيير الحالة", icon: <ArrowRightLeft className="h-3.5 w-3.5" />, onClick: () => setStatusChangeTicket(ticket) },
                                { label: "تعيين المسؤول", icon: <UserCheck className="h-3.5 w-3.5" />, onClick: () => setAssigneeChangeTicket(ticket) },
                              ]}
                            />
                          </TableCell>
                        </TableRow>
                      ))}
                    </TableBody>
                  </Table>
                </div>
              </TabsContent>
            </Tabs>
          </CardContent>
        </Card>
      </div>

      {/* ════════ Create Ticket Dialog ════════ */}
      <Dialog open={createOpen} onOpenChange={setCreateOpen}>
        <DialogContent className="max-w-2xl max-h-[85vh] overflow-y-auto" dir="rtl">
          <DialogHeader>
            <DialogTitle className="flex items-center gap-2"><Plus className="h-5 w-5 text-info" /> إنشاء تذكرة دعم فني جديدة</DialogTitle>
          </DialogHeader>
          <Tabs defaultValue="basic" className="mt-2">
            <FormTabs
              tabs={[
                { id: "basic", label: "البيانات الأساسية", icon: FileText },
                { id: "requester", label: "بيانات مقدم الطلب", icon: User },
                { id: "classification", label: "التصنيف والتعيين", icon: Tag },
              ]}
              activeTab={"basic"}
              onTabChange={() => {}}
            />
            <TabsContent value="basic" className="space-y-4 mt-4">
              <div>
                <Label>عنوان التذكرة *</Label>
                <Input placeholder="وصف مختصر للمشكلة..." value={newTitle} onChange={e => setNewTitle(e.target.value)} />
              </div>
              <div>
                <Label>التفاصيل</Label>
                <Textarea placeholder="وصف تفصيلي للمشكلة أو الطلب مع الخطوات لإعادة الإنتاج..." rows={4} value={newDesc} onChange={e => setNewDesc(e.target.value)} />
              </div>
              <div>
                <Label>وسوم (مفصولة بفواصل)</Label>
                <Input placeholder="مثال: طابعة, عطل, مبنى A" value={newTags} onChange={e => setNewTags(e.target.value)} />
              </div>
            </TabsContent>
            <TabsContent value="requester" className="space-y-4 mt-4">
              <div className="grid grid-cols-2 gap-3">
                <div><Label>اسم مقدم الطلب *</Label><Input placeholder="الاسم الكامل" value={newRequester} onChange={e => setNewRequester(e.target.value)} /></div>
                <div><Label>القسم *</Label>
                  <Select value={newDept} onValueChange={setNewDept}>
                    <SelectTrigger><SelectValue placeholder="اختر القسم" /></SelectTrigger>
                    <SelectContent>{departments.map(d => <SelectItem key={d} value={d}>{d}</SelectItem>)}</SelectContent>
                  </Select>
                </div>
              </div>
              <div className="grid grid-cols-2 gap-3">
                <div><Label>البريد الإلكتروني</Label><Input type="email" placeholder="email@org.sa" value={newRequesterEmail} onChange={e => setNewRequesterEmail(e.target.value)} /></div>
                <div><Label>رقم الجوال</Label><Input placeholder="05XXXXXXXX" value={newRequesterPhone} onChange={e => setNewRequesterPhone(e.target.value)} /></div>
              </div>
            </TabsContent>
            <TabsContent value="classification" className="space-y-4 mt-4">
              <div className="grid grid-cols-2 gap-3">
                <div><Label>التصنيف الرئيسي *</Label>
                  <Select value={newCategory} onValueChange={v => { setNewCategory(v); setNewSubCategory("") }}>
                    <SelectTrigger><SelectValue placeholder="اختر التصنيف" /></SelectTrigger>
                    <SelectContent>{categoryList.map(c => <SelectItem key={c} value={c}>{c}</SelectItem>)}</SelectContent>
                  </Select>
                </div>
                <div><Label>التصنيف الفرعي</Label>
                  <Select value={newSubCategory} onValueChange={setNewSubCategory} disabled={!newCategory}>
                    <SelectTrigger><SelectValue placeholder="اختر" /></SelectTrigger>
                    <SelectContent>{(subCategories[newCategory] || []).map(s => <SelectItem key={s} value={s}>{s}</SelectItem>)}</SelectContent>
                  </Select>
                </div>
              </div>
              <div className="grid grid-cols-2 gap-3">
                <div><Label>الأولوية</Label>
                  <Select value={newPriority} onValueChange={v => setNewPriority(v as Ticket["priority"])}>
                    <SelectTrigger><SelectValue /></SelectTrigger>
                    <SelectContent>{priorities.map(p => <SelectItem key={p} value={p}>{p}</SelectItem>)}</SelectContent>
                  </Select>
                </div>
                <div><Label>تعيين الفني المسؤول</Label>
                  <Select value={newAssignee} onValueChange={setNewAssignee}>
                    <SelectTrigger><SelectValue placeholder="تعيين تلقائي" /></SelectTrigger>
                    <SelectContent>{technicians.map(t => <SelectItem key={t.name} value={t.name}>{t.name} - {t.team}</SelectItem>)}</SelectContent>
                  </Select>
                </div>
              </div>
              {newPriority && (
                <Card className="border-info/20 bg-info/5">
                  <CardContent className="p-3">
                    <p className="text-xs font-medium text-info flex items-center gap-1"><Timer className="h-3 w-3" /> مؤشرات SLA لهذه الأولوية:</p>
                    <p className="text-xs text-muted-foreground mt-1">
                      وقت الاستجابة: {slaByPriority[newPriority]?.response} ساعة | وقت الحل: {slaByPriority[newPriority]?.resolution} ساعة
                    </p>
                  </CardContent>
                </Card>
              )}
            </TabsContent>
          </Tabs>
          <DialogFooter className="gap-2 mt-4">
            <Button variant="outline" onClick={() => setCreateOpen(false)}>إلغاء</Button>
            <Button onClick={handleCreate} className="gap-1"><Plus className="h-4 w-4" /> إنشاء التذكرة</Button>
          </DialogFooter>
        </DialogContent>
      </Dialog>

      {/* ════════ Detail Sheet ════════ */}
      <Sheet open={!!detailTicket} onOpenChange={open => { if (!open) { setDetailTicket(null); setNewNote("") } }}>
        <SheetContent side="left" className="w-full sm:max-w-2xl overflow-y-auto" dir="rtl">
          {detailTicket && (
            <>
              <SheetHeader>
                <SheetTitle className="flex items-center gap-2 text-lg">
                  <Headphones className="h-5 w-5 text-info" />
                  تفاصيل التذكرة {detailTicket.id}
                </SheetTitle>
              </SheetHeader>
              <div className="mt-6 space-y-5">
                {/* Title & Description */}
                <div>
                  <h3 className="font-bold text-foreground text-base">{detailTicket.title}</h3>
                  <p className="text-sm text-muted-foreground mt-1">{detailTicket.description}</p>
                </div>

                {/* Badges */}
                <div className="flex flex-wrap gap-2">
                  <Badge className={cn("text-xs", priorityColors[detailTicket.priority])}>الأولوية: {detailTicket.priority}</Badge>
                  <Badge className={cn("text-xs", statusColors[detailTicket.status])}>{detailTicket.status}</Badge>
                  <Badge variant="outline" className="gap-1">
                    {(() => { const CatIcon = catIcons[detailTicket.category] || Tag; return <CatIcon className="h-3 w-3" /> })()}
                    {detailTicket.category} / {detailTicket.subCategory}
                  </Badge>
                  {detailTicket.sla.resolutionBreached && !["تم الحل", "مغلقة"].includes(detailTicket.status) && (
                    <Badge variant="destructive" className="text-xs gap-0.5"><AlertCircle className="h-3 w-3" /> SLA متجاوز</Badge>
                  )}
                </div>

                {/* Tags */}
                {detailTicket.tags.length > 0 && (
                  <div className="flex flex-wrap gap-1">
                    {detailTicket.tags.map((tag, i) => (
                      <Badge key={i} variant="secondary" className="text-[10px]">{tag}</Badge>
                    ))}
                  </div>
                )}

                <Separator />

                {/* Info Grid */}
                <div className="grid grid-cols-2 gap-4 text-sm">
                  <div className="flex items-center gap-2"><User className="h-4 w-4 text-muted-foreground" /><div><p className="text-xs text-muted-foreground">مقدم الطلب</p><p className="font-medium text-foreground">{detailTicket.requester}</p></div></div>
                  <div className="flex items-center gap-2"><Building2 className="h-4 w-4 text-muted-foreground" /><div><p className="text-xs text-muted-foreground">القسم</p><p className="font-medium text-foreground">{detailTicket.department}</p></div></div>
                  <div className="flex items-center gap-2"><UserCheck className="h-4 w-4 text-muted-foreground" /><div><p className="text-xs text-muted-foreground">المسؤول ({detailTicket.assigneeTeam})</p><p className="font-medium text-foreground">{detailTicket.assignee}</p></div></div>
                  <div className="flex items-center gap-2"><Calendar className="h-4 w-4 text-muted-foreground" /><div><p className="text-xs text-muted-foreground">تاريخ الإنشاء</p><p className="font-medium text-foreground">{formatDateTime(detailTicket.created)}</p></div></div>
                </div>

                {/* SLA Card */}
                <Card className="border-border/50">
                  <CardContent className="p-3 space-y-2">
                    <p className="text-xs font-semibold flex items-center gap-1"><Shield className="h-3.5 w-3.5 text-info" /> مؤشرات SLA</p>
                    <div className="grid grid-cols-2 gap-3 text-xs">
                      <div>
                        <p className="text-muted-foreground">وقت الاستجابة</p>
                        <p className={cn("font-medium", detailTicket.sla.responseBreached ? "text-destructive" : "text-success")}>{detailTicket.sla.responseTime} ساعة</p>
                      </div>
                      <div>
                        <p className="text-muted-foreground">وقت الحل</p>
                        <p className={cn("font-medium", detailTicket.sla.resolutionBreached ? "text-destructive" : "text-success")}>{detailTicket.sla.resolutionTime} ساعة</p>
                      </div>
                    </div>
                  </CardContent>
                </Card>

                <Separator />

                {/* Quick Actions */}
                <div className="flex flex-wrap gap-2">
                  <Button variant="outline" size="sm" onClick={() => { setDetailTicket(null); setStatusChangeTicket(detailTicket) }}><ArrowRightLeft className="h-3.5 w-3.5 ml-1" /> تغيير الحالة</Button>
                  <Button variant="outline" size="sm" onClick={() => { setDetailTicket(null); setAssigneeChangeTicket(detailTicket) }}><UserCheck className="h-3.5 w-3.5 ml-1" /> تغيير المسؤول</Button>
                  <Button variant="outline" size="sm" onClick={() => { setDetailTicket(null); setEditTicket({ ...detailTicket }) }}><Pencil className="h-3.5 w-3.5 ml-1" /> تعديل</Button>
                  <Button variant="outline" size="sm" className="gap-1" onClick={() => {
                    setAiPrompt(`حلل التذكرة ${detailTicket.id}: ${detailTicket.title}\nالوصف: ${detailTicket.description}\nالتصنيف: ${detailTicket.category}\nالأولوية: ${detailTicket.priority}\nاقترح حلولاً تقنية`)
                    setAiPanelOpen(true)
                  }}>
                    <Sparkles className="h-3.5 w-3.5 text-amber-500" /> تحليل AI
                  </Button>
                </div>

                <Separator />

                {/* Resolution */}
                {detailTicket.resolution && (
                  <Card className="border-success/20 bg-success/5">
                    <CardContent className="p-3">
                      <p className="text-xs font-semibold text-success flex items-center gap-1"><CheckCircle2 className="h-3.5 w-3.5" /> الحل</p>
                      <p className="text-sm mt-1">{detailTicket.resolution}</p>
                    </CardContent>
                  </Card>
                )}

                {/* Notes Timeline */}
                <div>
                  <h4 className="font-semibold text-foreground flex items-center gap-1.5 mb-3">
                    <MessageSquare className="h-4 w-4" /> سجل الأحداث ({detailTicket.notes.length})
                  </h4>
                  <div className="space-y-2 max-h-60 overflow-y-auto">
                    {detailTicket.notes.map((note, i) => (
                      <div key={i} className="p-3 rounded-lg bg-muted/50 text-sm border border-border/50 flex items-start gap-2">
                        {noteTypeIcon(note.type)}
                        <div className="flex-1">
                          <p className="text-foreground">{note.text}</p>
                          <div className="flex items-center gap-2 mt-1 text-[10px] text-muted-foreground">
                            <span>{note.author}</span>
                            <span>•</span>
                            <span>{formatDateTime(note.date)}</span>
                          </div>
                        </div>
                      </div>
                    ))}
                  </div>
                  <div className="flex gap-2 mt-3">
                    <Input placeholder="أضف ملاحظة أو تحديث..." value={newNote} onChange={e => setNewNote(e.target.value)}
                      onKeyDown={e => e.key === "Enter" && handleAddNote()} />
                    <Button size="sm" onClick={handleAddNote} disabled={!newNote.trim()}>إضافة</Button>
                  </div>
                </div>

                {/* Satisfaction */}
                {detailTicket.satisfaction !== null && (
                  <>
                    <Separator />
                    <div className="flex items-center gap-2">
                      <Target className="h-4 w-4 text-warning" />
                      <span className="text-sm font-medium">تقييم رضا العميل: {detailTicket.satisfaction}/5</span>
                      <div className="flex gap-0.5">{[1,2,3,4,5].map(s => <span key={s} className={cn("text-lg", s <= (detailTicket.satisfaction || 0) ? "text-warning" : "text-muted")}>★</span>)}</div>
                    </div>
                  </>
                )}
              </div>
            </>
          )}
        </SheetContent>
      </Sheet>

      {/* ════════ Edit Dialog ════════ */}
      <Dialog open={!!editTicket} onOpenChange={open => { if (!open) setEditTicket(null) }}>
        <DialogContent className="max-w-lg max-h-[80vh] overflow-y-auto" dir="rtl">
          <DialogHeader>
            <DialogTitle className="flex items-center gap-2"><Pencil className="h-5 w-5 text-warning" /> تعديل التذكرة {editTicket?.id}</DialogTitle>
          </DialogHeader>
          {editTicket && (
            <div className="space-y-4 mt-2">
              <div><Label>عنوان التذكرة</Label><Input value={editTicket.title} onChange={e => setEditTicket({ ...editTicket, title: e.target.value })} /></div>
              <div><Label>التفاصيل</Label><Textarea rows={3} value={editTicket.description} onChange={e => setEditTicket({ ...editTicket, description: e.target.value })} /></div>
              <div className="grid grid-cols-2 gap-3">
                <div><Label>مقدم الطلب</Label><Input value={editTicket.requester} onChange={e => setEditTicket({ ...editTicket, requester: e.target.value })} /></div>
                <div><Label>القسم</Label>
                  <Select value={editTicket.department} onValueChange={v => setEditTicket({ ...editTicket, department: v })}>
                    <SelectTrigger><SelectValue /></SelectTrigger>
                    <SelectContent>{departments.map(d => <SelectItem key={d} value={d}>{d}</SelectItem>)}</SelectContent>
                  </Select>
                </div>
              </div>
              <div className="grid grid-cols-3 gap-3">
                <div><Label>التصنيف</Label>
                  <Select value={editTicket.category} onValueChange={v => setEditTicket({ ...editTicket, category: v })}>
                    <SelectTrigger><SelectValue /></SelectTrigger>
                    <SelectContent>{categoryList.map(c => <SelectItem key={c} value={c}>{c}</SelectItem>)}</SelectContent>
                  </Select>
                </div>
                <div><Label>الأولوية</Label>
                  <Select value={editTicket.priority} onValueChange={v => setEditTicket({ ...editTicket, priority: v as Ticket["priority"] })}>
                    <SelectTrigger><SelectValue /></SelectTrigger>
                    <SelectContent>{priorities.map(p => <SelectItem key={p} value={p}>{p}</SelectItem>)}</SelectContent>
                  </Select>
                </div>
                <div><Label>المسؤول</Label>
                  <Select value={editTicket.assignee} onValueChange={v => setEditTicket({ ...editTicket, assignee: v })}>
                    <SelectTrigger><SelectValue /></SelectTrigger>
                    <SelectContent>{technicians.map(t => <SelectItem key={t.name} value={t.name}>{t.name}</SelectItem>)}</SelectContent>
                  </Select>
                </div>
              </div>
              {["تم الحل", "مغلقة"].includes(editTicket.status) && (
                <div><Label>الحل / الإجراء المتخذ</Label><Textarea rows={2} value={editTicket.resolution} onChange={e => setEditTicket({ ...editTicket, resolution: e.target.value })} /></div>
              )}
            </div>
          )}
          <DialogFooter className="gap-2 mt-4">
            <Button variant="outline" onClick={() => setEditTicket(null)}>إلغاء</Button>
            <Button onClick={handleEditSave}>حفظ التعديلات</Button>
          </DialogFooter>
        </DialogContent>
      </Dialog>

      {/* ════════ Status Change Dialog ════════ */}
      <Dialog open={!!statusChangeTicket} onOpenChange={open => { if (!open) setStatusChangeTicket(null) }}>
        <DialogContent className="max-w-sm" dir="rtl">
          <DialogHeader>
            <DialogTitle className="flex items-center gap-2"><ArrowRightLeft className="h-5 w-5 text-info" /> تغيير حالة التذكرة</DialogTitle>
          </DialogHeader>
          {statusChangeTicket && (
            <div className="space-y-3 mt-2">
              <p className="text-sm text-muted-foreground">التذكرة: <span className="font-medium text-foreground">{statusChangeTicket.id}</span></p>
              <p className="text-sm text-muted-foreground">الحالة الحالية: <Badge className={cn("text-xs mr-1", statusColors[statusChangeTicket.status])}>{statusChangeTicket.status}</Badge></p>
              <Separator />

              {/* Workflow Map */}
              <div className="flex items-center gap-1 overflow-x-auto py-2">
                {statuses.map((s, i) => (
                  <div key={s} className="flex items-center gap-1">
                    <div className={cn("px-2 py-1 rounded text-[10px] font-medium whitespace-nowrap border",
                      s === statusChangeTicket.status ? "bg-primary text-primary-foreground border-primary" : "bg-muted/50 text-muted-foreground border-border/50"
                    )}>{s}</div>
                    {i < statuses.length - 1 && <ChevronRight className="h-3 w-3 text-muted-foreground flex-shrink-0" />}
                  </div>
                ))}
              </div>

              <Label>الحالة الجديدة</Label>
              <div className="flex flex-col gap-2">
                {statuses.filter(s => s !== statusChangeTicket.status).map(s => (
                  <Button key={s} variant="outline" className="justify-start gap-2" onClick={() => handleStatusChange(statusChangeTicket.id, s)}>
                    <Badge className={cn("text-xs", statusColors[s])}>{s}</Badge>
                  </Button>
                ))}
              </div>
            </div>
          )}
        </DialogContent>
      </Dialog>

      {/* ════════ Assignee Change Dialog ════════ */}
      <Dialog open={!!assigneeChangeTicket} onOpenChange={open => { if (!open) setAssigneeChangeTicket(null) }}>
        <DialogContent className="max-w-sm" dir="rtl">
          <DialogHeader>
            <DialogTitle className="flex items-center gap-2"><UserCheck className="h-5 w-5 text-info" /> تعيين المسؤول</DialogTitle>
          </DialogHeader>
          {assigneeChangeTicket && (
            <div className="space-y-3 mt-2">
              <p className="text-sm text-muted-foreground">التذكرة: <span className="font-medium text-foreground">{assigneeChangeTicket.id}</span></p>
              <p className="text-sm text-muted-foreground">المسؤول الحالي: <span className="font-medium text-foreground">{assigneeChangeTicket.assignee}</span></p>
              <Separator />
              <Label>اختر المسؤول الجديد</Label>
              <div className="flex flex-col gap-2">
                {technicians.filter(t => t.name !== assigneeChangeTicket.assignee).map(tech => (
                  <Button key={tech.name} variant="outline" className="justify-start gap-2" onClick={() => handleAssigneeChange(assigneeChangeTicket.id, tech.name)}>
                    <UserCheck className="h-4 w-4 text-muted-foreground" />
                    <div className="text-right">
                      <p className="text-sm">{tech.name}</p>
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
      <Dialog open={aiPanelOpen} onOpenChange={setAiPanelOpen}>
        <DialogContent className="max-w-2xl max-h-[85vh] overflow-y-auto" dir="rtl">
          <DialogHeader>
            <DialogTitle className="flex items-center gap-2"><Sparkles className="h-5 w-5 text-amber-500" /> التحليل الذكي للدعم الفني</DialogTitle>
          </DialogHeader>
          <div className="space-y-4">
            <div className="space-y-2">
              <Label>اسأل الذكاء الاصطناعي</Label>
              <Textarea value={aiPrompt} onChange={e => setAiPrompt(e.target.value)} placeholder="مثال: حلل أنماط التذاكر واقترح تحسينات..." rows={3} />
            </div>
            <div className="flex flex-wrap gap-2">
              {[
                "حلل أنماط التذاكر المتكررة واقترح حلولاً وقائية",
                "قيّم أداء فريق الدعم وتوزيع العمل",
                "اقترح تحسينات لتقليل وقت الحل",
                "حلل مؤشرات SLA واقترح تعديلات",
              ].map((p, i) => (
                <Badge key={i} variant="outline" className="cursor-pointer hover:bg-primary/10 text-[11px]" onClick={() => setAiPrompt(p)}>{p.slice(0, 40)}...</Badge>
              ))}
            </div>
            <Button onClick={() => handleAIAnalysis()} disabled={aiLoading || !aiPrompt.trim()} className="w-full gap-2">
              {aiLoading ? <Loader2 className="h-4 w-4 animate-spin" /> : <Brain className="h-4 w-4" />}
              {aiLoading ? "جاري التحليل..." : "تحليل"}
            </Button>
            {aiResult && (
              <Card className="border-amber-500/20 bg-amber-500/5">
                <CardContent className="p-4">
                  <h4 className="text-sm font-bold flex items-center gap-2 mb-2"><CheckCircle2 className="h-4 w-4 text-success" /> نتيجة التحليل</h4>
                  <div className="text-sm whitespace-pre-wrap leading-relaxed bg-background/50 rounded-lg p-3 border max-h-60 overflow-y-auto">{aiResult}</div>
                </CardContent>
              </Card>
            )}
          </div>
          <DialogFooter><Button variant="outline" onClick={() => setAiPanelOpen(false)}>إغلاق</Button></DialogFooter>
        </DialogContent>
      </Dialog>

      {/* ════════ Delete Confirm ════════ */}
      <ConfirmDialog
        open={!!deleteConfirm}
        onOpenChange={open => { if (!open) setDeleteConfirm(null) }}
        title="حذف التذكرة"
        description={`هل أنت متأكد من حذف التذكرة ${deleteConfirm}؟ لا يمكن التراجع عن هذا الإجراء.`}
        onConfirm={() => deleteConfirm && handleDelete(deleteConfirm)}
        confirmText="حذف"
        variant="danger"
      />
        <PageAIAnalysisPanel title="تحليلات تذاكر الدعم" actions={aiActions} buildContext={buildContext} />
      </Layout>
  )
}
