import { FormTabs, FormTabItem } from "@/components/ui/form-tabs"
import { useState, useMemo } from "react"
import { Layout } from "@/components/Layout"
import { StatCard } from "@/components/StatCard"
import { Card, CardContent } from "@/components/ui/card"
import { Badge } from "@/components/ui/badge"
import { Button } from "@/components/ui/button"
import { Input } from "@/components/ui/input"
import { Label } from "@/components/ui/label"
import { Textarea } from "@/components/ui/textarea"
import { Select, SelectContent, SelectItem, SelectTrigger, SelectValue } from "@/components/ui/select"
import { Skeleton } from "@/components/ui/skeleton"
import { Table, TableBody, TableCell, TableHead, TableHeader, TableRow } from "@/components/ui/table"
import { Tabs, TabsContent, TabsList, TabsTrigger } from "@/components/ui/tabs"
import { Dialog, DialogContent, DialogHeader, DialogTitle, DialogFooter } from "@/components/ui/dialog"
import { Sheet, SheetContent, SheetHeader, SheetTitle } from "@/components/ui/sheet"
import { RowActionsMenu } from "@/components/RowActionsMenu"
import { ConfirmDialog } from "@/components/ConfirmDialog"
import { toast } from "@/components/ui/sonner"
import { cn } from "@/lib/utils"
import {
  ClipboardList, Plus, Search, Filter, Monitor, Laptop, Printer, Server,
  Smartphone, Wifi, HardDrive, CheckCircle2, AlertTriangle, Clock, Package,
  Loader2, DollarSign, User, Calendar, FileText, Brain, Sparkles, X, RefreshCw,
  ShieldCheck, TrendingUp, Zap, Eye, Pencil, Trash2, Upload, Paperclip, File,
  FilePlus2, SearchCheck, Stamp, Play, Star, Lock, CircleDot, Banknote, PackageCheck,
  ShoppingCart, ArrowRightLeft, Undo2
} from "lucide-react"
import {
  useITEquipmentRequests, useCreateITEquipmentRequest,
  useUpdateITEquipmentRequest, useDeleteITEquipmentRequest,
  type ITEquipmentRequest
} from "@/hooks/useITEquipmentRequests"
import { supabase } from "@/integrations/supabase/client"
import { AIResultSheet } from "@/components/events/AIResultSheet"
import { WorkflowMapButton, type WorkflowStage } from "@/components/WorkflowMapButton"
import { CustodyHandoverDialog, type CustodyFormData } from "@/components/it/CustodyHandoverDialog"

const equipmentWorkflowStages: WorkflowStage[] = [
  { key: "submit", label: "تقديم الطلب", icon: FilePlus2, desc: "تقديم طلب توفير جهاز أو معدة تقنية", responsible: "مقدم الطلب" },
  { key: "review", label: "مراجعة فنية", icon: SearchCheck, desc: "مراجعة الطلب من الفني ووضع المرئيات الفنية", responsible: "الفني المختص" },
  { key: "approve", label: "الاعتماد والصرف", icon: Stamp, desc: "قبول أو رفض — في حالة القبول يُحوّل للمسؤول لتحديد طريقة الصرف", responsible: "المسؤول المعتمد" },
  { key: "execute", label: "التنفيذ", icon: Play, desc: "تنفيذ عملية التوفير والتسليم", responsible: "فريق التنفيذ" },
  { key: "evaluate", label: "التقييم", icon: Star, desc: "تقييم جودة التجهيز والمطابقة للمواصفات", responsible: "مقدم الطلب" },
  { key: "close", label: "الإغلاق", icon: Lock, desc: "إقفال الطلب نهائياً وأرشفته", responsible: "مدير القسم" },
]

const categories = ["حاسب مكتبي", "حاسب محمول", "طابعة", "خادم", "شبكات", "هاتف IP", "شاشة", "ماسح ضوئي", "أخرى"]
const priorities = ["عاجلة", "عالية", "متوسطة", "منخفضة"]
const reqStatuses = ["جديد", "قيد المراجعة", "معتمد", "مرفوض", "قيد التنفيذ", "مكتمل", "ملغي"]
const departments = ["تقنية المعلومات", "المالية", "الموارد البشرية", "الإدارة العامة", "التشغيل", "التسويق", "الأكاديمية", "المشتريات"]

const statusColors: Record<string, string> = {
  "جديد": "bg-info/15 text-info",
  "قيد المراجعة": "bg-warning/15 text-warning",
  "معتمد": "bg-success/15 text-success",
  "مرفوض": "bg-destructive/15 text-destructive",
  "قيد التنفيذ": "bg-primary/15 text-primary",
  "مكتمل": "bg-success/15 text-success",
  "ملغي": "bg-muted text-muted-foreground",
}

const priorityColors: Record<string, string> = {
  "عاجلة": "bg-destructive/15 text-destructive",
  "عالية": "bg-warning/15 text-warning",
  "متوسطة": "bg-info/15 text-info",
  "منخفضة": "bg-muted text-muted-foreground",
}

const typeIcons: Record<string, React.ElementType> = {
  "حاسب مكتبي": Monitor, "حاسب محمول": Laptop, "طابعة": Printer,
  "خادم": Server, "شبكات": Wifi, "هاتف IP": Smartphone,
  "شاشة": Monitor, "ماسح ضوئي": Printer, "أخرى": HardDrive,
}

const emptyForm = {
  title: "", description: "", category: "حاسب مكتبي", quantity: "1",
  priority: "متوسطة", requester: "", department: "", justification: "",
  estimated_cost: "", vendor: "", delivery_date: "", notes: "",
}

