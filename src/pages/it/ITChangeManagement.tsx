import { useState, useMemo, useCallback } from "react"
import { Layout } from "@/components/Layout"
import { Card, CardContent } from "@/components/ui/card"
import { Button } from "@/components/ui/button"
import { Input } from "@/components/ui/input"
import { Label } from "@/components/ui/label"
import { Textarea } from "@/components/ui/textarea"
import { Badge } from "@/components/ui/badge"
import { Table, TableBody, TableCell, TableHead, TableHeader, TableRow } from "@/components/ui/table"
import { Dialog, DialogContent, DialogHeader, DialogTitle } from "@/components/ui/dialog"
import { Sheet, SheetContent, SheetHeader, SheetTitle } from "@/components/ui/sheet"
import { Select, SelectContent, SelectItem, SelectTrigger, SelectValue } from "@/components/ui/select"
import { ScrollArea } from "@/components/ui/scroll-area"
import { StatCard } from "@/components/StatCard"
import { ConfirmDialog } from "@/components/ConfirmDialog"
import { RowActionsMenu } from "@/components/RowActionsMenu"
import { AIResultSheet } from "@/components/events/AIResultSheet"
import { WorkflowMapButton, type WorkflowStage } from "@/components/WorkflowMapButton"
import { cn } from "@/lib/utils"
import { motion, AnimatePresence } from "framer-motion"
import {
  GitBranch, Plus, Search, Eye, Trash2, Edit, Download, CheckCircle,
  Clock, AlertTriangle, Shield, FileText, ClipboardList, Play, XCircle,
  Filter, Brain, Loader2, Sparkles, Printer, Tag, Paperclip
} from "lucide-react"
import { FormTabs, type FormTabItem } from "@/components/ui/form-tabs"
import { useITChangeRequests, useCreateITChangeRequest, useUpdateITChangeRequest, useDeleteITChangeRequest, type ITChangeRequest } from "@/hooks/useITChangeRequests"
import { useITProjectsAI } from "@/hooks/useITProjectsData"
import { toast } from "@/components/ui/sonner"

const changeTypes = ["عادي", "طارئ", "قياسي"]
const categoriesList = ["بنية تحتية", "شبكات", "أنظمة", "برمجيات", "أمن معلومات", "أخرى"]
const priorities = ["حرجة", "عالية", "متوسطة", "منخفضة"]
const riskLevels = ["مرتفع", "متوسط", "منخفض"]
const statusFlow = ["مسودة", "قيد المراجعة", "معتمد", "قيد التنفيذ", "مكتمل", "مرفوض", "ملغي"]

const statusConfig: Record<string, string> = {
  "مسودة": "bg-muted text-muted-foreground",
  "قيد المراجعة": "bg-info/15 text-info",
  "معتمد": "bg-success/15 text-success",
  "قيد التنفيذ": "bg-warning/15 text-warning",
  "مكتمل": "bg-success/15 text-success",
  "مرفوض": "bg-destructive/15 text-destructive",
  "ملغي": "bg-muted text-muted-foreground",
}

const riskConfig: Record<string, string> = {
  "مرتفع": "bg-destructive/15 text-destructive",
  "متوسط": "bg-warning/15 text-warning",
  "منخفض": "bg-success/15 text-success",
}

const priorityConfig: Record<string, string> = {
  "حرجة": "bg-destructive/15 text-destructive",
  "عالية": "bg-warning/15 text-warning",
  "متوسطة": "bg-info/15 text-info",
  "منخفضة": "bg-muted text-muted-foreground",
}

const workflowStages: WorkflowStage[] = [
  { key: "draft", label: "إعداد الطلب", responsible: "مقدم الطلب", icon: ClipboardList, desc: "تعبئة بيانات طلب التغيير وتحليل الأثر" },
  { key: "review", label: "المراجعة", responsible: "لجنة التغيير (CAB)", icon: FileText, desc: "مراجعة الطلب وتقييم المخاطر" },
  { key: "approve", label: "الاعتماد", responsible: "رئيس الوحدة", icon: Shield, desc: "اعتماد أو رفض طلب التغيير" },
  { key: "implement", label: "التنفيذ", responsible: "الفريق التقني", icon: Play, desc: "تنفيذ التغيير وفق خطة التنفيذ" },
  { key: "review-post", label: "المراجعة اللاحقة", responsible: "مدير التقنية", icon: CheckCircle, desc: "مراجعة نتائج التغيير وتأثيره" },
]

const formTabs = [
  { id: "basic", label: "البيانات الأساسية", icon: FileText },
  { id: "details", label: "تحليل الأثر والمخاطر", icon: Shield },
]

const emptyForm = {
  title: "", description: "", changeType: "عادي", category: "بنية تحتية",
  priority: "متوسطة", riskLevel: "منخفض", requester: "", department: "",
  assignedTo: "", impactAnalysis: "", rollbackPlan: "", affectedSystems: "",
  testingNotes: "", notes: "",
}

