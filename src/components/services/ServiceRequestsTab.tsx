import { useState, useMemo } from "react"
import { ServiceWorkflowMap } from "@/components/services/ServiceWorkflowMap"
import { Tabs, TabsList, TabsTrigger, TabsContent } from "@/components/ui/tabs"
import { Card, CardContent } from "@/components/ui/card"
import { Badge } from "@/components/ui/badge"
import { Button } from "@/components/ui/button"
import { Input } from "@/components/ui/input"
import { Label } from "@/components/ui/label"
import { Textarea } from "@/components/ui/textarea"
import { Table, TableBody, TableCell, TableHead, TableHeader, TableRow } from "@/components/ui/table"
import { Dialog, DialogContent, DialogHeader, DialogTitle } from "@/components/ui/dialog"
import { Select, SelectContent, SelectItem, SelectTrigger, SelectValue } from "@/components/ui/select"
import { Sheet, SheetContent, SheetHeader, SheetTitle } from "@/components/ui/sheet"
import { ScrollArea } from "@/components/ui/scroll-area"
import { Skeleton } from "@/components/ui/skeleton"
import { Separator } from "@/components/ui/separator"
import { Tooltip, TooltipContent, TooltipProvider, TooltipTrigger } from "@/components/ui/tooltip"
import {
  Plus, Eye, Edit, Trash2, CheckCircle2, Clock, AlertTriangle,
  Package, Wrench, FileText, Loader2, Search, Download, Printer,
  Sparkles, Send, XCircle, MapPin, Phone, User, Building2,
  CalendarDays, ArrowLeftRight, UserCheck, BriefcaseBusiness,
  Mail, MailOpen, Reply, Hash, Upload, Paperclip, X, File
} from "lucide-react"
import { ConfirmDialog } from "@/components/ConfirmDialog"
import {
  useServiceRequests, useCreateServiceRequest, useUpdateServiceRequest, useDeleteServiceRequest,
  type ServiceRequest
} from "@/hooks/useServicesData"
import { supabase } from "@/integrations/supabase/client"
import { toast } from "@/components/ui/sonner"
import type { Json } from "@/integrations/supabase/types"

const statusConfig: Record<string, { variant: "default" | "secondary" | "outline" | "destructive"; icon: any; color: string }> = {
  "جديد": { variant: "secondary", icon: AlertTriangle, color: "text-amber-600" },
  "قيد المعالجة": { variant: "default", icon: Clock, color: "text-blue-600" },
  "معتمد": { variant: "outline", icon: CheckCircle2, color: "text-primary" },
  "مكتمل": { variant: "outline", icon: CheckCircle2, color: "text-emerald-600" },
  "مرفوض": { variant: "destructive", icon: XCircle, color: "text-destructive" },
}

const priorityConfig: Record<string, { label: string; color: string; bg: string }> = {
  "عادية": { label: "عادية", color: "text-muted-foreground", bg: "bg-muted" },
  "عالية": { label: "عالية", color: "text-amber-700", bg: "bg-amber-100" },
  "عاجلة": { label: "عاجلة", color: "text-red-700", bg: "bg-red-100" },
}

const SERVICE_TYPES = [
  "توصيل مستندات",
  "إستلام مستندات",
  "شحن طرود",
  "إستلام طرود",
  "نقل أجهزة وأثاث ومواد",
  "خدمات نقل داخلي",
  "خدمات بريد سريع",
  "خدمات تخليص",
]

const MATERIAL_CATEGORIES = [
  "مواد مكتبية",
  "مواد استهلاكية",
  "قرطاسية",
  "مستلزمات طباعة",
  "أدوات نظافة",
  "مواد صيانة",
  "مواد كهربائية",
  "مواد سباكة",
  "تجهيزات",
  "أخرى",
]

const CORRESPONDENCE_TYPES = [
  "خطاب صادر",
  "خطاب وارد",
  "مذكرة داخلية",
  "تعميم",
  "فاكس",
  "بريد إلكتروني رسمي",
]

const REQUEST_TYPES = ["طلب خدمة", "طلب تأمين مواد", "مراسلات"]
const SERVICE_CATEGORIES = ["خدمات عامة", "نقل", "شحن", "توصيل", "صيانة", "نظافة", "تجهيزات", "أخرى"]
const CATEGORIES = ["خدمات عامة", "صيانة", "نظافة", "تجهيزات", "نقل", "شحن", "مواد مكتبية", "مواد استهلاكية", "قرطاسية", "مراسلات", "أخرى"]
const PRIORITIES = ["عادية", "عالية", "عاجلة"]
const STATUSES = ["جديد", "قيد المعالجة", "معتمد", "مكتمل", "مرفوض"]
const DEPARTMENTS = ["الإدارة العامة", "تقنية المعلومات", "المالية", "الموارد البشرية", "المرافق", "المشتريات", "الفعاليات", "الأكاديمية", "الشؤون القانونية", "العلاقات العامة"]

const emptyForm = {
  requestType: "طلب خدمة",
  serviceType: "",
  title: "",
  desc: "",
  dept: "",
  section: "",
  jobTitle: "",
  requestedBy: "",
  phone: "",
  priority: "عادية",
  category: "خدمات عامة",
  quantity: "1",
  cost: "",
  fromLocation: "",
  toLocation: "",
  deliveryLocation: "",
  date: new Date().toISOString().split("T")[0],
  neededDate: "",
  time: "",
  coordinator: "",
  coordinatorPhone: "",
  directManager: "",
  notes: "",
  // Material-specific fields
  materialCategory: "",
  supplierPreference: "",
  warehouse: "",
  urgencyReason: "",
  budgetCode: "",
  // Correspondence fields
  correspondenceType: "",
  referenceNumber: "",
  senderName: "",
  senderOrg: "",
  recipientName: "",
  recipientOrg: "",
  subject: "",
  responseRequired: false as boolean,
  responseDeadline: "",
}

interface ServiceRequestsTabProps {
  defaultTypeFilter?: string
  /** When set, locks the component to a single request type — hides type selector and filters */
  mode?: "طلب خدمة" | "طلب تأمين مواد" | "مراسلات"
}