export default function ITEquipmentRequests() {
  const { data: requests = [], isLoading } = useITEquipmentRequests()
  const createMutation = useCreateITEquipmentRequest()
  const updateMutation = useUpdateITEquipmentRequest()
  const deleteMutation = useDeleteITEquipmentRequest()

  const [search, setSearch] = useState("")
  const [activeTab, setActiveTab] = useState("all")
  const [showForm, setShowForm] = useState(false)
  const [formTab, setFormTab] = useState("basic")
  const [editItem, setEditItem] = useState<ITEquipmentRequest | null>(null)
  const [form, setForm] = useState(emptyForm)
  const [detailItem, setDetailItem] = useState<ITEquipmentRequest | null>(null)
  const [deleteId, setDeleteId] = useState<string | null>(null)
  const [formAttachments, setFormAttachments] = useState<{ file: File; label: string }[]>([])

  // Approval dialog
  const [approvalItem, setApprovalItem] = useState<ITEquipmentRequest | null>(null)
  const [approvalDecision, setApprovalDecision] = useState<"approve" | "reject">("approve")
  const [approvalProvisionMethod, setApprovalProvisionMethod] = useState("")
  const [approvalRejectionReason, setApprovalRejectionReason] = useState("")
  const [approvalNotes, setApprovalNotes] = useState("")
  const [approvalApprover, setApprovalApprover] = useState("")

  // Technical review dialog
  const [reviewItem, setReviewItem] = useState<ITEquipmentRequest | null>(null)
  const [reviewText, setReviewText] = useState("")
  const [reviewerName, setReviewerName] = useState("")

  // Custody handover
  const [custodyItem, setCustodyItem] = useState<ITEquipmentRequest | null>(null)

  const [aiLoading, setAiLoading] = useState(false)
  const [aiResult, setAiResult] = useState("")
  const [showAiSheet, setShowAiSheet] = useState(false)

  // Stats
  const stats = useMemo(() => {
    const total = requests.length
    const newR = requests.filter(r => r.status === "جديد").length
    const approved = requests.filter(r => r.status === "معتمد").length
    const inProgress = requests.filter(r => r.status === "قيد التنفيذ").length
    const completed = requests.filter(r => r.status === "مكتمل").length
    const rejected = requests.filter(r => r.status === "مرفوض").length
    const totalCost = requests.reduce((s, r) => s + (r.estimatedCost || 0), 0)
    const urgent = requests.filter(r => r.priority === "عاجلة" && !["مكتمل", "ملغي", "مرفوض"].includes(r.status)).length
    return { total, newR, approved, inProgress, completed, rejected, totalCost, urgent }
  }, [requests])

  // Filter
  const filtered = useMemo(() => {
    let list = requests
    if (activeTab !== "all") list = list.filter(r => r.status === activeTab)
    if (search) {
      const s = search.toLowerCase()
      list = list.filter(r =>
        r.title.toLowerCase().includes(s) ||
        r.requestNumber.toLowerCase().includes(s) ||
        r.requester?.toLowerCase().includes(s) ||
        r.department?.toLowerCase().includes(s)
      )
    }
    return list
  }, [requests, activeTab, search])

  // Form handlers
  const openNewForm = () => {
    setEditItem(null)
    setForm(emptyForm)
    setFormTab("basic")
    setFormAttachments([])
    setShowForm(true)
  }

  const openEditForm = (item: ITEquipmentRequest) => {
    setEditItem(item)
    setForm({
      title: item.title, description: item.description || "", category: item.category,
      quantity: String(item.quantity), priority: item.priority, requester: item.requester || "",
      department: item.department || "", justification: item.justification || "",
      estimated_cost: item.estimatedCost ? String(item.estimatedCost) : "",
      vendor: item.vendor || "", delivery_date: item.deliveryDate || "", notes: item.notes || "",
    })
    setFormTab("basic")
    setFormAttachments([])
    setShowForm(true)
  }

  const handleSave = async () => {
    if (!form.title.trim()) return toast.error("يرجى إدخال عنوان الطلب")
    if (!form.requester.trim()) return toast.error("يرجى إدخال اسم مقدم الطلب")

    const payload: Record<string, unknown> = {
      title: form.title,
      description: form.description || null,
      category: form.category,
      quantity: parseInt(form.quantity) || 1,
      priority: form.priority,
      requester: form.requester || null,
      department: form.department || null,
      justification: form.justification || null,
      estimated_cost: form.estimated_cost ? parseFloat(form.estimated_cost) : null,
      vendor: form.vendor || null,
      delivery_date: form.delivery_date || null,
      notes: form.notes || null,
      updated_at: new Date().toISOString(),
    }

    if (editItem) {
      await updateMutation.mutateAsync({ id: editItem.id, ...payload })
    } else {
      await createMutation.mutateAsync(payload)
    }
    setShowForm(false)
  }

  const handleDelete = async (id: string) => {
    await deleteMutation.mutateAsync(id)
    setDeleteId(null)
  }

  const handleStatusChange = async (item: ITEquipmentRequest, newStatus: string) => {
    const updates: Record<string, unknown> = { status: newStatus, updated_at: new Date().toISOString() }
    await updateMutation.mutateAsync({ id: item.id, ...updates })
  }

  // Confirm receipt from procurement (for PR-linked requests)
  const handleConfirmReceipt = async (item: ITEquipmentRequest) => {
    if (!item.linkedPrId) return

    const { data: pr } = await supabase
      .from("purchase_requisitions")
      .select("status, pr_number")
      .eq("id", item.linkedPrId)
      .single()

    if (!pr || (pr.status !== "مستلم" && pr.status !== "مكتمل")) {
      toast.error("لا يمكن تأكيد الاستلام حالياً", {
        description: `طلب الشراء ${pr?.pr_number || ""} لم يتم استلامه بعد من المشتريات. الحالة الحالية: ${pr?.status || "جديد"}`,
      })
      return
    }

    await updateMutation.mutateAsync({
      id: item.id,
      status: "قيد التنفيذ",
      updated_at: new Date().toISOString(),
    })
    toast.success("تم تأكيد استلام الأجهزة من المشتريات", {
      description: "يمكنك الآن صرف الجهاز وتسليم العهدة",
    })
    setDetailItem(null)
  }

  const handleCustodyClick = async (item: ITEquipmentRequest) => {
    // For PR-linked requests, must be in "قيد التنفيذ" (after confirming receipt)
    if (item.linkedPrId && item.status !== "قيد التنفيذ") {
      toast.error("يجب تأكيد استلام الأجهزة من المشتريات أولاً")
      return
    }
    setCustodyItem(item)
  }

  const handleRevertStatus = async (item: ITEquipmentRequest) => {
    const revertMap: Record<string, { status: string; clear: Record<string, unknown>; label: string }> = {
      "قيد المراجعة": { status: "جديد", clear: { technical_review: null, technical_reviewer: null, technical_review_date: null }, label: "تقديم الطلب" },
      "معتمد": { status: "قيد المراجعة", clear: { approved_by: null, approved_at: null, approval_notes: null, provision_method: null, approved_cost: null, linked_pr_id: null }, label: "المراجعة الفنية" },
      "مرفوض": { status: "قيد المراجعة", clear: { approved_by: null, approved_at: null, approval_notes: null, rejection_reason: null }, label: "المراجعة الفنية" },
      "قيد التنفيذ": { status: "معتمد", clear: {}, label: "الاعتماد" },
      "مكتمل": { status: "قيد التنفيذ", clear: {}, label: "التنفيذ" },
    }
    const target = revertMap[item.status]
    if (!target) return toast.error("لا يمكن التراجع عن هذه المرحلة")

    await updateMutation.mutateAsync({
      id: item.id,
      status: target.status,
      ...target.clear,
      updated_at: new Date().toISOString(),
    })
    toast.success(`تم إرجاع الطلب إلى مرحلة "${target.label}"`)
    setDetailItem(null)
  }

  const openApprovalDialog = (item: ITEquipmentRequest) => {
    setApprovalItem(item)
    setApprovalDecision("approve")
    setApprovalProvisionMethod("")
    setApprovalRejectionReason("")
    setApprovalNotes("")
    setApprovalApprover("")
  }

  const handleApprovalSubmit = async () => {
    if (!approvalItem) return
    if (approvalDecision === "approve" && !approvalProvisionMethod) return toast.error("يرجى تحديد طريقة تأمين الجهاز")
    if (approvalDecision === "reject" && !approvalRejectionReason.trim()) return toast.error("يرجى إدخال سبب الرفض")
    if (!approvalApprover.trim()) return toast.error("يرجى إدخال اسم المعتمد")

    const updates: Record<string, unknown> = {
      updated_at: new Date().toISOString(),
      approved_by: approvalApprover,
      approved_at: new Date().toISOString(),
      approval_notes: approvalNotes || null,
    }

    if (approvalDecision === "approve") {
      updates.status = "معتمد"
      updates.provision_method = approvalProvisionMethod
      if (approvalItem.estimatedCost) updates.approved_cost = approvalItem.estimatedCost

      // Auto-create Purchase Requisition when method is purchase or finance transfer
      if (approvalProvisionMethod === "تحويل للمالية (المشتريات)") {
        try {
          const prNumber = `PR-IT-${Date.now().toString().slice(-6)}`
          const prTitle = `طلب تأمين أجهزة — ${approvalItem.title}`

          const prItems = [{
            description: approvalItem.title,
            category: approvalItem.category,
            quantity: approvalItem.quantity || 1,
            unit: "جهاز",
            unit_price: approvalItem.estimatedCost || 0,
            total: (approvalItem.estimatedCost || 0) * (approvalItem.quantity || 1),
            specs: approvalItem.description || "",
          }]

          const { data: prData, error: prError } = await supabase
            .from("purchase_requisitions")
            .insert({
              pr_number: prNumber,
              title: prTitle,
              description: `طلب مُنشأ تلقائياً من طلب تأمين أجهزة رقم ${approvalItem.requestNumber}.\nمحوّل لإدارة المشتريات/المالية لتأمين المطلوب.`,
              requested_by: approvalItem.requester || approvalApprover,
              requested_date: new Date().toISOString().split("T")[0],
              department: approvalItem.department || "تقنية المعلومات",
              priority: approvalItem.priority || "متوسطة",
              status: "جديد",
              justification: approvalItem.justification || `طلب تأمين جهاز: ${approvalItem.title}`,
              items: prItems as any,
              total_amount: (approvalItem.estimatedCost || 0) * (approvalItem.quantity || 1),
              notes: `مرجع طلب الأجهزة: ${approvalItem.requestNumber} | طريقة التأمين: ${approvalProvisionMethod} | معتمد بواسطة: ${approvalApprover}`,
            } as any)
            .select("id")
            .single()

          if (prError) {
            console.error("PR creation error:", prError)
            toast.error("تم اعتماد الطلب لكن فشل إنشاء طلب الشراء تلقائياً")
          } else if (prData) {
            updates.linked_pr_id = prData.id
            toast.success(
              `تم إنشاء طلب احتياج ${prNumber} وربطه بالطلب تلقائياً`,
              { description: "تم تحويل الطلب لإدارة المشتريات/المالية لتأمين المطلوب" }
            )
          }
        } catch (e) {
          console.error("PR auto-creation failed:", e)
          toast.error("فشل إنشاء طلب الشراء التلقائي")
        }
      }
    } else {
      updates.status = "مرفوض"
      updates.rejection_reason = approvalRejectionReason
    }

    await updateMutation.mutateAsync({ id: approvalItem.id, ...updates })
    setApprovalItem(null)
    setDetailItem(null)
  }

  const openTechnicalReview = (item: ITEquipmentRequest) => {
    setReviewItem(item)
    setReviewText(item.technicalReview || "")
    setReviewerName(item.technicalReviewer || "")
  }

  const handleTechnicalReviewSubmit = async () => {
    if (!reviewItem) return
    if (!reviewText.trim()) return toast.error("يرجى إدخال المرئيات الفنية")
    if (!reviewerName.trim()) return toast.error("يرجى إدخال اسم الفني")

    await updateMutation.mutateAsync({
      id: reviewItem.id,
      status: "قيد المراجعة",
      technical_review: reviewText,
      technical_reviewer: reviewerName,
      technical_review_date: new Date().toISOString(),
      updated_at: new Date().toISOString(),
    })
    setReviewItem(null)
    setDetailItem(null)
  }

  // AI Analysis
  const handleAIAnalysis = async () => {
    setAiLoading(true)
    setShowAiSheet(true)
    setAiResult("")
    try {
      const context = JSON.stringify({
        total: stats.total, newR: stats.newR, approved: stats.approved,
        inProgress: stats.inProgress, completed: stats.completed,
        rejected: stats.rejected, totalCost: stats.totalCost, urgent: stats.urgent,
        requests: requests.slice(0, 20).map(r => ({
          title: r.title, category: r.category, priority: r.priority,
          status: r.status, cost: r.estimatedCost, department: r.department,
          date: r.createdAt,
        })),
      })
      const { data, error } = await supabase.functions.invoke("it-support-ai", {
        body: {
          prompt: "حلل طلبات تجهيز المعدات التقنية التالية وقدم ملخصاً تنفيذياً مع توصيات لتحسين عملية الشراء وترشيد التكاليف وأولويات التنفيذ.",
          context,
          type: "analysis",
        },
      })
      if (error) throw error
      setAiResult(data?.result || "لا توجد نتائج")
    } catch {
      toast.error("فشل في التحليل الذكي")
      setAiResult("حدث خطأ أثناء التحليل")
    } finally {
      setAiLoading(false)
    }
  }

  // Print card
  const handlePrintCard = (item: ITEquipmentRequest) => {
    const html = `<div style="font-family:Arial;direction:rtl;padding:30px">
      <h2 style="color:#2d6a4f;border-bottom:2px solid #2d6a4f;padding-bottom:10px">طلب تجهيز - ${item.requestNumber}</h2>
      <table style="width:100%;border-collapse:collapse;margin-top:15px">
        <tr><td style="padding:8px;font-weight:bold;width:30%">العنوان</td><td style="padding:8px">${item.title}</td></tr>
        <tr style="background:#f8f9fa"><td style="padding:8px;font-weight:bold">النوع</td><td style="padding:8px">${item.category}</td></tr>
        <tr><td style="padding:8px;font-weight:bold">الكمية</td><td style="padding:8px">${item.quantity}</td></tr>
        <tr style="background:#f8f9fa"><td style="padding:8px;font-weight:bold">الأولوية</td><td style="padding:8px">${item.priority}</td></tr>
        <tr><td style="padding:8px;font-weight:bold">الحالة</td><td style="padding:8px">${item.status}</td></tr>
        <tr style="background:#f8f9fa"><td style="padding:8px;font-weight:bold">مقدم الطلب</td><td style="padding:8px">${item.requester || "-"}</td></tr>
        <tr><td style="padding:8px;font-weight:bold">القسم</td><td style="padding:8px">${item.department || "-"}</td></tr>
        <tr style="background:#f8f9fa"><td style="padding:8px;font-weight:bold">التكلفة التقديرية</td><td style="padding:8px">${item.estimatedCost ? item.estimatedCost.toLocaleString() + " ر.س" : "-"}</td></tr>
        <tr><td style="padding:8px;font-weight:bold">المورد</td><td style="padding:8px">${item.vendor || "-"}</td></tr>
        <tr style="background:#f8f9fa"><td style="padding:8px;font-weight:bold">المبررات</td><td style="padding:8px">${item.justification || "-"}</td></tr>
        <tr><td style="padding:8px;font-weight:bold">ملاحظات</td><td style="padding:8px">${item.notes || "-"}</td></tr>
      </table>
      <p style="text-align:center;margin-top:30px;color:#666;font-size:11px">تم الطباعة: ${new Date().toLocaleDateString("ar-SA")}</p>
    </div>`
    const win = window.open("", "_blank", "width=900,height=700")
    if (!win) return
    win.document.write(`<html dir="rtl"><head><title>طلب تجهيز ${item.requestNumber}</title></head><body>${html}</body></html>`)
    win.document.close()
    setTimeout(() => win.print(), 500)
  }

  const tabCounts = useMemo(() => {
    const counts: Record<string, number> = { all: requests.length }
    reqStatuses.forEach(s => { counts[s] = requests.filter(r => r.status === s).length })
    return counts
  }, [requests])

  return (
    <Layout title="طلبات التجهيز">
      <div className="p-6 space-y-5" dir="rtl">
        {/* Header */}
        <div className="flex items-center justify-between">
          <div className="flex items-center gap-3">
            <div className="p-2.5 rounded-xl bg-warning/10">
              <ClipboardList className="h-6 w-6 text-warning" />
            </div>
            <div>
              <h1 className="text-2xl font-bold text-foreground">طلبات التجهيز</h1>
              <p className="text-sm text-muted-foreground">إدارة طلبات توفير الأجهزة والمعدات التقنية</p>
            </div>
          </div>
          <div className="flex items-center gap-2">
            <Button variant="outline" size="sm" onClick={handleAIAnalysis} disabled={aiLoading} className="gap-1.5">
              {aiLoading ? <Loader2 className="h-4 w-4 animate-spin" /> : <Brain className="h-4 w-4" />}
              تحليل ذكي
            </Button>
            <Button onClick={openNewForm} className="gap-2">
              <Plus className="h-4 w-4" /> طلب جديد
            </Button>
          </div>
        </div>

        {/* KPIs */}
        <div className="grid grid-cols-2 sm:grid-cols-4 lg:grid-cols-8 gap-3">
          <StatCard title="إجمالي الطلبات" value={stats.total} icon={ClipboardList} variant="info" />
          <StatCard title="جديدة" value={stats.newR} icon={FileText} variant="blue" />
          <StatCard title="معتمدة" value={stats.approved} icon={CheckCircle2} variant="success" />
          <StatCard title="قيد التنفيذ" value={stats.inProgress} icon={Clock} variant="warning" />
          <StatCard title="مكتملة" value={stats.completed} icon={ShieldCheck} variant="emerald" />
          <StatCard title="مرفوضة" value={stats.rejected} icon={X} variant="rose" />
          <StatCard title="عاجلة" value={stats.urgent} icon={Zap} variant="peach" />
          <StatCard title="التكلفة التقديرية" value={stats.totalCost.toLocaleString()} unit="ر.س" icon={DollarSign} variant="amber" />
        </div>

        {/* Content */}
        <Card className="border-border/50">
          <CardContent className="p-4 space-y-4">
            {/* Search & Tabs */}
            <div className="flex items-center gap-3">
              <div className="relative flex-1 max-w-xs">
                <Search className="absolute right-3 top-1/2 -translate-y-1/2 h-4 w-4 text-muted-foreground" />
                <Input placeholder="بحث..." value={search} onChange={e => setSearch(e.target.value)} className="pr-9 h-9" />
              </div>
              <Tabs value={activeTab} onValueChange={setActiveTab} className="flex-1" dir="rtl">
                <TabsList className="grid grid-cols-6 w-full [direction:rtl]">
                  <TabsTrigger value="all" className="text-xs gap-1">
                    الكل <Badge variant="secondary" className="text-[9px] h-4 px-1">{tabCounts.all}</Badge>
                  </TabsTrigger>
                  <TabsTrigger value="جديد" className="text-xs gap-1">
                    جديدة <Badge variant="secondary" className="text-[9px] h-4 px-1">{tabCounts["جديد"]}</Badge>
                  </TabsTrigger>
                  <TabsTrigger value="قيد المراجعة" className="text-xs gap-1">
                    قيد المراجعة <Badge variant="secondary" className="text-[9px] h-4 px-1">{tabCounts["قيد المراجعة"]}</Badge>
                  </TabsTrigger>
                  <TabsTrigger value="معتمد" className="text-xs gap-1">
                    معتمدة <Badge variant="secondary" className="text-[9px] h-4 px-1">{tabCounts["معتمد"]}</Badge>
                  </TabsTrigger>
                  <TabsTrigger value="قيد التنفيذ" className="text-xs gap-1">
                    قيد التنفيذ <Badge variant="secondary" className="text-[9px] h-4 px-1">{tabCounts["قيد التنفيذ"]}</Badge>
                  </TabsTrigger>
                  <TabsTrigger value="مكتمل" className="text-xs gap-1">
                    مكتملة <Badge variant="secondary" className="text-[9px] h-4 px-1">{tabCounts["مكتمل"]}</Badge>
                  </TabsTrigger>
                </TabsList>
              </Tabs>
            </div>

            {/* Table */}
            {isLoading ? (
              <div className="space-y-3">{Array.from({ length: 5 }).map((_, i) => <Skeleton key={i} className="h-12 w-full" />)}</div>
            ) : filtered.length === 0 ? (
              <div className="text-center py-16 space-y-3">
                <ClipboardList className="h-12 w-12 mx-auto text-muted-foreground/30" />
                <p className="text-muted-foreground">لا توجد طلبات</p>
              </div>
            ) : (
              <div className="border rounded-xl overflow-hidden">
                <Table>
                  <TableHeader>
                    <TableRow className="bg-muted/30">
                      <TableHead className="text-right text-xs font-bold">رقم الطلب</TableHead>
                      <TableHead className="text-right text-xs font-bold">العنوان</TableHead>
                      <TableHead className="text-right text-xs font-bold">النوع</TableHead>
                      <TableHead className="text-right text-xs font-bold">الكمية</TableHead>
                      <TableHead className="text-right text-xs font-bold">مقدم الطلب</TableHead>
                      <TableHead className="text-right text-xs font-bold">القسم</TableHead>
                      <TableHead className="text-right text-xs font-bold">الأولوية</TableHead>
                      <TableHead className="text-right text-xs font-bold">التكلفة</TableHead>
                      <TableHead className="text-right text-xs font-bold">الحالة</TableHead>
                      <TableHead className="text-right text-xs font-bold w-[50px]">إجراءات</TableHead>
                    </TableRow>
                  </TableHeader>
                  <TableBody>
                    {filtered.map(req => {
                      const Icon = typeIcons[req.category] || HardDrive
                      return (
                        <TableRow key={req.id} className="hover:bg-muted/20 cursor-pointer" onClick={() => setDetailItem(req)}>
                          <TableCell className="font-mono text-xs text-info">{req.requestNumber}</TableCell>
                          <TableCell className="font-bold text-sm max-w-[200px] truncate">{req.title}</TableCell>
                          <TableCell>
                            <span className="flex items-center gap-1.5 text-xs">
                              <Icon className="h-3.5 w-3.5 text-muted-foreground" /> {req.category}
                            </span>
                          </TableCell>
                          <TableCell className="text-center text-sm font-medium">{req.quantity}</TableCell>
                          <TableCell className="text-xs">{req.requester || "-"}</TableCell>
                          <TableCell className="text-xs">{req.department || "-"}</TableCell>
                          <TableCell>
                            <Badge className={cn("text-[10px]", priorityColors[req.priority])}>{req.priority}</Badge>
                          </TableCell>
                          <TableCell className="text-xs font-mono">{req.estimatedCost ? `${req.estimatedCost.toLocaleString()} ر.س` : "-"}</TableCell>
                          <TableCell>
                            <div className="flex items-center gap-1.5">
                              <Badge className={cn("text-[10px]", statusColors[req.status])}>{req.status}</Badge>
                              {req.linkedPrId && <Badge className="text-[9px] bg-primary/10 text-primary border-primary/20">PR</Badge>}
                            </div>
                          </TableCell>
                          <TableCell onClick={e => e.stopPropagation()}>
                            <RowActionsMenu
                              onView={() => setDetailItem(req)}
                              onEdit={() => openEditForm(req)}
                              onDelete={() => setDeleteId(req.id)}
                              onPrint={() => handlePrintCard(req)}
                              extraActions={[
                                ...(req.status === "جديد" ? [{ label: "مراجعة فنية", icon: <SearchCheck className="h-4 w-4 text-info" />, onClick: () => openTechnicalReview(req) }] : []),
                                ...((req.status === "جديد" || req.status === "قيد المراجعة") ? [{ label: "اعتماد/رفض", icon: <Stamp className="h-4 w-4 text-warning" />, onClick: () => openApprovalDialog(req) }] : []),
                                ...(req.status === "معتمد" && req.linkedPrId ? [{ label: "تأكيد الاستلام من المشتريات", icon: <PackageCheck className="h-4 w-4 text-success" />, onClick: () => handleConfirmReceipt(req) }] : []),
                                ...(req.status === "معتمد" && !req.linkedPrId ? [{ label: "صرف وتسليم العهدة", icon: <Play className="h-4 w-4 text-primary" />, onClick: () => handleCustodyClick(req) }] : []),
                                ...(req.status === "قيد التنفيذ" && req.linkedPrId ? [{ label: "صرف وتسليم العهدة", icon: <Play className="h-4 w-4 text-primary" />, onClick: () => handleCustodyClick(req) }] : []),
                                ...(req.status === "قيد التنفيذ" && !req.linkedPrId ? [{ label: "إكمال", icon: <ShieldCheck className="h-4 w-4 text-success" />, onClick: () => handleStatusChange(req, "مكتمل") }] : []),
                              ]}
                            />
                          </TableCell>
                        </TableRow>
                      )
                    })}
                  </TableBody>
                </Table>
              </div>
            )}
          </CardContent>
        </Card>

        {/* Add/Edit Dialog */}
        <Dialog open={showForm} onOpenChange={setShowForm}>
          <DialogContent className="w-[calc(100vw-2rem)] max-w-2xl max-h-[85vh] p-0 gap-0 flex flex-col overflow-hidden" dir="rtl">
            <DialogHeader className="p-5 pb-3 bg-gradient-to-l from-warning/10 via-primary/5 to-transparent border-b shrink-0">
              <DialogTitle className="text-lg font-bold flex items-center gap-2">
                <ClipboardList className="h-5 w-5 text-warning" />
                {editItem ? "تعديل طلب" : "طلب تجهيز جديد"}
              </DialogTitle>
              <p className="text-xs text-muted-foreground mt-1">أدخل بيانات الطلب التقني المطلوب</p>
            </DialogHeader>

            <Tabs value={formTab} onValueChange={setFormTab} className="flex-1 flex flex-col min-h-0" dir="rtl">
              <div className="px-5 pt-3 shrink-0">
                <FormTabs
                  tabs={[
                    { id: "basic", label: "البيانات الأساسية", icon: ClipboardList },
                    { id: "details", label: "التفاصيل والتكلفة", icon: DollarSign },
                    { id: "attachments", label: "المرفقات", icon: Paperclip, badge: formAttachments.length },
                  ] as FormTabItem[]}
                  activeTab={formTab}
                  onTabChange={setFormTab}
                />
              </div>

              <div className="flex-1 min-h-0 overflow-y-auto">
                <div className="px-5 py-4 space-y-4">
                  <TabsContent value="basic" className="mt-0 space-y-4">
                    <div className="form-section-header primary">1. بيانات الطلب</div>
                    <div className="grid grid-cols-2 gap-4" dir="rtl">
                      <div className="col-span-2">
                        <Label className="text-xs font-bold">عنوان الطلب *</Label>
                        <Input className="mt-1" value={form.title} onChange={e => setForm({ ...form, title: e.target.value })} placeholder="مثال: طلب حواسيب محمولة للمطورين" />
                      </div>
                    </div>
                    <div className="grid grid-cols-2 gap-4" dir="rtl">
                      <div>
                        <Label className="text-xs font-bold">نوع الجهاز</Label>
                        <Select value={form.category} onValueChange={v => setForm({ ...form, category: v })}>
                          <SelectTrigger className="mt-1"><SelectValue /></SelectTrigger>
                          <SelectContent>{categories.map(c => <SelectItem key={c} value={c}>{c}</SelectItem>)}</SelectContent>
                        </Select>
                      </div>
                      <div>
                        <Label className="text-xs font-bold">الكمية</Label>
                        <Input type="number" className="mt-1" value={form.quantity} onChange={e => setForm({ ...form, quantity: e.target.value })} min="1" />
                      </div>
                    </div>
                    <div className="grid grid-cols-2 gap-4" dir="rtl">
                      <div>
                        <Label className="text-xs font-bold">الأولوية</Label>
                        <Select value={form.priority} onValueChange={v => setForm({ ...form, priority: v })}>
                          <SelectTrigger className="mt-1"><SelectValue /></SelectTrigger>
                          <SelectContent>{priorities.map(p => <SelectItem key={p} value={p}>{p}</SelectItem>)}</SelectContent>
                        </Select>
                      </div>
                      <div>
                        <Label className="text-xs font-bold">تاريخ التسليم المطلوب</Label>
                        <Input type="date" className="mt-1" value={form.delivery_date} onChange={e => setForm({ ...form, delivery_date: e.target.value })} />
                      </div>
                    </div>

                    <div className="form-section-header secondary">2. مقدم الطلب</div>
                    <div className="grid grid-cols-2 gap-4" dir="rtl">
                      <div>
                        <Label className="text-xs font-bold">اسم مقدم الطلب *</Label>
                        <Input className="mt-1" value={form.requester} onChange={e => setForm({ ...form, requester: e.target.value })} placeholder="اسم الموظف" />
                      </div>
                      <div>
                        <Label className="text-xs font-bold">القسم / الإدارة</Label>
                        <Select value={form.department} onValueChange={v => setForm({ ...form, department: v })}>
                          <SelectTrigger className="mt-1"><SelectValue placeholder="اختر القسم" /></SelectTrigger>
                          <SelectContent>{departments.map(d => <SelectItem key={d} value={d}>{d}</SelectItem>)}</SelectContent>
                        </Select>
                      </div>
                    </div>
                  </TabsContent>

                  <TabsContent value="details" className="mt-0 space-y-4">
                    <div className="form-section-header primary">1. المبررات والوصف</div>
                    <div dir="rtl">
                      <Label className="text-xs font-bold">وصف الطلب</Label>
                      <Textarea className="mt-1" rows={3} value={form.description} onChange={e => setForm({ ...form, description: e.target.value })} placeholder="وصف تفصيلي للأجهزة المطلوبة..." />
                    </div>
                    <div dir="rtl">
                      <Label className="text-xs font-bold">المبررات</Label>
                      <Textarea className="mt-1" rows={3} value={form.justification} onChange={e => setForm({ ...form, justification: e.target.value })} placeholder="سبب الحاجة لهذه الأجهزة..." />
                    </div>

                    <div className="form-section-header secondary">2. التكلفة والمورد</div>
                    <div className="grid grid-cols-2 gap-4" dir="rtl">
                      <div>
                        <Label className="text-xs font-bold">التكلفة التقديرية (ر.س)</Label>
                        <Input type="number" className="mt-1" dir="ltr" value={form.estimated_cost} onChange={e => setForm({ ...form, estimated_cost: e.target.value })} placeholder="0.00" />
                      </div>
                      <div>
                        <Label className="text-xs font-bold">المورد المقترح</Label>
                        <Input className="mt-1" value={form.vendor} onChange={e => setForm({ ...form, vendor: e.target.value })} placeholder="اسم المورد" />
                      </div>
                    </div>
                    <div dir="rtl">
                      <Label className="text-xs font-bold">ملاحظات</Label>
                      <Textarea className="mt-1" rows={2} value={form.notes} onChange={e => setForm({ ...form, notes: e.target.value })} placeholder="ملاحظات إضافية..." />
                    </div>
                  </TabsContent>

                  <TabsContent value="attachments" className="mt-0 space-y-4">
                    <div className="form-section-header primary">المرفقات</div>
                    <div dir="rtl">
                      <label className="flex flex-col items-center justify-center gap-3 p-8 border-2 border-dashed border-border/60 rounded-xl cursor-pointer hover:border-primary/40 hover:bg-primary/5 transition-all">
                        <Upload className="h-8 w-8 text-muted-foreground/50" />
                        <div className="text-center">
                          <p className="text-sm font-bold text-foreground">اسحب الملفات هنا أو انقر للاختيار</p>
                          <p className="text-xs text-muted-foreground mt-1">PDF, صور, مستندات (حد أقصى 10 ميجابايت)</p>
                        </div>
                        <input type="file" className="hidden" multiple accept=".pdf,.doc,.docx,.xls,.xlsx,.jpg,.jpeg,.png,.gif,.webp"
                          onChange={e => {
                            if (e.target.files) {
                              const newFiles = Array.from(e.target.files).filter(f => f.size <= 10 * 1024 * 1024).map(f => ({ file: f, label: "أخرى" }))
                              setFormAttachments(prev => [...prev, ...newFiles])
                            }
                          }}
                        />
                      </label>
                    </div>
                    {formAttachments.length > 0 && (
                      <div className="space-y-2" dir="rtl">
                        {formAttachments.map((att, i) => {
                          const isImage = att.file.type.startsWith("image/")
                          return (
                            <div key={i} className="grid grid-cols-[auto_1fr_auto] items-center gap-3 p-3 border border-border/50 rounded-lg bg-muted/20">
                              <div className="h-10 w-10 rounded-lg bg-muted/50 flex items-center justify-center shrink-0">
                                {isImage ? <Upload className="h-5 w-5 text-info" /> : <File className="h-5 w-5 text-muted-foreground" />}
                              </div>
                              <div className="min-w-0">
                                <p className="text-sm font-medium truncate">{att.file.name}</p>
                                <p className="text-[10px] text-muted-foreground">{(att.file.size / 1024).toFixed(1)} KB</p>
                              </div>
                              <Button type="button" variant="ghost" size="icon" className="h-7 w-7 text-destructive hover:text-destructive shrink-0"
                                onClick={() => setFormAttachments(prev => prev.filter((_, idx) => idx !== i))}>
                                <X className="h-4 w-4" />
                              </Button>
                            </div>
                          )
                        })}
                      </div>
                    )}
                  </TabsContent>
                </div>
              </div>
            </Tabs>

            <DialogFooter className="p-4 border-t bg-muted/20 flex items-center justify-between shrink-0">
              <div className="flex gap-2">
                <Button variant="outline" onClick={() => setShowForm(false)}>إلغاء</Button>
                <Button variant="outline" onClick={() => { setForm(emptyForm); setFormTab("basic"); setFormAttachments([]) }} className="gap-1 text-xs">
                  <RefreshCw className="h-3.5 w-3.5" /> مسح
                </Button>
              </div>
              <Button onClick={handleSave} disabled={createMutation.isPending || updateMutation.isPending} className="gap-2">
                {(createMutation.isPending || updateMutation.isPending) && <Loader2 className="h-4 w-4 animate-spin" />}
                {editItem ? "حفظ التعديلات" : "إنشاء الطلب"}
              </Button>
            </DialogFooter>
          </DialogContent>
        </Dialog>

        {/* Detail Sheet */}
        <Sheet open={!!detailItem} onOpenChange={() => setDetailItem(null)}>
          <SheetContent side="left" className="w-full sm:max-w-xl p-0 flex flex-col" dir="rtl">
            {detailItem && (
              <>
                <SheetHeader className="p-5 pb-3 bg-gradient-to-l from-warning/10 via-primary/5 to-transparent border-b shrink-0">
                  <SheetTitle className="text-lg font-bold flex items-center gap-2">
                    <ClipboardList className="h-5 w-5 text-warning" />
                    {detailItem.title}
                  </SheetTitle>
                  <div className="flex items-center gap-2 mt-1 flex-wrap">
                    <Badge variant="outline" className="text-[10px] font-mono">{detailItem.requestNumber}</Badge>
                    <Badge className={cn("text-[10px]", statusColors[detailItem.status])}>{detailItem.status}</Badge>
                    <Badge className={cn("text-[10px]", priorityColors[detailItem.priority])}>{detailItem.priority}</Badge>
                  </div>
                </SheetHeader>

                <div className="flex-1 min-h-0 overflow-y-auto p-5 space-y-5" dir="rtl">
                  {/* Info */}
                  <div>
                    <h3 className="text-sm font-bold mb-3 flex items-center gap-2"><FileText className="h-4 w-4 text-info" /> بيانات الطلب</h3>
                    <div className="grid grid-cols-2 gap-3">
                      <InfoCell label="النوع" value={detailItem.category} />
                      <InfoCell label="الكمية" value={String(detailItem.quantity)} />
                      <InfoCell label="مقدم الطلب" value={detailItem.requester} />
                      <InfoCell label="القسم" value={detailItem.department} />
                      <InfoCell label="تاريخ الطلب" value={new Date(detailItem.createdAt).toLocaleDateString("ar-SA")} />
                      <InfoCell label="تاريخ التسليم" value={detailItem.deliveryDate} />
                    </div>
                  </div>

                  {detailItem.description && (
                    <div>
                      <h3 className="text-sm font-bold mb-2">الوصف</h3>
                      <div className="bg-muted/30 rounded-lg p-3 text-sm">{detailItem.description}</div>
                    </div>
                  )}

                  {detailItem.justification && (
                    <div>
                      <h3 className="text-sm font-bold mb-2">المبررات</h3>
                      <div className="bg-muted/30 rounded-lg p-3 text-sm">{detailItem.justification}</div>
                    </div>
                  )}

                  {/* Financial */}
                  <div>
                    <h3 className="text-sm font-bold mb-3 flex items-center gap-2"><DollarSign className="h-4 w-4 text-warning" /> المعلومات المالية</h3>
                    <div className="grid grid-cols-2 gap-3">
                      <InfoCell label="التكلفة التقديرية" value={detailItem.estimatedCost ? `${detailItem.estimatedCost.toLocaleString()} ر.س` : null} />
                      <InfoCell label="التكلفة المعتمدة" value={detailItem.approvedCost ? `${detailItem.approvedCost.toLocaleString()} ر.س` : null} />
                      <InfoCell label="المورد" value={detailItem.vendor} />
                      <InfoCell label="معتمد بواسطة" value={detailItem.approvedBy} />
                    </div>
                  </div>

                  {/* Technical Review */}
                  {detailItem.technicalReview && (
                    <div>
                      <h3 className="text-sm font-bold mb-3 flex items-center gap-2"><SearchCheck className="h-4 w-4 text-info" /> المرئيات الفنية</h3>
                      <div className="bg-info/5 border border-info/20 rounded-lg p-3 space-y-2">
                        <div className="text-sm">{detailItem.technicalReview}</div>
                        <div className="flex items-center gap-3 text-[10px] text-muted-foreground">
                          <span>الفني: {detailItem.technicalReviewer}</span>
                          {detailItem.technicalReviewDate && <span>التاريخ: {new Date(detailItem.technicalReviewDate).toLocaleDateString("ar-SA")}</span>}
                        </div>
                      </div>
                    </div>
                  )}

                  {/* Approval */}
                  {detailItem.approvedAt && (
                    <div>
                      <h3 className="text-sm font-bold mb-3 flex items-center gap-2"><ShieldCheck className="h-4 w-4 text-success" /> بيانات الاعتماد</h3>
                      <div className="grid grid-cols-2 gap-3">
                        <InfoCell label="القرار" value={detailItem.status === "مرفوض" ? "مرفوض" : "معتمد"} />
                        <InfoCell label="تاريخ الاعتماد" value={new Date(detailItem.approvedAt).toLocaleDateString("ar-SA")} />
                        <InfoCell label="معتمد بواسطة" value={detailItem.approvedBy} />
                        <InfoCell label="طريقة التأمين" value={detailItem.provisionMethod} />
                      </div>
                      {detailItem.rejectionReason && (
                        <div className="mt-2 bg-destructive/5 border border-destructive/20 rounded-lg p-3 text-sm">
                          <span className="text-[10px] text-destructive font-bold">سبب الرفض: </span>{detailItem.rejectionReason}
                        </div>
                      )}
                      {detailItem.approvalNotes && (
                        <div className="mt-2 bg-muted/30 rounded-lg p-3 text-sm">
                          <span className="text-[10px] text-muted-foreground font-bold">ملاحظات الاعتماد: </span>{detailItem.approvalNotes}
                        </div>
                      )}
                    </div>
                  )}

                  {/* Linked Purchase Requisition */}
                  {detailItem.linkedPrId && (
                    <div>
                      <h3 className="text-sm font-bold mb-3 flex items-center gap-2"><ShoppingCart className="h-4 w-4 text-primary" /> طلب الشراء المرتبط</h3>
                      <div className="bg-primary/5 border border-primary/20 rounded-lg p-4 space-y-3">
                        <div className="flex items-center justify-between">
                          <div className="flex items-center gap-2">
                            <div className="w-8 h-8 rounded-lg bg-primary/10 flex items-center justify-center">
                              <FileText className="h-4 w-4 text-primary" />
                            </div>
                            <div>
                              <p className="text-xs font-bold text-primary">تم إنشاء طلب احتياج تلقائياً</p>
                              <p className="text-[10px] text-muted-foreground">
                                محوّل لإدارة المشتريات/المالية لتأمين المطلوب
                              </p>
                            </div>
                          </div>
                          <Button size="sm" variant="outline" className="gap-1 text-xs" onClick={() => window.open("/procurement/requisitions", "_blank")}>
                            <ArrowRightLeft className="h-3 w-3" /> عرض في المشتريات
                          </Button>
                        </div>
                        <div className="bg-background/60 rounded-md p-2 text-[10px] text-muted-foreground space-y-1">
                          <p>• بعد الشراء يتم استلام الأجهزة وإضافتها (أمر إضافة) في سجل الأجهزة</p>
                          <p>• ثم يتم صرفها للمستفيد عبر مسار تسليم العهدة</p>
                          <p>• يمكن متابعة حالة طلب الشراء من إدارة المشتريات والتوريد</p>
                        </div>
                      </div>
                    </div>
                  )}

                  {detailItem.notes && (
                    <div>
                      <h3 className="text-sm font-bold mb-2">ملاحظات</h3>
                      <div className="bg-muted/30 rounded-lg p-3 text-sm">{detailItem.notes}</div>
                    </div>
                  )}

                  {/* Status Actions */}
                  <div className="space-y-2 pt-2">
                    {/* Revert Button — shown for all statuses except جديد */}
                    {detailItem.status !== "جديد" && detailItem.status !== "ملغي" && (
                      <Button
                        size="sm"
                        variant="outline"
                        className="gap-2 w-full border-warning/40 text-warning hover:bg-warning/10"
                        onClick={() => handleRevertStatus(detailItem)}
                        disabled={updateMutation.isPending}
                      >
                        {updateMutation.isPending ? <Loader2 className="h-4 w-4 animate-spin" /> : <Undo2 className="h-4 w-4" />}
                        تراجع إلى المرحلة السابقة
                        <span className="text-[10px] mr-1 opacity-70">
                          ({detailItem.status === "قيد المراجعة" ? "تقديم الطلب" :
                            detailItem.status === "معتمد" || detailItem.status === "مرفوض" ? "المراجعة الفنية" :
                            detailItem.status === "قيد التنفيذ" ? "الاعتماد" :
                            detailItem.status === "مكتمل" ? "التنفيذ" : ""})
                        </span>
                      </Button>
                    )}

                    {detailItem.status === "جديد" && (
                      <div className="grid grid-cols-2 gap-2">
                        <Button size="sm" className="gap-2 bg-info hover:bg-info/90" onClick={() => openTechnicalReview(detailItem)}>
                          <SearchCheck className="h-4 w-4" /> مراجعة فنية
                        </Button>
                        <Button size="sm" className="gap-2 bg-warning hover:bg-warning/90 text-warning-foreground" onClick={() => openApprovalDialog(detailItem)}>
                          <Stamp className="h-4 w-4" /> اعتماد / رفض
                        </Button>
                      </div>
                    )}
                    {detailItem.status === "قيد المراجعة" && (
                      <Button size="sm" className="gap-2 w-full bg-warning hover:bg-warning/90 text-warning-foreground" onClick={() => openApprovalDialog(detailItem)}>
                        <Stamp className="h-4 w-4" /> تحويل للاعتماد
                      </Button>
                    )}
                    {detailItem.status === "معتمد" && detailItem.linkedPrId && (
                      <Button size="sm" className="gap-2 w-full bg-success hover:bg-success/90" onClick={() => handleConfirmReceipt(detailItem)}>
                        <PackageCheck className="h-4 w-4" /> تأكيد الاستلام من المشتريات
                      </Button>
                    )}
                    {detailItem.status === "معتمد" && !detailItem.linkedPrId && (
                      <Button size="sm" className="gap-2 w-full" onClick={() => handleCustodyClick(detailItem)}>
                        <Play className="h-4 w-4" /> صرف الجهاز وتسليم العهدة
                      </Button>
                    )}
                    {detailItem.status === "قيد التنفيذ" && detailItem.linkedPrId && (
                      <Button size="sm" className="gap-2 w-full" onClick={() => handleCustodyClick(detailItem)}>
                        <Play className="h-4 w-4" /> صرف الجهاز وتسليم العهدة
                      </Button>
                    )}
                    {detailItem.status === "قيد التنفيذ" && !detailItem.linkedPrId && (
                      <Button size="sm" className="gap-2 w-full bg-success hover:bg-success/90" onClick={() => { handleStatusChange(detailItem, "مكتمل"); setDetailItem(null) }}>
                        <ShieldCheck className="h-4 w-4" /> إكمال الطلب
                      </Button>
                    )}

                    <div className="grid grid-cols-2 gap-2">
                      <Button variant="outline" size="sm" className="gap-2" onClick={() => { openEditForm(detailItem); setDetailItem(null) }}>
                        <Pencil className="h-4 w-4" /> تعديل
                      </Button>
                      <Button variant="outline" size="sm" className="gap-2 text-destructive hover:text-destructive" onClick={() => { setDeleteId(detailItem.id); setDetailItem(null) }}>
                        <Trash2 className="h-4 w-4" /> حذف
                      </Button>
                    </div>
                  </div>
                </div>
              </>
            )}
          </SheetContent>
        </Sheet>

        {/* Approval Dialog */}
        <Dialog open={!!approvalItem} onOpenChange={open => !open && setApprovalItem(null)}>
          <DialogContent className="w-[calc(100vw-2rem)] max-w-lg max-h-[85vh] p-0 gap-0 flex flex-col overflow-hidden" dir="rtl">
            <DialogHeader className="p-5 pb-3 bg-gradient-to-l from-warning/10 via-primary/5 to-transparent border-b shrink-0">
              <DialogTitle className="text-lg font-bold flex items-center gap-2">
                <Stamp className="h-5 w-5 text-warning" />
                مسار الاعتماد
              </DialogTitle>
              <p className="text-xs text-muted-foreground mt-1">
                طلب: {approvalItem?.requestNumber} — {approvalItem?.title}
              </p>
            </DialogHeader>

            <div className="flex-1 min-h-0 overflow-y-auto px-5 py-4 space-y-5">
              {/* Decision */}
              <div>
                <div className="form-section-header primary">1. قرار الاعتماد</div>
                <div className="grid grid-cols-2 gap-3 mt-3">
                  <button
                    type="button"
                    onClick={() => setApprovalDecision("approve")}
                    className={cn(
                      "flex items-center gap-3 p-4 rounded-xl border-2 transition-all text-right",
                      approvalDecision === "approve"
                        ? "border-success bg-success/5 shadow-sm"
                        : "border-border hover:border-success/50"
                    )}
                  >
                    <div className={cn("w-10 h-10 rounded-full flex items-center justify-center shrink-0", approvalDecision === "approve" ? "bg-success text-white" : "bg-muted")}>
                      <CheckCircle2 className="h-5 w-5" />
                    </div>
                    <div>
                      <p className="text-sm font-bold">يُعتمد</p>
                      <p className="text-[10px] text-muted-foreground">الموافقة على الطلب</p>
                    </div>
                  </button>
                  <button
                    type="button"
                    onClick={() => setApprovalDecision("reject")}
                    className={cn(
                      "flex items-center gap-3 p-4 rounded-xl border-2 transition-all text-right",
                      approvalDecision === "reject"
                        ? "border-destructive bg-destructive/5 shadow-sm"
                        : "border-border hover:border-destructive/50"
                    )}
                  >
                    <div className={cn("w-10 h-10 rounded-full flex items-center justify-center shrink-0", approvalDecision === "reject" ? "bg-destructive text-white" : "bg-muted")}>
                      <X className="h-5 w-5" />
                    </div>
                    <div>
                      <p className="text-sm font-bold">لا يُعتمد</p>
                      <p className="text-[10px] text-muted-foreground">رفض الطلب مع ذكر السبب</p>
                    </div>
                  </button>
                </div>
              </div>

              {/* Provision Method - shown only on approve */}
              {approvalDecision === "approve" && (
                <div>
                  <div className="form-section-header secondary">2. طريقة تأمين الجهاز</div>
                  <div className="space-y-2 mt-3">
                    {[
                      { value: "يصرف من المتوفر", label: "يُصرف من المتوفر", desc: "الصرف من المخزون المتاح مباشرة — لا يتطلب طلب شراء", icon: PackageCheck },
                      { value: "تحويل للمالية (المشتريات)", label: "الشراء — تحويل للمالية (المشتريات)", desc: "سيتم تحويل الطلب لإدارة المشتريات/المالية لتأمين المطلوب — يتم إنشاء طلب احتياج تلقائياً", icon: ShoppingCart },
                    ].map(opt => (
                      <button
                        key={opt.value}
                        type="button"
                        onClick={() => setApprovalProvisionMethod(opt.value)}
                        className={cn(
                          "flex items-center gap-3 p-3 rounded-lg border transition-all w-full text-right",
                          approvalProvisionMethod === opt.value
                            ? "border-primary bg-primary/5 shadow-sm"
                            : "border-border hover:border-primary/40"
                        )}
                      >
                        <div className={cn("w-8 h-8 rounded-lg flex items-center justify-center shrink-0", approvalProvisionMethod === opt.value ? "bg-primary text-primary-foreground" : "bg-muted")}>
                          <opt.icon className="h-4 w-4" />
                        </div>
                        <div className="min-w-0">
                          <p className="text-xs font-bold">{opt.label}</p>
                          <p className="text-[10px] text-muted-foreground">{opt.desc}</p>
                        </div>
                        <div className={cn("w-4 h-4 rounded-full border-2 shrink-0 mr-auto", approvalProvisionMethod === opt.value ? "border-primary bg-primary" : "border-muted-foreground/30")} />
                      </button>
                    ))}
                  </div>
                </div>
              )}

              {/* Rejection Reason - shown only on reject */}
              {approvalDecision === "reject" && (
                <div>
                  <div className="form-section-header secondary">2. سبب الرفض</div>
                  <Textarea
                    className="mt-3"
                    rows={3}
                    value={approvalRejectionReason}
                    onChange={e => setApprovalRejectionReason(e.target.value)}
                    placeholder="يرجى ذكر سبب رفض الطلب بالتفصيل..."
                  />
                </div>
              )}

              {/* Approver & Notes */}
              <div>
                <div className="form-section-header secondary">{approvalDecision === "approve" ? "3" : "3"}. بيانات المعتمد</div>
                <div className="grid grid-cols-1 gap-3 mt-3">
                  <div>
                    <Label className="text-xs font-bold">اسم المعتمد / المسؤول *</Label>
                    <Input className="mt-1" value={approvalApprover} onChange={e => setApprovalApprover(e.target.value)} placeholder="اسم المعتمد" />
                  </div>
                  <div>
                    <Label className="text-xs font-bold">ملاحظات إضافية</Label>
                    <Textarea className="mt-1" rows={2} value={approvalNotes} onChange={e => setApprovalNotes(e.target.value)} placeholder="ملاحظات على القرار..." />
                  </div>
                </div>
              </div>
            </div>

            <DialogFooter className="p-4 border-t bg-muted/20 flex items-center justify-between shrink-0">
              <Button variant="outline" onClick={() => setApprovalItem(null)}>إلغاء</Button>
              <Button
                onClick={handleApprovalSubmit}
                disabled={updateMutation.isPending}
                className={cn("gap-2", approvalDecision === "reject" ? "bg-destructive hover:bg-destructive/90" : "bg-success hover:bg-success/90")}
              >
                {updateMutation.isPending && <Loader2 className="h-4 w-4 animate-spin" />}
                {approvalDecision === "approve" ? "اعتماد الطلب" : "رفض الطلب"}
              </Button>
            </DialogFooter>
          </DialogContent>
        </Dialog>

        {/* Technical Review Dialog */}
        <Dialog open={!!reviewItem} onOpenChange={open => !open && setReviewItem(null)}>
          <DialogContent className="w-[calc(100vw-2rem)] max-w-lg max-h-[85vh] p-0 gap-0 flex flex-col overflow-hidden" dir="rtl">
            <DialogHeader className="p-5 pb-3 bg-gradient-to-l from-info/10 via-primary/5 to-transparent border-b shrink-0">
              <DialogTitle className="text-lg font-bold flex items-center gap-2">
                <SearchCheck className="h-5 w-5 text-info" />
                المراجعة الفنية
              </DialogTitle>
              <p className="text-xs text-muted-foreground mt-1">
                طلب: {reviewItem?.requestNumber} — {reviewItem?.title}
              </p>
            </DialogHeader>

            <div className="flex-1 min-h-0 overflow-y-auto px-5 py-4 space-y-4">
              <div className="form-section-header primary">المرئيات الفنية</div>
              <div>
                <Label className="text-xs font-bold">اسم الفني المراجع *</Label>
                <Input className="mt-1" value={reviewerName} onChange={e => setReviewerName(e.target.value)} placeholder="اسم الفني" />
              </div>
              <div>
                <Label className="text-xs font-bold">المرئيات والتوصيات الفنية *</Label>
                <Textarea
                  className="mt-1"
                  rows={5}
                  value={reviewText}
                  onChange={e => setReviewText(e.target.value)}
                  placeholder="أدخل المرئيات الفنية حول الطلب: المواصفات المطلوبة، البدائل المقترحة، التوافقية، الملاحظات..."
                />
              </div>
            </div>

            <DialogFooter className="p-4 border-t bg-muted/20 flex items-center justify-between shrink-0">
              <Button variant="outline" onClick={() => setReviewItem(null)}>إلغاء</Button>
              <Button onClick={handleTechnicalReviewSubmit} disabled={updateMutation.isPending} className="gap-2 bg-info hover:bg-info/90">
                {updateMutation.isPending && <Loader2 className="h-4 w-4 animate-spin" />}
                حفظ المراجعة
              </Button>
            </DialogFooter>
          </DialogContent>
        </Dialog>

        <ConfirmDialog
          open={!!deleteId}
          onOpenChange={open => !open && setDeleteId(null)}
          title="حذف الطلب"
          description="هل أنت متأكد من حذف هذا الطلب؟ لا يمكن التراجع عن هذا الإجراء."
          confirmText="حذف"
          variant="danger"
          onConfirm={() => deleteId && handleDelete(deleteId)}
        />

        {/* AI Result Sheet */}
        <AIResultSheet
          open={showAiSheet}
          onOpenChange={setShowAiSheet}
          title="تحليل طلبات التجهيز"
          result={aiResult}
          loading={aiLoading}
        />

        {/* Custody Handover Dialog */}
        <CustodyHandoverDialog
          open={!!custodyItem}
          onOpenChange={open => !open && setCustodyItem(null)}
          requestNumber={custodyItem?.requestNumber}
          requestTitle={custodyItem?.title}
          category={custodyItem?.category}
          requester={custodyItem?.requester || undefined}
          department={custodyItem?.department || undefined}
          isPending={updateMutation.isPending}
          onSubmit={async (data) => {
            if (!custodyItem) return
            await updateMutation.mutateAsync({
              id: custodyItem.id,
              status: "قيد التنفيذ",
              assigned_to: data.recipientName,
              specs: {
                ...(custodyItem.specs || {}),
                custody: {
                  custodyType: data.custodyType,
                  deviceType: data.deviceType,
                  serialNumber: data.serialNumber,
                  deviceName: data.deviceName,
                  brand: data.brand,
                  model: data.model,
                  accessories: data.accessories,
                  specs: data.specs,
                  condition: data.condition,
                  value: data.value,
                  recipientName: data.recipientName,
                  recipientId: data.recipientId,
                  recipientTitle: data.recipientTitle,
                  recipientDepartment: data.recipientDepartment,
                  recipientSection: data.recipientSection,
                  recipientLocation: data.recipientLocation,
                  receiveDate: data.receiveDate,
                  notes: data.notes,
                }
              },
              updated_at: new Date().toISOString(),
            })
            setCustodyItem(null)
            setDetailItem(null)
            toast.success("تم تسليم العهدة وبدء التنفيذ")
          }}
        />
      </div>
      <WorkflowMapButton title="خريطة تدفق العمل — دورة حياة طلب التجهيز" stages={equipmentWorkflowStages} />
    </Layout>
  )
}

function InfoCell({ label, value }: { label: string; value: string | null | undefined }) {
  return (
    <div className="bg-muted/30 rounded-lg p-2.5">
      <p className="text-[10px] text-muted-foreground">{label}</p>
      <p className="text-sm font-medium">{value || "-"}</p>
    </div>
  )
}