export default function ITChangeManagement() {
  const { data: changes = [], isLoading } = useITChangeRequests()
  const createChange = useCreateITChangeRequest()
  const updateChange = useUpdateITChangeRequest()
  const deleteChange = useDeleteITChangeRequest()
  const aiMut = useITProjectsAI()

  const [search, setSearch] = useState("")
  const [filterStatus, setFilterStatus] = useState("all")
  const [filterRisk, setFilterRisk] = useState("all")
  const [filterCategory, setFilterCategory] = useState("all")
  const [showForm, setShowForm] = useState(false)
  const [formTab, setFormTab] = useState("basic")
  const [editItem, setEditItem] = useState<ITChangeRequest | null>(null)
  const [detailItem, setDetailItem] = useState<ITChangeRequest | null>(null)
  const [deleteId, setDeleteId] = useState<string | null>(null)
  const [form, setForm] = useState(emptyForm)
  const [showAiSheet, setShowAiSheet] = useState(false)
  const [aiResult, setAiResult] = useState("")
  const [aiLoading, setAiLoading] = useState(false)
  const [aiTitle, setAiTitle] = useState("")

  const filtered = useMemo(() => {
    return changes.filter(c => {
      if (search && !c.title.includes(search) && !c.changeNumber.includes(search) && !(c.requester || "").includes(search) && !(c.description || "").includes(search)) return false
      if (filterStatus !== "all" && c.status !== filterStatus) return false
      if (filterRisk !== "all" && c.riskLevel !== filterRisk) return false
      if (filterCategory !== "all" && c.category !== filterCategory) return false
      return true
    })
  }, [changes, search, filterStatus, filterRisk, filterCategory])

  const stats = useMemo(() => ({
    total: changes.length,
    pending: changes.filter(c => ["مسودة", "قيد المراجعة"].includes(c.status)).length,
    approved: changes.filter(c => c.status === "معتمد").length,
    inProgress: changes.filter(c => c.status === "قيد التنفيذ").length,
    completed: changes.filter(c => c.status === "مكتمل").length,
    highRisk: changes.filter(c => c.riskLevel === "مرتفع" && !["مكتمل", "مرفوض", "ملغي"].includes(c.status)).length,
  }), [changes])

  const hasFilters = search || filterStatus !== "all" || filterRisk !== "all" || filterCategory !== "all"
  const clearFilters = () => { setSearch(""); setFilterStatus("all"); setFilterRisk("all"); setFilterCategory("all") }

  const openNew = () => { setEditItem(null); setForm(emptyForm); setFormTab("basic"); setShowForm(true) }
  const openEdit = (c: ITChangeRequest) => {
    setEditItem(c)
    setForm({
      title: c.title, description: c.description || "", changeType: c.changeType,
      category: c.category, priority: c.priority, riskLevel: c.riskLevel,
      requester: c.requester || "", department: c.department || "",
      assignedTo: c.assignedTo || "", impactAnalysis: c.impactAnalysis || "",
      rollbackPlan: c.rollbackPlan || "", affectedSystems: (c.affectedSystems || []).join("، "),
      testingNotes: c.testingNotes || "", notes: c.notes || "",
    })
    setFormTab("basic")
    setShowForm(true)
  }

  const handleSave = () => {
    if (!form.title.trim()) { toast.error("يرجى إدخال عنوان التغيير"); return }
    const payload: Record<string, unknown> = {
      title: form.title, description: form.description || null, change_type: form.changeType,
      category: form.category, priority: form.priority, risk_level: form.riskLevel,
      requester: form.requester || null, department: form.department || null,
      assigned_to: form.assignedTo || null, impact_analysis: form.impactAnalysis || null,
      rollback_plan: form.rollbackPlan || null,
      affected_systems: form.affectedSystems.split("،").map(s => s.trim()).filter(Boolean),
      testing_notes: form.testingNotes || null, notes: form.notes || null,
    }
    if (editItem) updateChange.mutate({ id: editItem.id, ...payload })
    else createChange.mutate(payload)
    setShowForm(false)
  }

  const handleStatusChange = (c: ITChangeRequest, newStatus: string) => {
    const updates: Record<string, unknown> = { status: newStatus }
    if (newStatus === "معتمد") updates.approval_date = new Date().toISOString()
    if (newStatus === "قيد التنفيذ") updates.actual_start = new Date().toISOString()
    if (newStatus === "مكتمل") updates.actual_end = new Date().toISOString()
    updateChange.mutate({ id: c.id, ...updates })
    setDetailItem(null)
  }

  const exportCSV = () => {
    const headers = ["الرقم", "العنوان", "النوع", "التصنيف", "الأولوية", "المخاطر", "الحالة", "مقدم الطلب", "المسؤول", "التاريخ"]
    const rows = filtered.map(c => [c.changeNumber, c.title, c.changeType, c.category, c.priority, c.riskLevel, c.status, c.requester || "-", c.assignedTo || "-", c.createdAt?.slice(0, 10)])
    const csv = "\uFEFF" + [headers.join(","), ...rows.map(r => r.map(c => `"${c}"`).join(","))].join("\n")
    const blob = new Blob([csv], { type: "text/csv;charset=utf-8;" })
    const url = URL.createObjectURL(blob)
    const a = document.createElement("a")
    a.href = url; a.download = `إدارة_التغيير_${new Date().toISOString().slice(0, 10)}.csv`
    a.click(); URL.revokeObjectURL(url)
    toast.success("تم تصدير البيانات")
  }

  const handlePrint = () => {
    const w = window.open("", "_blank")
    if (!w) { toast.error("يرجى السماح بالنوافذ المنبثقة"); return }
    w.document.write(`<!DOCTYPE html><html dir="rtl"><head><meta charset="utf-8"><title>إدارة التغيير التقنية</title>
    <style>body{font-family:'Segoe UI',Arial,sans-serif;padding:30px;font-size:12px;color:#1a1a1a}
    h1{font-size:20px;color:#1a5c2e;border-bottom:3px solid #1a5c2e;padding-bottom:8px}
    .summary{display:flex;gap:20px;margin:15px 0;flex-wrap:wrap}
    .summary-item{background:#f0f9f0;border:1px solid #d4edda;border-radius:8px;padding:10px 16px;min-width:100px;text-align:center}
    .summary-item .label{font-size:11px;color:#666;margin-bottom:4px}.summary-item .val{font-size:18px;font-weight:bold;color:#1a5c2e}
    table{width:100%;border-collapse:collapse;margin-top:15px}th,td{border:1px solid #ddd;padding:8px 10px;text-align:right}
    th{background:#f0f9f0;font-weight:bold;font-size:11px;color:#1a5c2e}td{font-size:11px}tr:nth-child(even){background:#fafafa}
    .footer{margin-top:20px;color:#94a3b8;font-size:10px;border-top:1px solid #e2e8f0;padding-top:8px}
    @media print{body{padding:15px}}</style></head><body>
    <h1>🔄 إدارة التغيير التقنية</h1>
    <div class="summary">
      <div class="summary-item"><div class="label">إجمالي الطلبات</div><div class="val">${stats.total}</div></div>
      <div class="summary-item"><div class="label">قيد المراجعة</div><div class="val">${stats.pending}</div></div>
      <div class="summary-item"><div class="label">معتمد</div><div class="val">${stats.approved}</div></div>
      <div class="summary-item"><div class="label">قيد التنفيذ</div><div class="val">${stats.inProgress}</div></div>
      <div class="summary-item"><div class="label">مكتمل</div><div class="val">${stats.completed}</div></div>
    </div>
    <table><thead><tr><th>الرقم</th><th>العنوان</th><th>النوع</th><th>التصنيف</th><th>الأولوية</th><th>المخاطر</th><th>الحالة</th><th>مقدم الطلب</th><th>المسؤول</th></tr></thead>
    <tbody>${filtered.map(c => `<tr><td>${c.changeNumber}</td><td>${c.title}</td><td>${c.changeType}</td><td>${c.category}</td><td>${c.priority}</td><td>${c.riskLevel}</td><td>${c.status}</td><td>${c.requester || "-"}</td><td>${c.assignedTo || "-"}</td></tr>`).join("")}</tbody></table>
    <div class="footer">تاريخ الطباعة: ${new Date().toLocaleDateString("ar-SA")} | إدارة نظم المعلومات — جمعية أبناء</div>
    </body></html>`)
    w.document.close(); w.print()
  }

  // AI Functions
  const runAI = async (title: string, prompt: string) => {
    setShowAiSheet(true); setAiLoading(true); setAiResult(""); setAiTitle(title)
    try {
      const ctx = filtered.map(c => ({ title: c.title, changeType: c.changeType, category: c.category, priority: c.priority, riskLevel: c.riskLevel, status: c.status, impactAnalysis: c.impactAnalysis, affectedSystems: c.affectedSystems }))
      const data = await aiMut.mutateAsync({ type: "analyze", prompt, context: { changes: ctx, stats } })
      setAiResult(data?.result || "لم يتم الحصول على نتائج")
    } catch { setAiResult("حدث خطأ أثناء التحليل") }
    setAiLoading(false)
  }

  const handleAnalyze = () => runAI("تحليل طلبات التغيير", "حلل طلبات التغيير التقنية وقدم: 1) ملخص تنفيذي 2) توزيع المخاطر والأولويات 3) كفاءة التنفيذ (نسبة المكتمل للمعتمد) 4) أبرز الأنظمة المتأثرة 5) توصيات لتحسين عملية إدارة التغيير وفق ITIL")
  const handleAISuggest = () => runAI("تقييم المخاطر الذكي", "بناءً على طلبات التغيير الحالية، قيّم: 1) التغييرات عالية المخاطر وأثرها 2) مدى جاهزية خطط التراجع 3) التكرار في الأنظمة المتأثرة 4) اقتراحات لتقليل المخاطر التشغيلية 5) أفضل الممارسات المفقودة")

  const handleAIFillForm = async () => {
    if (!form.title.trim()) { toast.error("أدخل العنوان أولاً"); return }
    setAiLoading(true)
    try {
      const data = await aiMut.mutateAsync({
        type: "analyze",
        prompt: `أنت خبير ITIL في إدارة التغيير. بناءً على عنوان التغيير "${form.title}" والتصنيف "${form.category}"، أنشئ:
[وصف]: وصف تفصيلي للتغيير المطلوب
[تحليل_الأثر]: تحليل أثر التغيير على الأنظمة والعمليات
[خطة_التراجع]: خطة تفصيلية للعودة للحالة السابقة
[أنظمة_متأثرة]: قائمة الأنظمة المتأثرة مفصولة بفاصلة
[ملاحظات_اختبار]: خطوات الاختبار والتحقق بعد التغيير`,
        context: { title: form.title, category: form.category, changeType: form.changeType }
      })
      const result = data?.result || ""
      const descMatch = result.match(/\[وصف\]:\s*(.+?)(?=\[تحليل_الأثر\])/s)
      const impactMatch = result.match(/\[تحليل_الأثر\]:\s*(.+?)(?=\[خطة_التراجع\])/s)
      const rollbackMatch = result.match(/\[خطة_التراجع\]:\s*(.+?)(?=\[أنظمة_متأثرة\])/s)
      const systemsMatch = result.match(/\[أنظمة_متأثرة\]:\s*(.+?)(?=\[ملاحظات_اختبار\])/s)
      const testMatch = result.match(/\[ملاحظات_اختبار\]:\s*(.+)/s)
      setForm(f => ({
        ...f,
        description: descMatch?.[1]?.trim() || f.description,
        impactAnalysis: impactMatch?.[1]?.trim() || f.impactAnalysis,
        rollbackPlan: rollbackMatch?.[1]?.trim() || f.rollbackPlan,
        affectedSystems: systemsMatch?.[1]?.trim() || f.affectedSystems,
        testingNotes: testMatch?.[1]?.trim() || f.testingNotes,
      }))
      toast.success("تم الملء الذكي بنجاح")
      setFormTab("details")
    } catch { toast.error("فشل الملء الذكي") }
    setAiLoading(false)
  }

  const getChangeContentHTML = useCallback((c: ITChangeRequest) => `
    <div style="margin-bottom:8px"><strong>النوع:</strong> ${c.changeType} | <strong>التصنيف:</strong> ${c.category} | <strong>الأولوية:</strong> ${c.priority}</div>
    <div style="margin-bottom:8px"><strong>المخاطر:</strong> ${c.riskLevel} | <strong>الحالة:</strong> ${c.status}</div>
    <div style="margin-bottom:8px"><strong>مقدم الطلب:</strong> ${c.requester || "-"} | <strong>القسم:</strong> ${c.department || "-"} | <strong>المسؤول:</strong> ${c.assignedTo || "-"}</div>
    ${c.description ? `<div style="margin-bottom:8px"><strong>الوصف:</strong><br/>${c.description}</div>` : ""}
    ${c.impactAnalysis ? `<div style="margin-bottom:8px"><strong>تحليل الأثر:</strong><br/>${c.impactAnalysis}</div>` : ""}
    ${c.rollbackPlan ? `<div style="margin-bottom:8px"><strong>خطة التراجع:</strong><br/>${c.rollbackPlan}</div>` : ""}
    ${c.affectedSystems.length ? `<div style="margin-bottom:8px"><strong>الأنظمة المتأثرة:</strong> ${c.affectedSystems.join("، ")}</div>` : ""}
    ${c.testingNotes ? `<div style="margin-bottom:8px"><strong>ملاحظات الاختبار:</strong><br/>${c.testingNotes}</div>` : ""}
  `, [])

  return (
    <Layout title="إدارة التغيير التقنية">
      <div className="space-y-6 p-6" dir="rtl">
        {/* Header */}
        <div className="flex items-center justify-between flex-wrap gap-3">
          <div className="flex items-center gap-3">
            <div className="p-2.5 rounded-xl bg-primary/10"><GitBranch className="h-6 w-6 text-primary" /></div>
            <div>
              <h1 className="text-2xl font-bold text-foreground">إدارة التغيير التقنية</h1>
              <p className="text-sm text-muted-foreground">إدارة واعتماد التغييرات التقنية وفق ITIL</p>
            </div>
          </div>
          <div className="flex gap-2 flex-wrap">
            <WorkflowMapButton stages={workflowStages} title="مسار إدارة التغيير" />
            <Button variant="outline" size="sm" onClick={handleAnalyze}><Brain className="ml-2 h-4 w-4" /> تحليل ذكي</Button>
            <Button variant="outline" size="sm" onClick={handleAISuggest}><Sparkles className="ml-2 h-4 w-4" /> تقييم المخاطر</Button>
            <Button variant="outline" size="sm" onClick={handlePrint}><Printer className="ml-2 h-4 w-4" /> طباعة</Button>
            <Button variant="outline" size="sm" onClick={exportCSV}><Download className="ml-2 h-4 w-4" /> تصدير</Button>
            <Button onClick={openNew}><Plus className="ml-2 h-4 w-4" /> طلب تغيير جديد</Button>
          </div>
        </div>

        {/* KPIs */}
        <div className="grid grid-cols-2 sm:grid-cols-3 lg:grid-cols-6 gap-4">
          <StatCard title="إجمالي الطلبات" value={stats.total} icon={GitBranch} />
          <StatCard title="قيد المراجعة" value={stats.pending} icon={Clock} variant="info" />
          <StatCard title="معتمد" value={stats.approved} icon={CheckCircle} variant="success" />
          <StatCard title="قيد التنفيذ" value={stats.inProgress} icon={Play} variant="warning" />
          <StatCard title="مكتمل" value={stats.completed} icon={CheckCircle} variant="emerald" />
          <StatCard title="مخاطر مرتفعة" value={stats.highRisk} icon={AlertTriangle} variant="rose" />
        </div>

        {/* Filters */}
        <Card className="border-border/50">
          <CardContent className="p-3">
            <div className="grid grid-cols-2 sm:grid-cols-4 gap-3">
              <div className="relative">
                <Search className="absolute right-2.5 top-1/2 -translate-y-1/2 h-3.5 w-3.5 text-muted-foreground" />
                <Input placeholder="بحث بالعنوان أو الرقم..." className="pr-8 h-9 text-xs" value={search} onChange={e => setSearch(e.target.value)} />
              </div>
              <Select value={filterStatus} onValueChange={setFilterStatus}>
                <SelectTrigger className="h-9 text-xs"><SelectValue placeholder="الحالة" /></SelectTrigger>
                <SelectContent>
                  <SelectItem value="all">جميع الحالات</SelectItem>
                  {statusFlow.map(s => <SelectItem key={s} value={s}>{s}</SelectItem>)}
                </SelectContent>
              </Select>
              <Select value={filterRisk} onValueChange={setFilterRisk}>
                <SelectTrigger className="h-9 text-xs"><SelectValue placeholder="المخاطر" /></SelectTrigger>
                <SelectContent>
                  <SelectItem value="all">جميع المخاطر</SelectItem>
                  {riskLevels.map(r => <SelectItem key={r} value={r}>{r}</SelectItem>)}
                </SelectContent>
              </Select>
              <Select value={filterCategory} onValueChange={setFilterCategory}>
                <SelectTrigger className="h-9 text-xs"><SelectValue placeholder="التصنيف" /></SelectTrigger>
                <SelectContent>
                  <SelectItem value="all">جميع التصنيفات</SelectItem>
                  {categoriesList.map(c => <SelectItem key={c} value={c}>{c}</SelectItem>)}
                </SelectContent>
              </Select>
            </div>
            {hasFilters && (
              <div className="flex items-center gap-2 mt-2">
                <Badge variant="secondary" className="text-[10px]"><Filter className="h-3 w-3 ml-1" /> {filtered.length} نتيجة</Badge>
                <Button variant="ghost" size="sm" className="h-6 text-[10px] text-muted-foreground" onClick={clearFilters}><XCircle className="h-3 w-3 ml-1" /> مسح الفلاتر</Button>
              </div>
            )}
          </CardContent>
        </Card>

        {/* Table */}
        <Card className="border-border/50">
          <CardContent className="p-0">
            <Table>
              <TableHeader>
                <TableRow className="bg-muted/30">
                  <TableHead className="text-right w-28 font-bold">الرقم</TableHead>
                  <TableHead className="text-right font-bold">العنوان</TableHead>
                  <TableHead className="text-right w-20 font-bold">النوع</TableHead>
                  <TableHead className="text-right w-20 font-bold">التصنيف</TableHead>
                  <TableHead className="text-right w-20 font-bold">المخاطر</TableHead>
                  <TableHead className="text-right w-20 font-bold">الأولوية</TableHead>
                  <TableHead className="text-right w-20 font-bold">الحالة</TableHead>
                  <TableHead className="text-right w-24 font-bold">المسؤول</TableHead>
                  <TableHead className="text-center w-20 font-bold">التاريخ</TableHead>
                  <TableHead className="text-center font-bold">إجراءات</TableHead>
                </TableRow>
              </TableHeader>
              <TableBody>
                {isLoading ? (
                  <TableRow><TableCell colSpan={10} className="text-center py-12"><Loader2 className="h-6 w-6 mx-auto animate-spin text-muted-foreground" /></TableCell></TableRow>
                ) : filtered.length === 0 ? (
                  <TableRow><TableCell colSpan={10} className="text-center py-12 text-muted-foreground">لا توجد طلبات تغيير مطابقة</TableCell></TableRow>
                ) : filtered.map(c => (
                  <TableRow key={c.id} className="hover:bg-muted/30 group">
                    <TableCell className="font-mono text-xs text-primary font-semibold">{c.changeNumber}</TableCell>
                    <TableCell>
                      <div>
                        <span className="font-medium text-sm">{c.title}</span>
                        {c.description && <p className="text-[11px] text-muted-foreground mt-0.5 line-clamp-1">{c.description}</p>}
                        {c.affectedSystems.length > 0 && (
                          <div className="flex gap-1 mt-1 flex-wrap">
                            {c.affectedSystems.slice(0, 2).map((s, i) => <Badge key={i} variant="secondary" className="text-[9px] h-4 px-1.5">{s}</Badge>)}
                            {c.affectedSystems.length > 2 && <span className="text-[9px] text-muted-foreground">+{c.affectedSystems.length - 2}</span>}
                          </div>
                        )}
                      </div>
                    </TableCell>
                    <TableCell><Badge variant="outline" className="text-[10px]">{c.changeType}</Badge></TableCell>
                    <TableCell><Badge variant="outline" className="text-[10px]">{c.category}</Badge></TableCell>
                    <TableCell><Badge className={cn("text-[10px]", riskConfig[c.riskLevel] || "")}>{c.riskLevel}</Badge></TableCell>
                    <TableCell><Badge className={cn("text-[10px]", priorityConfig[c.priority] || "")}>{c.priority}</Badge></TableCell>
                    <TableCell><Badge className={cn("text-[10px]", statusConfig[c.status] || "")}>{c.status}</Badge></TableCell>
                    <TableCell className="text-xs text-muted-foreground">{c.assignedTo || "-"}</TableCell>
                    <TableCell className="text-center text-xs text-muted-foreground">{c.createdAt?.slice(0, 10)}</TableCell>
                    <TableCell>
                      <RowActionsMenu
                        onView={() => setDetailItem(c)}
                        onEdit={() => openEdit(c)}
                        onDelete={() => setDeleteId(c.id)}
                        printConfig={{
                          title: c.title,
                          formCode: c.changeNumber,
                          getContentHTML: () => getChangeContentHTML(c)
                        }}
                      />
                    </TableCell>
                  </TableRow>
                ))}
              </TableBody>
            </Table>
          </CardContent>
        </Card>

        {/* Detail Sheet */}
        <Sheet open={!!detailItem} onOpenChange={() => setDetailItem(null)}>
          <SheetContent side="left" className="w-full sm:max-w-2xl overflow-y-auto" dir="rtl">
            <SheetHeader>
              <SheetTitle className="dialog-header-brand"><GitBranch className="h-5 w-5" /><span>{detailItem?.title}</span></SheetTitle>
            </SheetHeader>
            {detailItem && (
              <div className="space-y-5 mt-4">
                <div className="flex items-center gap-2 flex-wrap">
                  <Badge variant="outline" className="font-mono text-xs">{detailItem.changeNumber}</Badge>
                  <Badge variant="outline">{detailItem.changeType}</Badge>
                  <Badge className={cn("text-[10px]", statusConfig[detailItem.status])}>{detailItem.status}</Badge>
                  <Badge className={cn("text-[10px]", riskConfig[detailItem.riskLevel])}>مخاطر: {detailItem.riskLevel}</Badge>
                  <Badge className={cn("text-[10px]", priorityConfig[detailItem.priority])}>{detailItem.priority}</Badge>
                  <span className="text-xs text-muted-foreground mr-auto"><Clock className="inline h-3 w-3 ml-0.5" />{detailItem.createdAt?.slice(0, 10)}</span>
                </div>

                <div className="grid grid-cols-2 gap-3">
                  {[
                    { label: "مقدم الطلب", value: detailItem.requester, icon: "👤" },
                    { label: "القسم", value: detailItem.department, icon: "🏢" },
                    { label: "المسؤول التنفيذي", value: detailItem.assignedTo, icon: "🔧" },
                    { label: "التصنيف", value: detailItem.category, icon: "📂" },
                  ].map((item, i) => (
                    <div key={i} className="flex items-center gap-2 p-2.5 rounded-lg bg-muted/30 border border-border/30">
                      <span>{item.icon}</span>
                      <div><p className="text-xs text-muted-foreground">{item.label}</p><p className="text-sm font-medium">{item.value || "-"}</p></div>
                    </div>
                  ))}
                </div>

                {detailItem.description && (
                  <div className="form-container">
                    <div className="section-title"><span className="section-number">1</span><span>الوصف</span></div>
                    <p className="text-sm text-foreground leading-relaxed">{detailItem.description}</p>
                  </div>
                )}

                {detailItem.impactAnalysis && (
                  <div className="form-container gold">
                    <div className="section-title"><span className="section-number gold">2</span><span>تحليل الأثر</span></div>
                    <p className="text-sm text-foreground leading-relaxed">{detailItem.impactAnalysis}</p>
                  </div>
                )}

                {detailItem.rollbackPlan && (
                  <div className="form-container">
                    <div className="section-title"><span className="section-number">3</span><span>خطة التراجع (Rollback)</span></div>
                    <p className="text-sm text-foreground leading-relaxed">{detailItem.rollbackPlan}</p>
                  </div>
                )}

                {detailItem.affectedSystems.length > 0 && (
                  <div className="form-container">
                    <div className="section-title"><span className="section-number">4</span><span>الأنظمة المتأثرة</span></div>
                    <div className="flex gap-1.5 flex-wrap">
                      {detailItem.affectedSystems.map((s, i) => <Badge key={i} variant="secondary" className="text-[10px]">{s}</Badge>)}
                    </div>
                  </div>
                )}

                {detailItem.testingNotes && (
                  <div className="form-container">
                    <div className="section-title"><span className="section-number">5</span><span>ملاحظات الاختبار</span></div>
                    <p className="text-sm text-foreground leading-relaxed">{detailItem.testingNotes}</p>
                  </div>
                )}

                {/* Timeline info */}
                {(detailItem.approvalDate || detailItem.actualStart || detailItem.actualEnd) && (
                  <div className="form-container gold">
                    <div className="section-title"><span className="section-number gold">6</span><span>الجدول الزمني</span></div>
                    <div className="grid grid-cols-3 gap-3">
                      {detailItem.approvalDate && (
                        <div className="text-center p-2 rounded-lg bg-success/10 border border-success/20">
                          <p className="text-[10px] text-muted-foreground">تاريخ الاعتماد</p>
                          <p className="text-xs font-semibold">{detailItem.approvalDate?.slice(0, 10)}</p>
                        </div>
                      )}
                      {detailItem.actualStart && (
                        <div className="text-center p-2 rounded-lg bg-warning/10 border border-warning/20">
                          <p className="text-[10px] text-muted-foreground">بدء التنفيذ</p>
                          <p className="text-xs font-semibold">{detailItem.actualStart?.slice(0, 10)}</p>
                        </div>
                      )}
                      {detailItem.actualEnd && (
                        <div className="text-center p-2 rounded-lg bg-info/10 border border-info/20">
                          <p className="text-[10px] text-muted-foreground">انتهاء التنفيذ</p>
                          <p className="text-xs font-semibold">{detailItem.actualEnd?.slice(0, 10)}</p>
                        </div>
                      )}
                    </div>
                  </div>
                )}

                {/* Status actions */}
                <div className="flex gap-2 flex-wrap pt-2 border-t border-border/50">
                  {detailItem.status === "مسودة" && (
                    <Button size="sm" onClick={() => handleStatusChange(detailItem, "قيد المراجعة")}>
                      <FileText className="ml-1 h-3.5 w-3.5" /> إرسال للمراجعة
                    </Button>
                  )}
                  {detailItem.status === "قيد المراجعة" && (
                    <>
                      <Button size="sm" variant="default" onClick={() => handleStatusChange(detailItem, "معتمد")}>
                        <CheckCircle className="ml-1 h-3.5 w-3.5" /> اعتماد
                      </Button>
                      <Button size="sm" variant="destructive" onClick={() => handleStatusChange(detailItem, "مرفوض")}>
                        <XCircle className="ml-1 h-3.5 w-3.5" /> رفض
                      </Button>
                    </>
                  )}
                  {detailItem.status === "معتمد" && (
                    <Button size="sm" onClick={() => handleStatusChange(detailItem, "قيد التنفيذ")}>
                      <Play className="ml-1 h-3.5 w-3.5" /> بدء التنفيذ
                    </Button>
                  )}
                  {detailItem.status === "قيد التنفيذ" && (
                    <Button size="sm" onClick={() => handleStatusChange(detailItem, "مكتمل")}>
                      <CheckCircle className="ml-1 h-3.5 w-3.5" /> إنهاء التنفيذ
                    </Button>
                  )}
                  <Button variant="outline" size="sm" onClick={() => { setDetailItem(null); openEdit(detailItem) }}>
                    <Edit className="ml-1 h-3.5 w-3.5" /> تعديل
                  </Button>
                </div>
              </div>
            )}
          </SheetContent>
        </Sheet>

        {/* Form Dialog - 2 Tabs */}
        <Dialog open={showForm} onOpenChange={setShowForm}>
          <DialogContent className="max-w-2xl max-h-[85vh] flex flex-col p-0 gap-0" dir="rtl">
            {/* Sticky Header */}
            <div className="px-6 pt-5 pb-3 border-b border-border/50 shrink-0">
              <DialogHeader>
                <DialogTitle className="dialog-header-brand"><GitBranch className="h-5 w-5" /><span>{editItem ? "تعديل طلب التغيير" : "طلب تغيير جديد"}</span></DialogTitle>
              </DialogHeader>
              {/* Tabs */}
              <FormTabs
                tabs={[
                  { id: "basic", label: "البيانات الأساسية", icon: ClipboardList },
                  { id: "details", label: "التفاصيل الفنية", icon: Shield },
                ] as FormTabItem[]}
                activeTab={formTab}
                onTabChange={setFormTab}
                className="mt-3"
              />
            </div>

            {/* Scrollable Content */}
            <ScrollArea className="flex-1 px-6 py-4">
              <AnimatePresence mode="wait">
                {formTab === "basic" && (
                  <motion.div key="basic" initial={{ opacity: 0, x: 20 }} animate={{ opacity: 1, x: 0 }} exit={{ opacity: 0, x: -20 }} className="space-y-4">
                    <div className="form-container">
                      <div className="section-title"><span className="section-number">1</span><span>معلومات التغيير</span></div>
                      <div className="grid grid-cols-2 gap-3">
                        <div className="space-y-1.5 col-span-2">
                          <Label className="text-xs font-medium">عنوان التغيير *</Label>
                          <div className="flex gap-2">
                            <Input className="flex-1" value={form.title} onChange={e => setForm(f => ({ ...f, title: e.target.value }))} placeholder="مثال: ترقية نظام البريد الإلكتروني" />
                            <Button variant="outline" size="icon" className="shrink-0" onClick={handleAIFillForm} disabled={aiLoading} title="ملء ذكي">
                              {aiLoading ? <Loader2 className="h-4 w-4 animate-spin" /> : <Sparkles className="h-4 w-4 text-secondary" />}
                            </Button>
                          </div>
                        </div>
                        <div className="space-y-1.5">
                          <Label className="text-xs font-medium">نوع التغيير</Label>
                          <Select value={form.changeType} onValueChange={v => setForm(f => ({ ...f, changeType: v }))}>
                            <SelectTrigger><SelectValue /></SelectTrigger>
                            <SelectContent>{changeTypes.map(t => <SelectItem key={t} value={t}>{t}</SelectItem>)}</SelectContent>
                          </Select>
                        </div>
                        <div className="space-y-1.5">
                          <Label className="text-xs font-medium">التصنيف</Label>
                          <Select value={form.category} onValueChange={v => setForm(f => ({ ...f, category: v }))}>
                            <SelectTrigger><SelectValue /></SelectTrigger>
                            <SelectContent>{categoriesList.map(c => <SelectItem key={c} value={c}>{c}</SelectItem>)}</SelectContent>
                          </Select>
                        </div>
                        <div className="space-y-1.5">
                          <Label className="text-xs font-medium">الأولوية</Label>
                          <Select value={form.priority} onValueChange={v => setForm(f => ({ ...f, priority: v }))}>
                            <SelectTrigger><SelectValue /></SelectTrigger>
                            <SelectContent>{priorities.map(p => <SelectItem key={p} value={p}>{p}</SelectItem>)}</SelectContent>
                          </Select>
                        </div>
                        <div className="space-y-1.5">
                          <Label className="text-xs font-medium">مستوى المخاطر</Label>
                          <Select value={form.riskLevel} onValueChange={v => setForm(f => ({ ...f, riskLevel: v }))}>
                            <SelectTrigger><SelectValue /></SelectTrigger>
                            <SelectContent>{riskLevels.map(r => <SelectItem key={r} value={r}>{r}</SelectItem>)}</SelectContent>
                          </Select>
                        </div>
                      </div>
                    </div>
                    <div className="form-container gold">
                      <div className="section-title"><span className="section-number gold">2</span><span>الأشخاص المعنيون</span></div>
                      <div className="grid grid-cols-2 gap-3">
                        <div className="space-y-1.5">
                          <Label className="text-xs font-medium">مقدم الطلب</Label>
                          <Input value={form.requester} onChange={e => setForm(f => ({ ...f, requester: e.target.value }))} />
                        </div>
                        <div className="space-y-1.5">
                          <Label className="text-xs font-medium">القسم</Label>
                          <Input value={form.department} onChange={e => setForm(f => ({ ...f, department: e.target.value }))} />
                        </div>
                        <div className="space-y-1.5 col-span-2">
                          <Label className="text-xs font-medium">المسؤول التنفيذي</Label>
                          <Input value={form.assignedTo} onChange={e => setForm(f => ({ ...f, assignedTo: e.target.value }))} />
                        </div>
                        <div className="space-y-1.5 col-span-2">
                          <Label className="text-xs font-medium">الوصف</Label>
                          <Textarea value={form.description} onChange={e => setForm(f => ({ ...f, description: e.target.value }))} rows={3} placeholder="وصف تفصيلي للتغيير المطلوب..." />
                        </div>
                      </div>
                    </div>
                  </motion.div>
                )}
                {formTab === "details" && (
                  <motion.div key="details" initial={{ opacity: 0, x: 20 }} animate={{ opacity: 1, x: 0 }} exit={{ opacity: 0, x: -20 }} className="space-y-4">
                    <div className="form-container">
                      <div className="section-title"><span className="section-number">3</span><span>تحليل الأثر</span></div>
                      <div className="space-y-3">
                        <div className="space-y-1.5">
                          <Label className="text-xs font-medium">تحليل الأثر</Label>
                          <Textarea value={form.impactAnalysis} onChange={e => setForm(f => ({ ...f, impactAnalysis: e.target.value }))} rows={3} placeholder="وصف تأثير التغيير على الأنظمة والعمليات..." />
                        </div>
                        <div className="space-y-1.5">
                          <Label className="text-xs font-medium">الأنظمة المتأثرة (مفصولة بفاصلة)</Label>
                          <Input value={form.affectedSystems} onChange={e => setForm(f => ({ ...f, affectedSystems: e.target.value }))} placeholder="Active Directory، شبكة VPN، البريد" />
                        </div>
                      </div>
                    </div>
                    <div className="form-container gold">
                      <div className="section-title"><span className="section-number gold">4</span><span>خطة التراجع والاختبار</span></div>
                      <div className="space-y-3">
                        <div className="space-y-1.5">
                          <Label className="text-xs font-medium">خطة التراجع (Rollback)</Label>
                          <Textarea value={form.rollbackPlan} onChange={e => setForm(f => ({ ...f, rollbackPlan: e.target.value }))} rows={3} placeholder="خطوات العودة للحالة السابقة في حالة الفشل..." />
                        </div>
                        <div className="space-y-1.5">
                          <Label className="text-xs font-medium">ملاحظات الاختبار</Label>
                          <Textarea value={form.testingNotes} onChange={e => setForm(f => ({ ...f, testingNotes: e.target.value }))} rows={3} placeholder="خطوات الاختبار والتحقق بعد التنفيذ..." />
                        </div>
                        <div className="space-y-1.5">
                          <Label className="text-xs font-medium">ملاحظات عامة</Label>
                          <Textarea value={form.notes} onChange={e => setForm(f => ({ ...f, notes: e.target.value }))} rows={2} />
                        </div>
                      </div>
                    </div>
                  </motion.div>
                )}
              </AnimatePresence>
            </ScrollArea>

            {/* Sticky Footer */}
            <div className="px-6 py-3 border-t border-border/50 flex justify-between items-center shrink-0 bg-background">
              <Button variant="outline" onClick={() => setShowForm(false)}>إلغاء</Button>
              <div className="flex gap-2">
                {formTab === "basic" && (
                  <Button variant="outline" onClick={() => setFormTab("details")}>التالي ←</Button>
                )}
                {formTab === "details" && (
                  <Button variant="outline" onClick={() => setFormTab("basic")}>→ السابق</Button>
                )}
                <Button onClick={handleSave} disabled={createChange.isPending || updateChange.isPending}>
                  {(createChange.isPending || updateChange.isPending) && <Loader2 className="h-4 w-4 ml-2 animate-spin" />}
                  {editItem ? "تحديث" : "إنشاء"}
                </Button>
              </div>
            </div>
          </DialogContent>
        </Dialog>

        {/* Delete */}
        <ConfirmDialog open={!!deleteId} onOpenChange={() => setDeleteId(null)} title="حذف طلب التغيير" description="هل أنت متأكد من حذف هذا الطلب؟ لا يمكن التراجع عن هذا الإجراء." onConfirm={() => { if (deleteId) deleteChange.mutate(deleteId); setDeleteId(null) }} />

        {/* AI Sheet */}
        <AIResultSheet open={showAiSheet} onOpenChange={setShowAiSheet} title={aiTitle} result={aiResult} loading={aiLoading} />
      </div>
    </Layout>
  )
}