export default function ServiceRequestsTab({ defaultTypeFilter = "all", mode }: ServiceRequestsTabProps) {
  const { data: requests, isLoading } = useServiceRequests()
  const createRequest = useCreateServiceRequest()
  const updateRequest = useUpdateServiceRequest()
  const deleteRequest = useDeleteServiceRequest()

  const effectiveTypeFilter = mode || defaultTypeFilter
  const [showForm, setShowForm] = useState(false)
  const [editingRequest, setEditingRequest] = useState<ServiceRequest | null>(null)
  const [showDetail, setShowDetail] = useState<ServiceRequest | null>(null)
  const [deleteId, setDeleteId] = useState<string | null>(null)
  const [filterStatus, setFilterStatus] = useState("all")
  const [searchQuery, setSearchQuery] = useState("")
  const [aiFilling, setAiFilling] = useState(false)

  const [form, setForm] = useState({ ...emptyForm })
  const [materialItems, setMaterialItems] = useState<{ name: string; qty: number; unit: string }[]>([])
  const [attachments, setAttachments] = useState<{ name: string; size: number; type: string; file: globalThis.File }[]>([])

  const setField = (key: string, value: string | boolean) => setForm(prev => ({ ...prev, [key]: value }))

  const resetForm = () => {
    setForm({ ...emptyForm, requestType: mode || emptyForm.requestType })
    setMaterialItems([])
    setAttachments([])
    setEditingRequest(null)
  }

  const handleFileUpload = (e: React.ChangeEvent<HTMLInputElement>) => {
    const files = e.target.files
    if (!files) return
    const newFiles = Array.from(files).map(f => ({ name: f.name, size: f.size, type: f.type, file: f }))
    setAttachments(prev => [...prev, ...newFiles])
    e.target.value = ""
  }

  const removeAttachment = (index: number) => {
    setAttachments(prev => prev.filter((_, i) => i !== index))
  }

  const formatFileSize = (bytes: number) => {
    if (bytes < 1024) return `${bytes} B`
    if (bytes < 1024 * 1024) return `${(bytes / 1024).toFixed(1)} KB`
    return `${(bytes / (1024 * 1024)).toFixed(1)} MB`
  }

  const openEditForm = (req: ServiceRequest) => {
    setEditingRequest(req)
    setForm({
      requestType: req.request_type,
      serviceType: (req as any).service_type || "",
      title: req.title,
      desc: req.description || "",
      dept: req.department || "",
      section: "",
      jobTitle: "",
      requestedBy: req.requested_by,
      phone: req.requester_phone || "",
      priority: req.priority || "عادية",
      category: req.category || "خدمات عامة",
      quantity: String(req.quantity || 1),
      cost: String(req.estimated_cost || ""),
      fromLocation: "",
      toLocation: "",
      deliveryLocation: req.delivery_location || "",
      date: req.created_at?.split("T")[0] || "",
      neededDate: req.needed_date || "",
      time: "",
      coordinator: "",
      coordinatorPhone: "",
      directManager: "",
      notes: req.notes || "",
      materialCategory: req.category || "",
      supplierPreference: "",
      warehouse: "",
      urgencyReason: "",
      budgetCode: "",
      correspondenceType: "",
      referenceNumber: "",
      senderName: "",
      senderOrg: "",
      recipientName: "",
      recipientOrg: "",
      subject: "",
      responseRequired: false,
      responseDeadline: "",
    })
    if (req.request_type === "طلب تأمين مواد" && Array.isArray(req.items)) {
      setMaterialItems(req.items as any[])
    }
    setShowForm(true)
  }

  const handleAIFill = async () => {
    setAiFilling(true)
    try {
      const { data, error } = await supabase.functions.invoke("services-ai", {
        body: {
          type: "smart_fill_service",
          context: {
            serviceType: form.serviceType || "توصيل مستندات",
            department: form.dept || "الإدارة العامة",
          },
        },
      })
      if (error) throw error
      if (data?.data) {
        const d = data.data
        setForm(prev => ({
          ...prev,
          title: d.title || prev.title,
          desc: d.description || prev.desc,
          dept: d.department || prev.dept,
          requestedBy: d.requested_by || prev.requestedBy,
          phone: d.requester_phone || prev.phone,
          priority: d.priority || prev.priority,
          category: d.category || prev.category,
          serviceType: d.service_type || prev.serviceType,
          fromLocation: d.from_location || prev.fromLocation,
          toLocation: d.to_location || prev.toLocation,
          coordinator: d.coordinator || prev.coordinator,
          coordinatorPhone: d.coordinator_phone || prev.coordinatorPhone,
          deliveryLocation: d.delivery_location || prev.deliveryLocation,
          cost: d.estimated_cost ? String(d.estimated_cost) : prev.cost,
          notes: d.notes || prev.notes,
        }))
        toast.success("تم التعبئة الذكية بنجاح")
      }
    } catch (e: any) {
      toast.error("فشل التعبئة الذكية", { description: e.message })
    } finally {
      setAiFilling(false)
    }
  }

  const handleSubmit = () => {
    if (!form.title || !form.requestedBy) {
      toast.error("يرجى تعبئة الحقول المطلوبة (العنوان ومقدم الطلب)")
      return
    }

    const payload: any = {
      request_type: form.requestType,
      title: form.title,
      description: form.desc,
      department: form.dept,
      requested_by: form.requestedBy,
      requester_phone: form.phone,
      priority: form.priority,
      category: form.category,
      items: (form.requestType === "طلب تأمين مواد" ? materialItems : []) as unknown as Json,
      quantity: parseInt(form.quantity) || 1,
      estimated_cost: parseFloat(form.cost) || 0,
      delivery_location: form.deliveryLocation,
      needed_date: form.neededDate || undefined,
      notes: form.notes,
      attachments: attachments.length > 0 ? attachments.map(a => ({ name: a.name, size: a.size, type: a.type })) as unknown as Json : undefined,
    }

    if (editingRequest) {
      updateRequest.mutate({ id: editingRequest.id, ...payload }, {
        onSuccess: () => { setShowForm(false); resetForm() }
      })
    } else {
      createRequest.mutate(payload, {
        onSuccess: () => { setShowForm(false); resetForm() }
      })
    }
  }

  const handleStatusChange = (id: string, status: string) => {
    const updates: any = { id, status }
    if (status === "مكتمل") updates.completed_at = new Date().toISOString()
    updateRequest.mutate(updates)
  }

  const addMaterialItem = () => setMaterialItems(prev => [...prev, { name: "", specs: "", itemType: "", qty: 1, unit: "وحدة", expectedDate: "" }])
  const updateMaterialItem = (i: number, field: string, value: string | number) =>
    setMaterialItems(prev => prev.map((item, idx) => idx === i ? { ...item, [field]: value } : item))
  const removeMaterialItem = (i: number) => setMaterialItems(prev => prev.filter((_, idx) => idx !== i))

  const filtered = useMemo(() => {
    return requests?.filter(r => {
      if (effectiveTypeFilter !== "all" && r.request_type !== effectiveTypeFilter) return false
      if (filterStatus !== "all" && r.status !== filterStatus) return false
      if (searchQuery) {
        const q = searchQuery.toLowerCase()
        return (
          r.title?.toLowerCase().includes(q) ||
          r.request_number?.toLowerCase().includes(q) ||
          r.requested_by?.toLowerCase().includes(q) ||
          r.department?.toLowerCase().includes(q)
        )
      }
      return true
    }) || []
  }, [requests, effectiveTypeFilter, filterStatus, searchQuery])

  const scopedRequests = useMemo(() => {
    if (!mode) return requests || []
    return requests?.filter(r => r.request_type === mode) || []
  }, [requests, mode])

  const stats = useMemo(() => ({
    total: scopedRequests.length,
    new: scopedRequests.filter(r => r.status === "جديد").length,
    processing: scopedRequests.filter(r => r.status === "قيد المعالجة").length,
    completed: scopedRequests.filter(r => r.status === "مكتمل").length,
  }), [scopedRequests])

  const handleExportCSV = () => {
    if (!filtered.length) return toast.error("لا توجد بيانات للتصدير")
    const headers = ["رقم الطلب", "النوع", "العنوان", "مقدم الطلب", "القسم", "الأولوية", "الحالة", "التاريخ المطلوب", "التكلفة"]
    const rows = filtered.map(r => [
      r.request_number, r.request_type, r.title, r.requested_by,
      r.department || "", r.priority || "", r.status, r.needed_date || "", r.estimated_cost,
    ])
    const bom = "\uFEFF"
    const csv = bom + [headers.join(","), ...rows.map(r => r.join(","))].join("\n")
    const blob = new Blob([csv], { type: "text/csv;charset=utf-8;" })
    const url = URL.createObjectURL(blob)
    const a = document.createElement("a")
    a.href = url
    a.download = `طلبات_الخدمات_${new Date().toISOString().split("T")[0]}.csv`
    a.click()
    URL.revokeObjectURL(url)
    toast.success("تم التصدير بنجاح")
  }

  const handlePrint = (req: ServiceRequest) => {
    const w = window.open("", "_blank")
    if (!w) return
    w.document.write(`
      <html dir="rtl"><head><meta charset="utf-8">
      <title>طلب خدمة - ${req.request_number}</title>
      <style>
        body { font-family: 'Cairo', 'Segoe UI', sans-serif; padding: 40px; color: #222; }
        h1 { color: #5a7d1e; border-bottom: 3px solid #96BE3C; padding-bottom: 10px; }
        .grid { display: grid; grid-template-columns: 1fr 1fr 1fr; gap: 16px; margin: 20px 0; }
        .field label { display: block; font-size: 11px; color: #888; margin-bottom: 2px; }
        .field p { font-weight: 600; font-size: 14px; margin: 0; }
        .badge { display: inline-block; padding: 3px 12px; border-radius: 12px; font-size: 12px; font-weight: 600; }
        .status-جديد { background: #fef3c7; color: #92400e; }
        .status-مكتمل { background: #d1fae5; color: #065f46; }
        .status-قيد { background: #dbeafe; color: #1e40af; }
        table { width: 100%; border-collapse: collapse; margin-top: 16px; }
        th, td { border: 1px solid #ddd; padding: 8px; text-align: right; font-size: 13px; }
        th { background: #f3f4f6; }
        .footer { margin-top: 40px; border-top: 1px solid #ddd; padding-top: 16px; display: flex; justify-content: space-between; }
        .sig { text-align: center; min-width: 200px; }
        .sig p:last-child { border-top: 1px solid #999; margin-top: 50px; padding-top: 4px; }
        @media print { body { padding: 20px; } }
      </style>
      </head><body>
      <h1>📋 طلب خدمة - ${req.request_number}</h1>
      <div class="grid">
        <div class="field"><label>العنوان</label><p>${req.title}</p></div>
        <div class="field"><label>النوع</label><p>${req.request_type}</p></div>
        <div class="field"><label>الحالة</label><p><span class="badge status-${req.status?.substring(0, 3)}">${req.status}</span></p></div>
        <div class="field"><label>مقدم الطلب</label><p>${req.requested_by}</p></div>
        <div class="field"><label>القسم</label><p>${req.department || "-"}</p></div>
        <div class="field"><label>الأولوية</label><p>${req.priority || "عادية"}</p></div>
        <div class="field"><label>التصنيف</label><p>${req.category || "-"}</p></div>
        <div class="field"><label>رقم الجوال</label><p>${req.requester_phone || "-"}</p></div>
        <div class="field"><label>التاريخ المطلوب</label><p>${req.needed_date || "-"}</p></div>
        <div class="field"><label>موقع التسليم</label><p>${req.delivery_location || "-"}</p></div>
        <div class="field"><label>التكلفة التقديرية</label><p>${req.estimated_cost || 0} ر.س</p></div>
        <div class="field"><label>تاريخ الإنشاء</label><p>${req.created_at?.split("T")[0]}</p></div>
      </div>
      ${req.description ? `<div class="field" style="margin-top:16px"><label>وصف الطلب</label><p style="background:#f9fafb;padding:12px;border-radius:8px">${req.description}</p></div>` : ""}
      ${req.notes ? `<div class="field" style="margin-top:12px"><label>ملاحظات</label><p style="background:#f9fafb;padding:12px;border-radius:8px">${req.notes}</p></div>` : ""}
      ${req.request_type === "طلب تأمين مواد" && Array.isArray(req.items) && (req.items as any[]).length > 0
        ? `<h3 style="margin-top:20px">📦 المواد المطلوبة</h3><table><thead><tr><th>#</th><th>الصنف</th><th>الكمية</th><th>الوحدة</th></tr></thead><tbody>${(req.items as any[]).map((item: any, i: number) => `<tr><td>${i + 1}</td><td>${item.name}</td><td>${item.qty}</td><td>${item.unit}</td></tr>`).join("")}</tbody></table>`
        : ""
      }
      <div class="footer">
        <div class="sig"><p>مقدم الطلب</p><p>${req.requested_by}</p></div>
        <div class="sig"><p>المدير المباشر</p><p>_______________</p></div>
        <div class="sig"><p>الاعتماد</p><p>_______________</p></div>
      </div>
      </body></html>
    `)
    w.document.close()
    setTimeout(() => w.print(), 300)
  }

  return (
    <div className="space-y-4">
      {/* Status Tabs */}
      <Tabs value={filterStatus} onValueChange={setFilterStatus} dir="rtl">
        <TabsList className="w-full grid grid-cols-5 h-11 p-1 bg-muted/60 backdrop-blur-sm border shadow-sm rounded-xl">
          {[
            { value: "all", label: "الكل", icon: FileText, count: scopedRequests.length },
            { value: "جديد", label: "جديد", icon: AlertTriangle, count: stats.new },
            { value: "قيد المعالجة", label: "قيد المعالجة", icon: Clock, count: stats.processing },
            { value: "معتمد", label: "معتمد", icon: CheckCircle2, count: scopedRequests.filter(r => r.status === "معتمد").length },
            { value: "مكتمل", label: "مكتمل", icon: CheckCircle2, count: stats.completed },
          ].map(tab => (
            <TabsTrigger key={tab.value} value={tab.value} className="flex items-center gap-1.5 text-xs font-semibold">
              <tab.icon className="h-3.5 w-3.5" />
              {tab.label}
              <Badge variant={filterStatus === tab.value ? "secondary" : "outline"} className="h-5 min-w-[20px] px-1 text-[10px]">
                {tab.count}
              </Badge>
            </TabsTrigger>
          ))}
        </TabsList>
      </Tabs>

      {/* Toolbar */}
      <div className="flex flex-wrap items-center gap-3">
        <div className="relative flex-1 min-w-[200px] max-w-sm">
          <Search className="absolute start-3 top-1/2 -translate-y-1/2 h-4 w-4 text-muted-foreground" />
          <Input
            placeholder="بحث بالرقم، العنوان، مقدم الطلب..."
            value={searchQuery}
            onChange={e => setSearchQuery(e.target.value)}
            className="ps-9"
          />
        </div>
        {!mode && (
          <Select value={effectiveTypeFilter} onValueChange={() => {}}>
            <SelectTrigger className="w-40"><SelectValue placeholder="نوع الطلب" /></SelectTrigger>
            <SelectContent>
              <SelectItem value="all">جميع الأنواع</SelectItem>
              {REQUEST_TYPES.map(t => <SelectItem key={t} value={t}>{t}</SelectItem>)}
            </SelectContent>
          </Select>
        )}
        <div className="flex-1" />
        <TooltipProvider>
          <Tooltip><TooltipTrigger asChild>
            <Button variant="outline" size="icon" onClick={handleExportCSV}><Download className="h-4 w-4" /></Button>
          </TooltipTrigger><TooltipContent>تصدير CSV</TooltipContent></Tooltip>
        </TooltipProvider>
        <Button onClick={() => { resetForm(); setShowForm(true) }} className="gap-2">
          <Plus className="h-4 w-4" /> {mode === "طلب خدمة" ? "طلب خدمة جديد" : mode === "طلب تأمين مواد" ? "طلب تأمين مواد" : mode === "مراسلات" ? "مراسلة جديدة" : "طلب جديد"}
        </Button>
      </div>

      {/* Table */}
      <Card>
        <CardContent className="p-0">
          {isLoading ? (
            <div className="space-y-3 p-4">{Array.from({ length: 5 }).map((_, i) => <Skeleton key={i} className="h-12 rounded-lg" />)}</div>
          ) : (
            <ScrollArea className="h-[520px]" dir="ltr">
              <Table dir="rtl">
                <TableHeader>
                  <TableRow>
                    <TableHead className="text-right">رقم الطلب</TableHead>
                    <TableHead className="text-right">{mode === "طلب خدمة" ? "نوع الخدمة" : mode === "طلب تأمين مواد" ? "تصنيف المواد" : mode === "مراسلات" ? "نوع المراسلة" : "النوع"}</TableHead>
                    <TableHead className="text-right">العنوان</TableHead>
                    <TableHead className="text-right">مقدم الطلب</TableHead>
                    <TableHead className="text-right">القسم</TableHead>
                    <TableHead className="text-right">الأولوية</TableHead>
                    <TableHead className="text-right">الحالة</TableHead>
                    <TableHead className="text-right">التاريخ المطلوب</TableHead>
                    <TableHead className="text-right w-[160px]">إجراءات</TableHead>
                  </TableRow>
                </TableHeader>
                <TableBody>
                  {filtered.length === 0 && (
                    <TableRow><TableCell colSpan={9} className="text-center py-12 text-muted-foreground">لا توجد طلبات خدمات</TableCell></TableRow>
                  )}
                  {filtered.map(req => {
                    const sc = statusConfig[req.status] || statusConfig["جديد"]
                    const pc = priorityConfig[req.priority || "عادية"] || priorityConfig["عادية"]
                    return (
                      <TableRow key={req.id} className="cursor-pointer hover:bg-muted/50" onClick={() => setShowDetail(req)}>
                        <TableCell className="font-mono text-xs">{req.request_number}</TableCell>
                        <TableCell className="text-xs">
                          {mode === "طلب خدمة" || (!mode && req.request_type === "طلب خدمة")
                            ? (req as any).service_type || "-"
                            : mode === "طلب تأمين مواد" || (!mode && req.request_type === "طلب تأمين مواد")
                            ? (req as any).material_category || (req as any).category || "-"
                            : mode === "مراسلات" || (!mode && req.request_type === "مراسلات")
                            ? (req as any).correspondence_type || "-"
                            : "-"}
                        </TableCell>
                        <TableCell className="font-medium max-w-[200px] truncate">{req.title}</TableCell>
                        <TableCell>{req.requested_by}</TableCell>
                        <TableCell>{req.department || "-"}</TableCell>
                        <TableCell><span className={`text-xs font-medium px-2 py-0.5 rounded-full ${pc.bg} ${pc.color}`}>{req.priority}</span></TableCell>
                        <TableCell><Badge variant={sc.variant}>{req.status}</Badge></TableCell>
                        <TableCell>{req.needed_date || "-"}</TableCell>
                        <TableCell>
                          <div className="flex items-center gap-1" onClick={e => e.stopPropagation()}>
                            <button className="action-icon view" onClick={() => setShowDetail(req)}><Eye className="h-4 w-4" /></button>
                            {req.status === "جديد" && (
                              <button className="action-icon edit" onClick={() => openEditForm(req)}><Edit className="h-4 w-4" /></button>
                            )}
                            <button className="action-icon print" onClick={() => handlePrint(req)}><Printer className="h-4 w-4" /></button>
                            {req.status === "جديد" && (
                              <button className="action-icon start" onClick={() => handleStatusChange(req.id, "قيد المعالجة")}><Clock className="h-4 w-4" /></button>
                            )}
                            {(req.status === "قيد المعالجة" || req.status === "معتمد") && (
                              <button className="action-icon end" onClick={() => handleStatusChange(req.id, "مكتمل")}><CheckCircle2 className="h-4 w-4" /></button>
                            )}
                            <button className="action-icon delete" onClick={() => setDeleteId(req.id)}><Trash2 className="h-4 w-4" /></button>
                          </div>
                        </TableCell>
                      </TableRow>
                    )
                  })}
                </TableBody>
              </Table>
            </ScrollArea>
          )}
        </CardContent>
      </Card>

      {/* =========== New/Edit Request Dialog =========== */}
      <Dialog open={showForm} onOpenChange={v => { if (!v) { setShowForm(false); resetForm() } }}>
        <DialogContent className="max-w-4xl max-h-[90vh] p-0 overflow-hidden flex flex-col" dir="rtl">
          <DialogHeader className="px-6 py-4 rounded-t-lg shrink-0" style={{ background: 'linear-gradient(135deg, hsl(82 53% 49%), hsl(82 45% 36%))' }}>
            <DialogTitle className="flex items-center gap-2 text-white text-lg font-bold">
              {mode === "طلب تأمين مواد" ? <Package className="h-5 w-5" /> : mode === "مراسلات" ? <Mail className="h-5 w-5" /> : <Wrench className="h-5 w-5" />}
              {editingRequest ? `تعديل الطلب ${editingRequest.request_number}` : mode === "طلب خدمة" ? "طلب خدمة جديد" : mode === "طلب تأمين مواد" ? "طلب تأمين مواد جديد" : mode === "مراسلات" ? "مراسلة جديدة" : "طلب جديد"}
            </DialogTitle>
          </DialogHeader>

          <div className="px-6 py-3 flex-1 min-h-0 flex flex-col overflow-hidden" dir="rtl">
            {/* AI Smart Fill */}
            <div className="flex items-center gap-3 p-3 rounded-xl bg-gradient-to-l from-primary/5 to-accent/10 border border-primary/20 mb-3">
              <Sparkles className="h-5 w-5 text-primary shrink-0" />
              <div className="flex-1">
                <p className="text-sm font-semibold text-foreground">التعبئة الذكية بالذكاء الاصطناعي</p>
                <p className="text-xs text-muted-foreground">اختر نوع الخدمة ثم اضغط للتعبئة التلقائية</p>
              </div>
              <Button size="sm" variant="outline" onClick={handleAIFill} disabled={aiFilling} className="gap-1.5 border-primary/30 hover:bg-primary/10">
                {aiFilling ? <Loader2 className="h-3.5 w-3.5 animate-spin" /> : <Sparkles className="h-3.5 w-3.5" />}
                تعبئة ذكية
              </Button>
            </div>

            <Tabs defaultValue="basic" dir="rtl">
              <TabsList className="w-full grid grid-cols-2 h-11 p-1 bg-muted/60 backdrop-blur-sm border border-border/40 shadow-sm rounded-xl mb-4">
                <TabsTrigger value="basic" className="flex items-center gap-2 rounded-lg text-sm font-semibold transition-all data-[state=active]:bg-primary data-[state=active]:text-primary-foreground data-[state=active]:shadow-md">
                  <User className="h-4 w-4" />
                  البيانات الأساسية
                </TabsTrigger>
                <TabsTrigger value="details" className="flex items-center gap-2 rounded-lg text-sm font-semibold transition-all data-[state=active]:bg-primary data-[state=active]:text-primary-foreground data-[state=active]:shadow-md">
                  <FileText className="h-4 w-4" />
                  التفاصيل والمرفقات
                </TabsTrigger>
              </TabsList>

              {/* ===== Tab 1: Basic Info ===== */}
              <TabsContent value="basic" className="mt-0">
                <div className="overflow-y-auto max-h-[calc(90vh-320px)] pe-1" dir="rtl">
                  <div className="space-y-5">
                    {/* Section 1: Basic Info */}
                    <div className="form-container">
                      <p className="section-title"><span className="step-number">1</span> البيانات الأساسية</p>
                      <div className="grid grid-cols-3 gap-4">
                        {!mode && (
                          <div className="space-y-1.5">
                            <Label className="text-xs">نوع الطلب *</Label>
                            <Select value={form.requestType} onValueChange={v => setField("requestType", v)}>
                              <SelectTrigger><SelectValue /></SelectTrigger>
                              <SelectContent>{REQUEST_TYPES.map(t => <SelectItem key={t} value={t}>{t}</SelectItem>)}</SelectContent>
                            </Select>
                          </div>
                        )}
                        {form.requestType === "طلب خدمة" && (
                          <div className="space-y-1.5">
                            <Label className="text-xs">نوع الخدمة *</Label>
                            <Select value={form.serviceType} onValueChange={v => setField("serviceType", v)}>
                              <SelectTrigger><SelectValue placeholder="اختر نوع الخدمة" /></SelectTrigger>
                              <SelectContent>{SERVICE_TYPES.map(t => <SelectItem key={t} value={t}>{t}</SelectItem>)}</SelectContent>
                            </Select>
                          </div>
                        )}
                        {form.requestType === "مراسلات" && (
                          <div className="space-y-1.5">
                            <Label className="text-xs">نوع المراسلة *</Label>
                            <Select value={form.correspondenceType} onValueChange={v => setField("correspondenceType", v)}>
                              <SelectTrigger><SelectValue placeholder="اختر نوع المراسلة" /></SelectTrigger>
                              <SelectContent>{CORRESPONDENCE_TYPES.map(t => <SelectItem key={t} value={t}>{t}</SelectItem>)}</SelectContent>
                            </Select>
                          </div>
                        )}
                        <div className="space-y-1.5">
                          <Label className="text-xs">الأولوية</Label>
                          <Select value={form.priority} onValueChange={v => setField("priority", v)}>
                            <SelectTrigger><SelectValue /></SelectTrigger>
                            <SelectContent>{PRIORITIES.map(p => <SelectItem key={p} value={p}>{p}</SelectItem>)}</SelectContent>
                          </Select>
                        </div>
                        <div className="space-y-1.5">
                          <Label className="text-xs">{form.requestType === "طلب تأمين مواد" ? "عنوان طلب المواد *" : "عنوان الطلب *"}</Label>
                          <Input value={form.title} onChange={e => setField("title", e.target.value)} placeholder={form.requestType === "طلب تأمين مواد" ? "مثال: تأمين مستلزمات مكتبية للإدارة" : "مثال: توصيل مستندات رسمية"} />
                        </div>
                      </div>
                    </div>

                    {/* Section 2: Employee & Department */}
                    <div className="form-container gold">
                      <p className="section-title gold"><span className="step-number gold">2</span> بيانات مقدم الطلب</p>
                      <div className="grid grid-cols-3 gap-4">
                        <div className="space-y-1.5">
                          <Label className="text-xs flex items-center gap-1"><User className="h-3 w-3" /> موظف *</Label>
                          <Input value={form.requestedBy} onChange={e => setField("requestedBy", e.target.value)} placeholder="اسم الموظف" />
                        </div>
                        <div className="space-y-1.5">
                          <Label className="text-xs flex items-center gap-1"><Building2 className="h-3 w-3" /> الإدارة</Label>
                          <Select value={form.dept} onValueChange={v => setField("dept", v)}>
                            <SelectTrigger><SelectValue placeholder="اختر الإدارة" /></SelectTrigger>
                            <SelectContent>{DEPARTMENTS.map(d => <SelectItem key={d} value={d}>{d}</SelectItem>)}</SelectContent>
                          </Select>
                        </div>
                        <div className="space-y-1.5">
                          <Label className="text-xs">القسم</Label>
                          <Input value={form.section} onChange={e => setField("section", e.target.value)} placeholder="اسم القسم" />
                        </div>
                      </div>
                      <div className="grid grid-cols-3 gap-4">
                        <div className="space-y-1.5">
                          <Label className="text-xs flex items-center gap-1"><BriefcaseBusiness className="h-3 w-3" /> المسمى الوظيفي</Label>
                          <Input value={form.jobTitle} onChange={e => setField("jobTitle", e.target.value)} placeholder="المسمى الوظيفي" />
                        </div>
                        <div className="space-y-1.5">
                          <Label className="text-xs flex items-center gap-1"><Phone className="h-3 w-3" /> رقم الجوال</Label>
                          <Input value={form.phone} onChange={e => setField("phone", e.target.value)} placeholder="05xxxxxxxx" dir="ltr" className="text-end" />
                        </div>
                        <div className="space-y-1.5">
                          <Label className="text-xs flex items-center gap-1"><UserCheck className="h-3 w-3" /> المدير المباشر</Label>
                          <Input value={form.directManager} onChange={e => setField("directManager", e.target.value)} placeholder="اسم المدير المباشر" />
                        </div>
                      </div>
                    </div>
                  </div>
                </div>
              </TabsContent>

              {/* ===== Tab 2: Details ===== */}
              <TabsContent value="details" className="mt-0">
                <div className="overflow-y-auto max-h-[calc(90vh-320px)] pe-1" dir="rtl">
                  <div className="space-y-5">
                    {/* Section 3: Service Logistics (only for طلب خدمة) */}
                    {form.requestType === "طلب خدمة" && (
                      <div className="form-container">
                        <p className="section-title"><span className="step-number">3</span> تفاصيل اللوجستيات والتوصيل</p>
                        <div className="grid grid-cols-3 gap-4">
                          <div className="space-y-1.5">
                            <Label className="text-xs flex items-center gap-1"><MapPin className="h-3 w-3" /> من (الموقع المصدر)</Label>
                            <Input value={form.fromLocation} onChange={e => setField("fromLocation", e.target.value)} placeholder="المبنى / الموقع المصدر" />
                          </div>
                          <div className="space-y-1.5">
                            <Label className="text-xs flex items-center gap-1"><ArrowLeftRight className="h-3 w-3" /> إلى (الموقع الوجهة)</Label>
                            <Input value={form.toLocation} onChange={e => setField("toLocation", e.target.value)} placeholder="المبنى / الموقع الوجهة" />
                          </div>
                          <div className="space-y-1.5">
                            <Label className="text-xs flex items-center gap-1"><MapPin className="h-3 w-3" /> موقع التسليم</Label>
                            <Input value={form.deliveryLocation} onChange={e => setField("deliveryLocation", e.target.value)} placeholder="المبنى / الطابق / المكتب" />
                          </div>
                        </div>
                        <div className="grid grid-cols-4 gap-4">
                          <div className="space-y-1.5">
                            <Label className="text-xs flex items-center gap-1"><CalendarDays className="h-3 w-3" /> التاريخ المطلوب</Label>
                            <Input type="date" value={form.neededDate} onChange={e => setField("neededDate", e.target.value)} />
                          </div>
                          <div className="space-y-1.5">
                            <Label className="text-xs">الوقت المطلوب</Label>
                            <Input type="time" value={form.time} onChange={e => setField("time", e.target.value)} />
                          </div>
                          <div className="space-y-1.5">
                            <Label className="text-xs">المنسق</Label>
                            <Input value={form.coordinator} onChange={e => setField("coordinator", e.target.value)} placeholder="اسم المنسق" />
                          </div>
                          <div className="space-y-1.5">
                            <Label className="text-xs">جوال المنسق</Label>
                            <Input value={form.coordinatorPhone} onChange={e => setField("coordinatorPhone", e.target.value)} placeholder="05xxxxxxxx" dir="ltr" className="text-end" />
                          </div>
                        </div>
                      </div>
                    )}

                    {/* Section 3: Material Supply Details (only for طلب تأمين مواد) */}
                    {form.requestType === "طلب تأمين مواد" && (
                      <>
                        <div className="form-container">
                          <p className="section-title"><span className="step-number">3</span> تفاصيل التوريد</p>
                          <div className="grid grid-cols-3 gap-4">
                            <div className="space-y-1.5">
                              <Label className="text-xs flex items-center gap-1"><MapPin className="h-3 w-3" /> موقع التسليم / المستودع</Label>
                              <Input value={form.warehouse} onChange={e => setField("warehouse", e.target.value)} placeholder="المستودع / المبنى / الطابق" />
                            </div>
                            <div className="space-y-1.5">
                              <Label className="text-xs">المورد المفضل (اختياري)</Label>
                              <Input value={form.supplierPreference} onChange={e => setField("supplierPreference", e.target.value)} placeholder="اسم المورد إن وُجد" />
                            </div>
                            <div className="space-y-1.5">
                              <Label className="text-xs flex items-center gap-1"><CalendarDays className="h-3 w-3" /> التاريخ المطلوب</Label>
                              <Input type="date" value={form.neededDate} onChange={e => setField("neededDate", e.target.value)} />
                            </div>
                          </div>
                          <div className="grid grid-cols-3 gap-4">
                            <div className="space-y-1.5">
                              <Label className="text-xs">سبب الاستعجال (إن وُجد)</Label>
                              <Input value={form.urgencyReason} onChange={e => setField("urgencyReason", e.target.value)} placeholder="سبب الاستعجال إن كان الطلب عاجلاً" />
                            </div>
                            <div className="space-y-1.5">
                              <Label className="text-xs">رمز الميزانية</Label>
                              <Input value={form.budgetCode} onChange={e => setField("budgetCode", e.target.value)} placeholder="رمز بند الميزانية" />
                            </div>
                          </div>
                        </div>

                        {/* Section 4: Material Items - Table Style */}
                        <div className="form-container gold">
                          <div className="flex items-center justify-between mb-3">
                            <p className="section-title gold"><span className="step-number gold">4</span> قائمة المواد المطلوبة</p>
                            <Button variant="outline" size="sm" onClick={addMaterialItem} className="gap-1"><Plus className="h-3 w-3" /> إضافة صنف</Button>
                          </div>
                          {materialItems.length === 0 ? (
                            <p className="text-sm text-muted-foreground text-center py-6 border rounded-lg border-dashed">اضغط "إضافة صنف" لإضافة المواد المطلوبة</p>
                          ) : (
                            <div className="border rounded-lg overflow-hidden">
                              <Table>
                                <TableHeader>
                                  <TableRow className="bg-muted/50">
                                    <TableHead className="text-right text-xs font-semibold w-[40px]">#</TableHead>
                                    <TableHead className="text-right text-xs font-semibold w-[130px]">النوع</TableHead>
                                    <TableHead className="text-right text-xs font-semibold">الصنف والمواصفات</TableHead>
                                    <TableHead className="text-right text-xs font-semibold w-[110px]">الوحدة</TableHead>
                                    <TableHead className="text-right text-xs font-semibold w-[80px]">الكمية</TableHead>
                                    <TableHead className="text-right text-xs font-semibold w-[150px]">التاريخ المتوقع</TableHead>
                                    <TableHead className="text-right text-xs font-semibold w-[40px]"></TableHead>
                                  </TableRow>
                                </TableHeader>
                                <TableBody>
                                  {materialItems.map((item, i) => (
                                    <TableRow key={i}>
                                      <TableCell className="text-center text-xs text-muted-foreground">{i + 1}</TableCell>
                                      <TableCell className="p-1.5">
                                        <Select value={(item as any).itemType || ""} onValueChange={v => updateMaterialItem(i, "itemType", v)}>
                                          <SelectTrigger className="h-9 text-xs"><SelectValue placeholder="اختر" /></SelectTrigger>
                                          <SelectContent>{MATERIAL_CATEGORIES.map(t => <SelectItem key={t} value={t}>{t}</SelectItem>)}</SelectContent>
                                        </Select>
                                      </TableCell>
                                      <TableCell className="p-1.5">
                                        <Input value={item.name} onChange={e => updateMaterialItem(i, "name", e.target.value)} placeholder="اسم الصنف والمواصفات" className="h-9 text-xs" />
                                      </TableCell>
                                      <TableCell className="p-1.5">
                                        <Select value={item.unit} onValueChange={v => updateMaterialItem(i, "unit", v)}>
                                          <SelectTrigger className="h-9 text-xs"><SelectValue /></SelectTrigger>
                                          <SelectContent>{["وحدة", "علبة", "كرتون", "رزمة", "لتر", "كيلو", "متر", "حبة", "طقم"].map(u => <SelectItem key={u} value={u}>{u}</SelectItem>)}</SelectContent>
                                        </Select>
                                      </TableCell>
                                      <TableCell className="p-1.5">
                                        <Input type="number" min={1} value={item.qty} onChange={e => updateMaterialItem(i, "qty", parseInt(e.target.value) || 1)} className="h-9 text-xs text-center" />
                                      </TableCell>
                                      <TableCell className="p-1.5">
                                        <Input type="date" value={(item as any).expectedDate || ""} onChange={e => updateMaterialItem(i, "expectedDate", e.target.value)} className="h-9 text-xs" />
                                      </TableCell>
                                      <TableCell className="p-1.5">
                                        <Button variant="ghost" size="icon" className="h-8 w-8 text-destructive" onClick={() => removeMaterialItem(i)}><Trash2 className="h-3.5 w-3.5" /></Button>
                                      </TableCell>
                                    </TableRow>
                                  ))}
                                </TableBody>
                              </Table>
                            </div>
                          )}
                        </div>
                      </>
                    )}

                    {/* Section: Correspondence Details (only for مراسلات) */}
                    {form.requestType === "مراسلات" && (
                      <div className="form-container gold">
                        <p className="section-title gold"><span className="step-number gold">4</span> تفاصيل المراسلة</p>
                        <div className="grid grid-cols-3 gap-4">
                          <div className="space-y-1.5">
                            <Label className="text-xs flex items-center gap-1"><Hash className="h-3 w-3" /> الرقم المرجعي</Label>
                            <Input value={form.referenceNumber} onChange={e => setField("referenceNumber", e.target.value)} placeholder="رقم الخطاب / المرجع" />
                          </div>
                          <div className="space-y-1.5">
                            <Label className="text-xs flex items-center gap-1"><Mail className="h-3 w-3" /> الموضوع</Label>
                            <Input value={form.subject} onChange={e => setField("subject", e.target.value)} placeholder="موضوع المراسلة" />
                          </div>
                          <div className="space-y-1.5">
                            <Label className="text-xs flex items-center gap-1"><CalendarDays className="h-3 w-3" /> الموعد النهائي للرد</Label>
                            <Input type="date" value={form.responseDeadline} onChange={e => setField("responseDeadline", e.target.value)} />
                          </div>
                        </div>
                        <div className="grid grid-cols-2 gap-4">
                          <div className="space-y-3">
                            <p className="text-xs font-semibold text-muted-foreground flex items-center gap-1"><Send className="h-3 w-3" /> المُرسل</p>
                            <div className="space-y-1.5">
                              <Label className="text-xs">اسم المُرسل</Label>
                              <Input value={form.senderName} onChange={e => setField("senderName", e.target.value)} placeholder="اسم المُرسل" />
                            </div>
                            <div className="space-y-1.5">
                              <Label className="text-xs">الجهة المُرسلة</Label>
                              <Input value={form.senderOrg} onChange={e => setField("senderOrg", e.target.value)} placeholder="اسم الجهة / الإدارة" />
                            </div>
                          </div>
                          <div className="space-y-3">
                            <p className="text-xs font-semibold text-muted-foreground flex items-center gap-1"><MailOpen className="h-3 w-3" /> المُستلم</p>
                            <div className="space-y-1.5">
                              <Label className="text-xs">اسم المُستلم</Label>
                              <Input value={form.recipientName} onChange={e => setField("recipientName", e.target.value)} placeholder="اسم المُستلم" />
                            </div>
                            <div className="space-y-1.5">
                              <Label className="text-xs">الجهة المُستلمة</Label>
                              <Input value={form.recipientOrg} onChange={e => setField("recipientOrg", e.target.value)} placeholder="اسم الجهة / الإدارة" />
                            </div>
                          </div>
                        </div>
                        <div className="toggle-row gold">
                          <Label className="text-sm flex items-center gap-2"><Reply className="h-4 w-4" /> يتطلب رداً</Label>
                          <input type="checkbox" checked={form.responseRequired as boolean} onChange={e => setField("responseRequired", e.target.checked)} className="h-4 w-4 accent-primary" />
                        </div>
                      </div>
                    )}

                    {/* Section: Cost & Notes */}
                    <div className="form-container">
                      <p className="section-title"><span className="step-number">{form.requestType === "طلب تأمين مواد" ? "5" : form.requestType === "مراسلات" ? "5" : "4"}</span> {form.requestType === "طلب تأمين مواد" ? "الميزانية والملاحظات" : "التكلفة والملاحظات"}</p>
                      <div className="grid grid-cols-3 gap-4">
                        <div className="space-y-1.5">
                          <Label className="text-xs">{form.requestType === "طلب تأمين مواد" ? "التكلفة التقديرية الإجمالية (ر.س)" : "التكلفة التقديرية (ر.س)"}</Label>
                          <Input type="number" value={form.cost} onChange={e => setField("cost", e.target.value)} placeholder="0" />
                        </div>
                        {form.requestType === "طلب خدمة" && (
                          <div className="space-y-1.5">
                            <Label className="text-xs">الكمية</Label>
                            <Input type="number" min={1} value={form.quantity} onChange={e => setField("quantity", e.target.value)} />
                          </div>
                        )}
                      </div>
                      <div className="grid grid-cols-2 gap-4">
                        <div className="space-y-1.5">
                          <Label className="text-xs">{form.requestType === "طلب تأمين مواد" ? "وصف الطلب / المبررات" : "وصف الطلب"}</Label>
                          <Textarea value={form.desc} onChange={e => setField("desc", e.target.value)} placeholder={form.requestType === "طلب تأمين مواد" ? "تفاصيل ومبررات طلب المواد..." : "تفاصيل الطلب..."} rows={3} />
                        </div>
                        <div className="space-y-1.5">
                          <Label className="text-xs">ملاحظات إضافية</Label>
                          <Textarea value={form.notes} onChange={e => setField("notes", e.target.value)} placeholder="ملاحظات إضافية..." rows={3} />
                        </div>
                      </div>
                    </div>

                    {/* Section: Attachments */}
                    <div className="form-container gold">
                      <p className="section-title gold"><span className="step-number gold">{form.requestType === "طلب تأمين مواد" ? "6" : form.requestType === "مراسلات" ? "6" : "5"}</span> المرفقات</p>
                      <div className="space-y-3">
                        <label className="flex flex-col items-center justify-center gap-2 p-6 border-2 border-dashed border-primary/30 rounded-xl cursor-pointer hover:bg-primary/5 transition-colors">
                          <Upload className="h-8 w-8 text-primary/50" />
                          <span className="text-sm text-muted-foreground">اسحب الملفات هنا أو اضغط للاختيار</span>
                          <span className="text-xs text-muted-foreground">(PDF, صور، مستندات - حد أقصى 10 ميجابايت)</span>
                          <input type="file" multiple className="hidden" onChange={handleFileUpload} accept=".pdf,.doc,.docx,.xls,.xlsx,.jpg,.jpeg,.png,.webp" />
                        </label>
                        {attachments.length > 0 && (
                          <div className="space-y-2">
                            {attachments.map((att, i) => (
                              <div key={i} className="flex items-center gap-3 p-2.5 rounded-lg bg-muted/50 border">
                                <File className="h-4 w-4 text-primary shrink-0" />
                                <div className="flex-1 min-w-0">
                                  <p className="text-sm font-medium truncate">{att.name}</p>
                                  <p className="text-xs text-muted-foreground">{formatFileSize(att.size)}</p>
                                </div>
                                <Button type="button" variant="ghost" size="icon" className="h-7 w-7 shrink-0 text-destructive hover:text-destructive" onClick={() => removeAttachment(i)}>
                                  <X className="h-3.5 w-3.5" />
                                </Button>
                              </div>
                            ))}
                          </div>
                        )}
                      </div>
                    </div>
                  </div>
                </div>
              </TabsContent>
            </Tabs>
          </div>

          <div className="flex justify-end gap-3 px-6 py-3 border-t bg-muted/30 shrink-0">
            <Button variant="outline" onClick={() => { setShowForm(false); resetForm() }}>إلغاء</Button>
            <Button onClick={handleSubmit} disabled={!form.title || !form.requestedBy || createRequest.isPending || updateRequest.isPending} className="gap-2">
              {(createRequest.isPending || updateRequest.isPending) && <Loader2 className="h-4 w-4 animate-spin" />}
              <Send className="h-4 w-4" />
              {editingRequest ? "تحديث الطلب" : "إرسال الطلب"}
            </Button>
          </div>
        </DialogContent>
      </Dialog>

      {/* =========== Detail Sheet =========== */}
      <Sheet open={!!showDetail} onOpenChange={() => setShowDetail(null)}>
        <SheetContent side="left" className="w-[550px] sm:w-[650px] p-0 flex flex-col" dir="rtl">
          <SheetHeader className="px-6 py-4 pe-12 shrink-0 rounded-t-lg" style={{ background: 'linear-gradient(135deg, hsl(82 53% 49%), hsl(82 45% 36%))' }}>
            <SheetTitle className="flex items-center gap-2 text-white text-lg font-bold">
              <FileText className="h-5 w-5" />
              تفاصيل الطلب {showDetail?.request_number}
            </SheetTitle>
          </SheetHeader>
          {showDetail && (
            <>
              <ScrollArea className="flex-1 min-h-0 px-6 py-4" dir="ltr">
                <div className="space-y-5" dir="rtl">
                  {/* Status & Priority Bar */}
                  <div className="flex items-center gap-2 flex-wrap">
                    <Badge variant={statusConfig[showDetail.status]?.variant || "secondary"} className="gap-1">
                      {(() => { const Icon = statusConfig[showDetail.status]?.icon || AlertTriangle; return <Icon className="h-3 w-3" /> })()}
                      {showDetail.status}
                    </Badge>
                    <Badge variant="outline">{showDetail.request_type}</Badge>
                    {(() => {
                      const pc = priorityConfig[showDetail.priority || "عادية"]
                      return <span className={`text-xs font-medium px-2 py-0.5 rounded-full ${pc?.bg} ${pc?.color}`}>{showDetail.priority}</span>
                    })()}
                  </div>

                  {/* Workflow Progress */}
                  <ServiceWorkflowMap currentStatus={showDetail.status} />

                  <div className="summary-card">
                    <div className="grid grid-cols-2 gap-4">
                      {[
                        { label: "العنوان", value: showDetail.title, icon: FileText },
                        { label: "التصنيف", value: showDetail.category, icon: Package },
                        { label: "مقدم الطلب", value: showDetail.requested_by, icon: User },
                        { label: "القسم", value: showDetail.department || "-", icon: Building2 },
                        { label: "رقم الجوال", value: showDetail.requester_phone || "-", icon: Phone, dir: "ltr" as const },
                        { label: "موقع التسليم", value: showDetail.delivery_location || "-", icon: MapPin },
                        { label: "التاريخ المطلوب", value: showDetail.needed_date || "-", icon: CalendarDays },
                        { label: "التكلفة التقديرية", value: `${showDetail.estimated_cost || 0} ر.س`, icon: FileText },
                      ].map((f, i) => (
                        <div key={i} className="flex items-start gap-2">
                          <f.icon className="h-4 w-4 text-muted-foreground mt-0.5 shrink-0" />
                          <div>
                            <p className="text-xs text-muted-foreground">{f.label}</p>
                            <p className="font-medium text-sm" dir={f.dir}>{f.value}</p>
                          </div>
                        </div>
                      ))}
                    </div>
                  </div>

                  {showDetail.description && (
                    <div className="form-container">
                      <p className="text-xs text-muted-foreground mb-1">وصف الطلب</p>
                      <p className="text-sm leading-relaxed">{showDetail.description}</p>
                    </div>
                  )}

                  {/* Material items */}
                  {showDetail.request_type === "طلب تأمين مواد" && Array.isArray(showDetail.items) && (showDetail.items as any[]).length > 0 && (
                    <div className="form-container gold">
                      <p className="text-xs text-muted-foreground mb-2 font-semibold">📦 المواد المطلوبة</p>
                      <Table>
                        <TableHeader><TableRow>
                          <TableHead className="text-right">#</TableHead>
                          <TableHead className="text-right">الصنف</TableHead>
                          <TableHead className="text-right">الكمية</TableHead>
                          <TableHead className="text-right">الوحدة</TableHead>
                        </TableRow></TableHeader>
                        <TableBody>
                          {(showDetail.items as any[]).map((item: any, i: number) => (
                            <TableRow key={i}>
                              <TableCell>{i + 1}</TableCell>
                              <TableCell>{item.name}</TableCell>
                              <TableCell>{item.qty}</TableCell>
                              <TableCell>{item.unit}</TableCell>
                            </TableRow>
                          ))}
                        </TableBody>
                      </Table>
                    </div>
                  )}

                  {showDetail.notes && (
                    <div className="form-container">
                      <p className="text-xs text-muted-foreground mb-1">ملاحظات</p>
                      <p className="text-sm">{showDetail.notes}</p>
                    </div>
                  )}

                  {/* Timeline */}
                  <div className="form-container">
                    <p className="text-xs text-muted-foreground mb-2 font-semibold">📅 المراحل الزمنية</p>
                    <div className="space-y-2 text-sm">
                      <div className="flex justify-between"><span>تاريخ الإنشاء</span><span className="font-mono text-xs">{showDetail.created_at?.split("T")[0]}</span></div>
                      {showDetail.approval_date && <div className="flex justify-between"><span>تاريخ الاعتماد</span><span className="font-mono text-xs">{showDetail.approval_date}</span></div>}
                      {showDetail.completed_at && <div className="flex justify-between"><span>تاريخ الإكمال</span><span className="font-mono text-xs">{showDetail.completed_at?.split("T")[0]}</span></div>}
                    </div>
                  </div>
                </div>
              </ScrollArea>

              {/* Sticky Action Footer */}
              <div className="shrink-0 border-t bg-muted/30 px-6 py-3 flex flex-wrap items-center gap-2">
                <Button size="sm" variant="outline" onClick={() => handlePrint(showDetail)} className="gap-1.5">
                  <Printer className="h-3.5 w-3.5" /> طباعة
                </Button>
                {showDetail.status === "جديد" && (
                  <>
                    <Button size="sm" variant="outline" onClick={() => { openEditForm(showDetail); setShowDetail(null) }} className="gap-1.5">
                      <Edit className="h-3.5 w-3.5" /> تعديل
                    </Button>
                    <Button size="sm" onClick={() => { handleStatusChange(showDetail.id, "قيد المعالجة"); setShowDetail(null) }} className="gap-1.5">
                      <Clock className="h-3.5 w-3.5" /> بدء المعالجة
                    </Button>
                    <div className="flex-1" />
                    <Button size="sm" variant="destructive" onClick={() => { handleStatusChange(showDetail.id, "مرفوض"); setShowDetail(null) }} className="gap-1.5">
                      <XCircle className="h-3.5 w-3.5" /> رفض
                    </Button>
                  </>
                )}
                {showDetail.status === "قيد المعالجة" && (
                  <>
                    <Button size="sm" onClick={() => { handleStatusChange(showDetail.id, "معتمد"); setShowDetail(null) }} className="gap-1.5 bg-primary">
                      <CheckCircle2 className="h-3.5 w-3.5" /> اعتماد
                    </Button>
                    <Button size="sm" variant="outline" onClick={() => { handleStatusChange(showDetail.id, "مكتمل"); setShowDetail(null) }} className="gap-1.5">
                      <CheckCircle2 className="h-3.5 w-3.5" /> إكمال
                    </Button>
                  </>
                )}
                {showDetail.status === "معتمد" && (
                  <Button size="sm" onClick={() => { handleStatusChange(showDetail.id, "مكتمل"); setShowDetail(null) }} className="gap-1.5">
                    <CheckCircle2 className="h-3.5 w-3.5" /> إكمال الطلب
                  </Button>
                )}
              </div>
            </>
          )}
        </SheetContent>
      </Sheet>

      {/* Delete Confirm */}
      <ConfirmDialog
        open={!!deleteId}
        onOpenChange={() => setDeleteId(null)}
        title="حذف الطلب"
        description="هل أنت متأكد من حذف هذا الطلب؟ لا يمكن التراجع."
        onConfirm={() => { if (deleteId) deleteRequest.mutate(deleteId); setDeleteId(null) }}
      />
    </div>
  )
}
