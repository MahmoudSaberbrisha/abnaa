import { useState, useMemo, useEffect } from "react"
import { Layout } from "@/components/Layout"
import { Card, CardContent, CardHeader, CardTitle } from "@/components/ui/card"
import { Badge } from "@/components/ui/badge"
import { Button } from "@/components/ui/button"
import { Input } from "@/components/ui/input"
import { Label } from "@/components/ui/label"
import { Textarea } from "@/components/ui/textarea"
import { Progress } from "@/components/ui/progress"
import { Checkbox } from "@/components/ui/checkbox"
import { Table, TableBody, TableCell, TableHead, TableHeader, TableRow } from "@/components/ui/table"
import { Dialog, DialogContent, DialogHeader, DialogTitle } from "@/components/ui/dialog"
import { Select, SelectContent, SelectItem, SelectTrigger, SelectValue } from "@/components/ui/select"
import { Tabs, TabsContent } from "@/components/ui/tabs"
import { FormTabs } from "@/components/ui/form-tabs"
import { 
  AlertTriangle, Siren, Clock, Shield, Phone, Plus, Search, Eye,
  ChevronLeft, ChevronRight, FileText, Package, DollarSign,
  AlertCircle, CheckCircle2, Zap, Timer, Download, BarChart3, TrendingUp} from "lucide-react"
import { StatCard } from "@/components/StatCard"
import { 
  WorkOrder, getWOStatusColor, getPriorityBadge, formatDateTime, formatCurrencySAR 
} from "@/utils/facilitiesHelpers"
import { toast } from "@/components/ui/sonner"
import { cn } from "@/lib/utils"
import { useWorkflow } from "@/contexts/WorkflowContext"
import { useFacilityVendors } from "@/hooks/useFacilitiesData"
import { exportWorkOrdersCsv } from "@/utils/exportFacilitiesCsv"
import { motion } from "framer-motion"
import { PrintShareButtons, buildInfoGridHTML, buildWorkflowHTML, buildSignaturesHTML } from "@/components/PrintFormView"
import { RowActionsMenu } from "@/components/RowActionsMenu"
import { AttachmentDialog } from "@/components/AttachmentDialog"
import type { AttachmentInfo } from "@/components/facilities/AttachmentManager"
import { PageAIAnalysisPanel, type AIQuickAction } from "@/components/fixed-assets/PageAIAnalysisPanel"

const EM_STAGES: WorkOrder["status"][] = ["مفتوح", "قيد التشخيص", "مُسنَد", "قيد التنفيذ", "اختبار تشغيل", "بانتظار الإقفال", "مغلق"]

const categoryOptions = ["كهرباء", "تكييف", "سباكة", "نجارة", "عام", "مصاعد", "إنذار حريق", "شبكات"] as const

export default function EmergencyMaintenance() {
  const { workOrders: allWOs } = useWorkflow()
  const vendorsQuery = useFacilityVendors()
  const vendors = vendorsQuery.data || []
  const [orders, setOrders] = useState<WorkOrder[]>([])
  
  useEffect(() => {
    setOrders(allWOs.filter(w => w.type === "طارئة"))
  }, [allWOs])
  const [search, setSearch] = useState("")
  const [filterStatus, setFilterStatus] = useState("all")
  const [selectedWO, setSelectedWO] = useState<WorkOrder | null>(null)
  const [detailTab, setDetailTab] = useState("info")
  const [showNewOrder, setShowNewOrder] = useState(false)
  const [attachmentTarget, setAttachmentTarget] = useState<WorkOrder | null>(null)
  const [emAttachments, setEmAttachments] = useState<Record<string, AttachmentInfo[]>>({})

  const filtered = useMemo(() => orders.filter(w => {
    const matchSearch = !search || w.title.includes(search) || w.id.includes(search) || w.facility.includes(search)
    const matchStatus = filterStatus === "all" || w.status === filterStatus
    return matchSearch && matchStatus
  }), [orders, search, filterStatus])

  const stats = useMemo(() => {
    const active = orders.filter(w => w.status !== "مغلق")
    const resolved = orders.filter(w => w.status === "مغلق" || w.status === "اختبار تشغيل")
    // Calculate avg response time for orders with startedAt
    const withStart = orders.filter(w => w.startedAt)
    const avgMinutes = withStart.length > 0
      ? Math.round(withStart.reduce((s, w) => s + (new Date(w.startedAt!).getTime() - new Date(w.createdAt).getTime()) / 60000, 0) / withStart.length)
      : 0
    return {
      total: orders.length,
      active: active.length,
      avgResponse: avgMinutes > 0 ? `${avgMinutes} دقيقة` : "—",
      resolved: resolved.length,
      totalCost: orders.reduce((s, w) => s + (w.actualCost || w.estimatedCost), 0),
    }
  }, [orders])

  const advanceWO = (woId: string) => {
    setOrders(prev => prev.map(w => {
      if (w.id !== woId) return w
      const idx = EM_STAGES.indexOf(w.status)
      if (idx < EM_STAGES.length - 1) {
        const newStatus = EM_STAGES[idx + 1]
        const updated = { ...w, status: newStatus } as WorkOrder
        if (newStatus === "قيد التنفيذ") updated.startedAt = new Date().toISOString()
        if (newStatus === "مغلق") updated.closedAt = new Date().toISOString()
        if (newStatus === "اختبار تشغيل") updated.completedAt = new Date().toISOString()
        toast.success(`تم تقديم حالة الطوارئ ${w.id} إلى: ${newStatus}`)
        return updated
      }
      return w
    }))
    setSelectedWO(null)
  }

  const revertWO = (woId: string) => {
    setOrders(prev => prev.map(w => {
      if (w.id !== woId) return w
      const idx = EM_STAGES.indexOf(w.status)
      if (idx > 0) {
        const newStatus = EM_STAGES[idx - 1]
        toast.warning(`تم إرجاع حالة الطوارئ ${w.id} إلى: ${newStatus}`)
        return { ...w, status: newStatus } as WorkOrder
      }
      return w
    }))
    setSelectedWO(null)
  }

  const toggleSafetyCheck = (woId: string, idx: number) => {
    setOrders(prev => prev.map(w => {
      if (w.id !== woId) return w
      const checks = w.safetyChecks.map((c, i) => i === idx ? { ...c, checked: !c.checked } : c)
      return { ...w, safetyChecks: checks }
    }))
    if (selectedWO?.id === woId) {
      setSelectedWO(prev => prev ? {
        ...prev,
        safetyChecks: prev.safetyChecks.map((c, i) => i === idx ? { ...c, checked: !c.checked } : c)
      } : null)
    }
  }

  const aiActions: AIQuickAction[] = [
    { id: "overview", label: "نظرة عامة", icon: TrendingUp, color: "text-blue-500", bgColor: "bg-blue-500/10", prompt: "قدم تحليلاً شاملاً لبيانات المرافق مع توصيات" },
    { id: "efficiency", label: "تحليل الكفاءة", icon: BarChart3, color: "text-emerald-500", bgColor: "bg-emerald-500/10", prompt: "حلل كفاءة العمليات وحدد فرص التحسين" },
    { id: "risks", label: "تقييم المخاطر", icon: AlertTriangle, color: "text-red-500", bgColor: "bg-red-500/10", prompt: "حدد المخاطر المحتملة وقدم خطط التخفيف" },
  ]
  const buildContext = (actionId: string) => `الصفحة: تحليلات الصيانة الطارئة`



  return (
    <Layout title="صيانة الطوارئ (EM)" subtitle="بروتوكول الاستجابة الطارئة والتصعيد">
      <div className="space-y-6">
        {/* الإحصائيات */}
        <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-4">
          <StatCard title="حالات طوارئ" value={stats.total} icon={Siren} variant="yellow"
            subStats={[{ label: "نشطة", value: stats.active }, { label: "مُعالجة", value: stats.resolved }]} />
          <StatCard title="حالات نشطة" value={stats.active} icon={AlertTriangle} variant="blue"
            trend={stats.active > 0 ? { value: "تتطلب تدخل فوري", isPositive: false } : undefined} />
          <StatCard title="متوسط الاستجابة" value={stats.avgResponse} icon={Timer} variant="peach" />
          <StatCard title="إجمالي التكلفة" value={formatCurrencySAR(stats.totalCost)} icon={DollarSign} variant="green" />
        </div>

        {/* تنبيه الحالات النشطة */}
        {stats.active > 0 && (
          <Card className="border-destructive/50 bg-destructive/5 animate-pulse">
            <CardContent className="p-4">
              <div className="flex items-center gap-2 mb-2">
                <Siren className="h-5 w-5 text-destructive" />
                <h3 className="font-bold text-sm text-destructive">⚠ حالات طوارئ نشطة ({stats.active})</h3>
              </div>
              <div className="space-y-1">
                {orders.filter(w => w.status !== "مغلق").map(w => (
                  <div key={w.id} className="flex items-center justify-between text-xs px-3 py-2 rounded-lg bg-destructive/10 cursor-pointer hover:bg-destructive/15 transition-colors"
                    onClick={() => { setSelectedWO(w); setDetailTab("info") }}>
                    <div className="flex gap-2">
                      <Badge className={getPriorityBadge(w.priority)}>{w.priority}</Badge>
                      <Badge className={getWOStatusColor(w.status)}>{w.status}</Badge>
                    </div>
                    <span className="font-medium">{w.title} — {w.facility}</span>
                  </div>
                ))}
              </div>
            </CardContent>
          </Card>
        )}

        {/* بروتوكول الطوارئ */}
        <Card className="shadow-elegant border-destructive/30">
          <CardHeader><CardTitle className="text-base text-destructive flex items-center gap-2"><Siren className="h-5 w-5" /> بروتوكول الطوارئ</CardTitle></CardHeader>
          <CardContent>
            <div className="grid grid-cols-1 md:grid-cols-4 gap-4">
              {[
                { step: "1", title: "الاحتواء", desc: "عزل مصدر الخطر فوراً (قطع كهرباء، إيقاف مصعد، إخلاء...)", icon: Shield },
                { step: "2", title: "التنبيه", desc: "إبلاغ فريق الطوارئ + المشرف + المقاول المختص", icon: Phone },
                { step: "3", title: "المعالجة", desc: "تشخيص وإصلاح فوري مع توثيق كامل", icon: Zap },
                { step: "4", title: "التقرير", desc: "محضر حادث + RCA + إجراءات وقائية مستقبلية", icon: FileText },
              ].map(s => (
                <div key={s.step} className="p-4 rounded-xl border border-destructive/20 bg-destructive/5 text-center space-y-2">
                  <div className="w-10 h-10 rounded-full bg-destructive text-destructive-foreground flex items-center justify-center mx-auto font-bold text-lg">{s.step}</div>
                  <p className="font-bold text-sm">{s.title}</p>
                  <p className="text-xs text-muted-foreground">{s.desc}</p>
                </div>
              ))}
            </div>
          </CardContent>
        </Card>

        {/* جهات اتصال الطوارئ */}
        <Card className="shadow-elegant">
          <CardHeader><CardTitle className="text-base flex items-center gap-2"><Phone className="h-5 w-5 text-primary" /> جهات اتصال الطوارئ</CardTitle></CardHeader>
          <CardContent>
            <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-3">
              {vendors.map((v: any) => (
                <div key={v.id} className="p-3 rounded-lg border hover:bg-muted/50 transition-colors">
                  <div className="flex-1">
                    <p className="font-medium text-sm">{v.name}</p>
                    <p className="text-xs text-muted-foreground">{v.serviceScope.join("، ")}</p>
                    <p className="text-xs font-mono mt-1 text-primary">{v.phone}</p>
                    <p className="text-xs text-muted-foreground">SLA استجابة: {v.slaResponse}h</p>
                    <Badge variant={v.status === "نشط" ? "default" : "secondary"} className="text-[10px] mt-1">{v.status}</Badge>
                  </div>
                </div>
              ))}
            </div>
          </CardContent>
        </Card>

        {/* شريط الأدوات */}
        <Card className="shadow-elegant">
          <CardContent className="p-4">
            <div className="flex flex-wrap gap-3 items-center justify-between">
              <div className="flex flex-wrap gap-3 items-center flex-1">
                <div className="relative flex-1 min-w-[200px] max-w-sm">
                  <Search className="absolute right-3 top-1/2 -translate-y-1/2 h-4 w-4 text-muted-foreground" />
                  <Input placeholder="بحث..." value={search} onChange={e => setSearch(e.target.value)} className="pr-9" />
                </div>
                <Select value={filterStatus} onValueChange={setFilterStatus}>
                  <SelectTrigger className="w-[130px]"><SelectValue placeholder="الحالة" /></SelectTrigger>
                  <SelectContent>
                    <SelectItem value="all">كل الحالات</SelectItem>
                    {EM_STAGES.map(s => <SelectItem key={s} value={s}>{s}</SelectItem>)}
                  </SelectContent>
                </Select>
              </div>
              <Button variant="outline" size="sm" onClick={() => { exportWorkOrdersCsv(filtered, "emergency-maintenance"); toast.success("تم تصدير CSV") }}>
                <Download className="h-4 w-4 ml-1" /> تصدير CSV
              </Button>
              <Button className="bg-destructive text-destructive-foreground hover:bg-destructive/90" onClick={() => setShowNewOrder(true)}>
                <Siren className="h-4 w-4 ml-1" /> بلاغ طوارئ جديد
              </Button>
            </div>
          </CardContent>
        </Card>

        {/* جدول حالات الطوارئ */}
        <Card className="shadow-elegant">
          <CardHeader><CardTitle className="text-base flex items-center gap-2"><AlertTriangle className="h-5 w-5 text-warning" /> سجل حالات الطوارئ ({filtered.length})</CardTitle></CardHeader>
          <CardContent>
            <Table>
              <TableHeader>
                <TableRow>
                  <TableHead className="text-right">رقم الأمر</TableHead>
                  <TableHead className="text-right">الوصف</TableHead>
                  <TableHead className="text-right">المرفق</TableHead>
                  <TableHead className="text-right">الأولوية</TableHead>
                  <TableHead className="text-right">الحالة</TableHead>
                  <TableHead className="text-right">وقت الإنشاء</TableHead>
                  <TableHead className="text-right">وقت البدء</TableHead>
                  <TableHead className="text-right">التكلفة</TableHead>
                  <TableHead className="text-right">إجراءات</TableHead>
                </TableRow>
              </TableHeader>
              <TableBody>
                {filtered.map((wo, i) => (
                  <motion.tr key={wo.id} initial={{ opacity: 0 }} animate={{ opacity: 1 }} transition={{ delay: i * 0.03 }}
                    className={cn("border-b transition-colors hover:bg-muted/50 cursor-pointer", wo.status !== "مغلق" && "bg-destructive/[0.02]")}
                    onClick={() => { setSelectedWO(wo); setDetailTab("info") }}>
                    <TableCell className="font-mono text-primary">{wo.id}</TableCell>
                    <TableCell>
                      <div className="font-medium text-sm">{wo.title}</div>
                      {wo.rootCause && <div className="text-xs text-muted-foreground">السبب: {wo.rootCause}</div>}
                    </TableCell>
                    <TableCell className="text-sm">{wo.facility}</TableCell>
                    <TableCell><Badge className={getPriorityBadge(wo.priority)}>{wo.priority}</Badge></TableCell>
                    <TableCell><Badge className={getWOStatusColor(wo.status)}>{wo.status}</Badge></TableCell>
                    <TableCell className="text-xs">{formatDateTime(wo.createdAt)}</TableCell>
                    <TableCell className="text-xs">{wo.startedAt ? formatDateTime(wo.startedAt) : "—"}</TableCell>
                    <TableCell className="text-sm">{formatCurrencySAR(wo.actualCost || wo.estimatedCost)}</TableCell>
                    <TableCell>
                      <div onClick={e => e.stopPropagation()}>
                        <RowActionsMenu
                          onView={() => { setSelectedWO(wo); setDetailTab("info") }}
                          extraActions={wo.status !== "مغلق" ? [
                            { label: "تقديم مرحلة", icon: <ChevronLeft className="h-3.5 w-3.5" />, onClick: () => advanceWO(wo.id) }
                          ] : []}
                          printConfig={{
                            title: `حالة طوارئ — ${wo.id}`,
                            formCode: "EM",
                            getContentHTML: () => buildInfoGridHTML([
                              { label: "رقم الأمر", value: wo.id },
                              { label: "العنوان", value: wo.title },
                              { label: "المرفق", value: wo.facility },
                              { label: "الأولوية", value: wo.priority },
                              { label: "الحالة", value: wo.status },
                              { label: "التكلفة", value: formatCurrencySAR(wo.actualCost || wo.estimatedCost) },
                            ]) + buildSignaturesHTML(["فني الطوارئ", "مشرف الصيانة", "مدير المرافق"])
                          }}
                          hide={["edit", "delete"]}
                          onAttachments={() => setAttachmentTarget(wo)}
                        />
                      </div>
                    </TableCell>
                  </motion.tr>
                ))}
                {filtered.length === 0 && (
                  <TableRow><TableCell colSpan={9} className="text-center py-8 text-muted-foreground">لا توجد حالات طوارئ</TableCell></TableRow>
                )}
              </TableBody>
            </Table>
          </CardContent>
        </Card>

        {/* نافذة تفاصيل الحالة */}
        <Dialog open={!!selectedWO} onOpenChange={() => setSelectedWO(null)}>
          <DialogContent className="max-w-3xl max-h-[90vh] overflow-y-auto" dir="rtl">
            {selectedWO && (() => {
              const stageIdx = EM_STAGES.indexOf(selectedWO.status)
              const safetyCompleted = selectedWO.safetyChecks.filter(c => c.checked).length
              return (
                <>
                  <DialogHeader>
                    <DialogTitle className="grid grid-cols-[1fr_auto] items-center gap-2">
                      <div className="flex items-center gap-2 flex-wrap">
                        <Siren className="h-5 w-5 text-destructive" />
                        <span>{selectedWO.title}</span>
                        <Badge className={getPriorityBadge(selectedWO.priority)}>{selectedWO.priority}</Badge>
                        <Badge className={getWOStatusColor(selectedWO.status)}>{selectedWO.status}</Badge>
                      </div>
                      <PrintShareButtons
                        title={`أمر طوارئ — ${selectedWO.id}`}
                        formCode={selectedWO.id}
                        getPrintContent={() => buildInfoGridHTML([
                          { label: "رقم الأمر", value: selectedWO.id },
                          { label: "العنوان", value: selectedWO.title },
                          { label: "المرفق", value: selectedWO.facility },
                          { label: "الأولوية", value: selectedWO.priority },
                          { label: "الحالة", value: selectedWO.status },
                          { label: "التصنيف", value: selectedWO.category },
                          { label: "المُسنَد إليه", value: selectedWO.assignedTo },
                          { label: "تاريخ الإنشاء", value: selectedWO.createdAt },
                          { label: "التكلفة", value: `${(selectedWO.actualCost || selectedWO.estimatedCost).toLocaleString("ar-SA")} ر.س` },
                        ]) + buildWorkflowHTML(EM_STAGES.map((s, i) => ({
                          label: s,
                          status: (i < stageIdx ? "done" : i === stageIdx ? "current" : "pending") as "done" | "current" | "pending"
                        }))) + buildSignaturesHTML(["فني الطوارئ", "مشرف الصيانة", "مدير المرافق"])}
                      />
                    </DialogTitle>
                  </DialogHeader>

                  {/* شريط المراحل */}
                  <div className="flex items-center gap-1 overflow-x-auto py-2">
                    {EM_STAGES.map((stage, idx) => (
                      <div key={stage} className={cn(
                        "flex items-center gap-1 px-3 py-1.5 rounded-full text-[10px] font-medium whitespace-nowrap transition-colors",
                        idx < stageIdx ? "bg-success/15 text-success" :
                        idx === stageIdx ? "bg-destructive text-destructive-foreground" :
                        "bg-muted text-muted-foreground"
                      )}>
                        {idx < stageIdx ? <CheckCircle2 className="h-3 w-3" /> : idx === stageIdx ? <Siren className="h-3 w-3" /> : null}
                        {stage}
                      </div>
                    ))}
                  </div>

                  {/* ملخص */}
                  <div className="grid grid-cols-2 md:grid-cols-4 gap-3 text-sm">
                    <div className="p-3 rounded-xl bg-muted/30 text-center">
                      <p className="text-muted-foreground text-xs">الرقم</p>
                      <p className="font-bold font-mono text-primary">{selectedWO.id}</p>
                    </div>
                    <div className="p-3 rounded-xl bg-muted/30 text-center">
                      <p className="text-muted-foreground text-xs">SLA الاستجابة</p>
                      <p className="font-bold text-destructive">{selectedWO.slaResponseTime} ساعة</p>
                    </div>
                    <div className="p-3 rounded-xl bg-muted/30 text-center">
                      <p className="text-muted-foreground text-xs">التكلفة المقدرة</p>
                      <p className="font-bold">{formatCurrencySAR(selectedWO.estimatedCost)}</p>
                    </div>
                    <div className="p-3 rounded-xl bg-muted/30 text-center">
                      <p className="text-muted-foreground text-xs">التكلفة الفعلية</p>
                      <p className="font-bold">{formatCurrencySAR(selectedWO.actualCost)}</p>
                    </div>
                  </div>

                  <p className="text-sm text-muted-foreground bg-muted/30 p-3 rounded-lg">{selectedWO.description}</p>

                  <Tabs value={detailTab} onValueChange={setDetailTab} dir="rtl">
                    <FormTabs
                      tabs={[
                        { id: "info", label: "المعلومات", icon: FileText },
                        { id: "safety", label: `السلامة (${safetyCompleted}/${selectedWO.safetyChecks.length})`, icon: Shield },
                        { id: "materials", label: "المواد", icon: Package },
                        { id: "rca", label: "تحليل RCA", icon: AlertCircle },
                      ]}
                      activeTab={detailTab}
                      onTabChange={setDetailTab}
                    />

                    <TabsContent value="info" className="space-y-3">
                      <div className="grid grid-cols-2 md:grid-cols-3 gap-3 text-sm">
                        <div className="space-y-0.5"><p className="text-muted-foreground text-xs">التصنيف</p><Badge variant="outline">{selectedWO.category}</Badge></div>
                        <div className="space-y-0.5"><p className="text-muted-foreground text-xs">المُسنَد إليه</p><p className="font-medium">{selectedWO.assignedTo}</p></div>
                        <div className="space-y-0.5"><p className="text-muted-foreground text-xs">الفريق</p><p className="font-medium">{selectedWO.team}</p></div>
                        <div className="space-y-0.5"><p className="text-muted-foreground text-xs">المرفق</p><p className="font-medium">{selectedWO.facility}</p></div>
                        <div className="space-y-0.5"><p className="text-muted-foreground text-xs">الموقع</p><p className="font-medium">{selectedWO.location}</p></div>
                        <div className="space-y-0.5"><p className="text-muted-foreground text-xs">تاريخ الإنشاء</p><p className="font-medium">{formatDateTime(selectedWO.createdAt)}</p></div>
                        <div className="space-y-0.5"><p className="text-muted-foreground text-xs">تاريخ البدء</p><p className="font-medium">{selectedWO.startedAt ? formatDateTime(selectedWO.startedAt) : "لم يبدأ"}</p></div>
                        <div className="space-y-0.5"><p className="text-muted-foreground text-xs">تاريخ الإكمال</p><p className="font-medium">{selectedWO.completedAt ? formatDateTime(selectedWO.completedAt) : "—"}</p></div>
                        <div className="space-y-0.5"><p className="text-muted-foreground text-xs">البلاغ المرتبط</p><p className="font-mono font-medium text-primary">{selectedWO.ticketId || "—"}</p></div>
                      </div>
                      {selectedWO.beforeNotes && <p className="text-xs bg-muted/30 p-2 rounded-lg"><strong>ملاحظات قبل:</strong> {selectedWO.beforeNotes}</p>}
                      {selectedWO.afterNotes && <p className="text-xs bg-success/10 p-2 rounded-lg"><strong>ملاحظات بعد:</strong> {selectedWO.afterNotes}</p>}
                      {selectedWO.testResult && <p className="text-xs bg-info/10 p-2 rounded-lg"><strong>نتيجة الاختبار:</strong> {selectedWO.testResult}</p>}
                    </TabsContent>

                    <TabsContent value="safety" className="space-y-3">
                      <h4 className="font-bold text-sm">فحوصات السلامة الطارئة</h4>
                      <div className="space-y-2 border border-destructive/20 rounded-xl p-4">
                        {selectedWO.safetyChecks.map((check, i) => (
                          <div key={i} className={cn("flex items-center gap-3 p-2.5 rounded-lg transition-colors", check.checked ? "bg-success/5" : "hover:bg-destructive/5")}>
                            <Checkbox checked={check.checked} onCheckedChange={() => toggleSafetyCheck(selectedWO.id, i)} />
                            <span className={cn("text-sm", check.checked && "line-through text-muted-foreground")}>{check.item}</span>
                          </div>
                        ))}
                        {selectedWO.safetyChecks.length === 0 && <p className="text-sm text-muted-foreground text-center py-4">لا توجد فحوصات سلامة</p>}
                      </div>
                      {selectedWO.safetyChecks.length > 0 && <Progress value={(safetyCompleted / selectedWO.safetyChecks.length) * 100} className="h-3" />}
                    </TabsContent>

                    <TabsContent value="materials" className="space-y-3">
                      <h4 className="font-bold text-sm">المواد المستخدمة</h4>
                      {selectedWO.materialsUsed.length > 0 ? (
                        <Table>
                          <TableHeader>
                            <TableRow>
                              <TableHead className="text-right">المادة</TableHead>
                              <TableHead className="text-right">الكمية</TableHead>
                              <TableHead className="text-right">التكلفة</TableHead>
                            </TableRow>
                          </TableHeader>
                          <TableBody>
                            {selectedWO.materialsUsed.map((m, i) => (
                              <TableRow key={i}>
                                <TableCell>{m.name}</TableCell>
                                <TableCell>{m.qty}</TableCell>
                                <TableCell>{formatCurrencySAR(m.cost)}</TableCell>
                              </TableRow>
                            ))}
                            <TableRow className="font-bold">
                              <TableCell colSpan={2}>الإجمالي</TableCell>
                              <TableCell>{formatCurrencySAR(selectedWO.materialsUsed.reduce((s, m) => s + m.cost, 0))}</TableCell>
                            </TableRow>
                          </TableBody>
                        </Table>
                      ) : (
                        <p className="text-center py-6 text-muted-foreground">لم تُسجَّل مواد مستخدمة</p>
                      )}
                    </TabsContent>

                    <TabsContent value="rca" className="space-y-3">
                      <h4 className="font-bold text-sm flex items-center gap-2"><AlertCircle className="h-4 w-4 text-destructive" /> تحليل السبب الجذري</h4>
                      <form onSubmit={e => {
                        e.preventDefault()
                        const fd = new FormData(e.currentTarget)
                        setOrders(prev => prev.map(w => w.id === selectedWO.id ? { ...w, rootCause: fd.get("rootCause") as string, correctiveAction: fd.get("correctiveAction") as string } : w))
                        setSelectedWO(prev => prev ? { ...prev, rootCause: fd.get("rootCause") as string, correctiveAction: fd.get("correctiveAction") as string } : null)
                        toast.success("تم حفظ تحليل السبب الجذري")
                      }} className="space-y-3">
                        <div className="space-y-2"><Label>السبب الجذري</Label><Textarea name="rootCause" defaultValue={selectedWO.rootCause || ""} placeholder="ما السبب الرئيسي للحالة الطارئة؟" /></div>
                        <div className="space-y-2"><Label>الإجراء التصحيحي والوقائي</Label><Textarea name="correctiveAction" defaultValue={selectedWO.correctiveAction || ""} placeholder="ما الإجراءات لمنع التكرار؟" /></div>
                        <Button type="submit" size="sm" variant="destructive">حفظ التحليل</Button>
                      </form>
                    </TabsContent>
                  </Tabs>

                  {/* أزرار الإجراءات */}
                  <div className="flex gap-2 pt-2 flex-wrap">
                    {selectedWO.status !== "مغلق" && (
                      <Button className="bg-destructive text-destructive-foreground hover:bg-destructive/90 flex-1" onClick={() => advanceWO(selectedWO.id)}>
                        <ChevronLeft className="h-4 w-4 ml-1" /> تقديم إلى: {EM_STAGES[stageIdx + 1] || ""}
                      </Button>
                    )}
                    {stageIdx > 0 && selectedWO.status !== "مغلق" && (
                      <Button variant="outline" onClick={() => revertWO(selectedWO.id)}>
                        <ChevronRight className="h-4 w-4 ml-1" /> إرجاع إلى: {EM_STAGES[stageIdx - 1]}
                      </Button>
                    )}
                  </div>
                </>
              )
            })()}
          </DialogContent>
        </Dialog>

        {/* نموذج بلاغ طوارئ جديد */}
        <Dialog open={showNewOrder} onOpenChange={setShowNewOrder}>
          <DialogContent className="max-w-lg" dir="rtl">
            <DialogHeader>
              <DialogTitle className="flex items-center gap-2 text-destructive">
                <Siren className="h-5 w-5" /> بلاغ طوارئ جديد
              </DialogTitle>
            </DialogHeader>
            <form onSubmit={e => {
              e.preventDefault()
              const fd = new FormData(e.currentTarget)
              const newWO: WorkOrder = {
                id: `EM-${String(orders.length + 10).padStart(3, "0")}`,
                ticketId: "",
                title: fd.get("title") as string,
                description: fd.get("description") as string,
                type: "طارئة",
                category: fd.get("category") as any,
                priority: "P1",
                status: "مفتوح",
                facility: fd.get("facility") as string,
                location: fd.get("location") as string,
                slaLevel: "طوارئ",
                slaResponseTime: 0.5,
                slaResolutionTime: 2,
                assignedTo: fd.get("assignedTo") as string || "فريق الطوارئ",
                team: "فريق الطوارئ",
                createdAt: new Date().toISOString(),
                estimatedCost: parseInt(fd.get("cost") as string) || 0,
                actualCost: 0,
                materialsUsed: [],
                safetyChecks: [
                  { item: "تم عزل مصدر الخطر", checked: false },
                  { item: "تم إخلاء المنطقة المحيطة", checked: false },
                  { item: "تم إبلاغ فريق الطوارئ", checked: false },
                  { item: "تم وضع لافتات تحذيرية", checked: false },
                ],
                isRepeatFailure: false,
                repeatCount: 0,
              }
              setOrders(prev => [newWO, ...prev])
              setShowNewOrder(false)
              toast.error("⚠ تم فتح بلاغ طوارئ جديد!", { description: `${newWO.id} — ${newWO.title}` })
            }} className="space-y-4">
              <div className="p-3 bg-destructive/10 border border-destructive/30 rounded-lg text-xs text-destructive">
                <strong>تنبيه:</strong> بلاغات الطوارئ تُفعّل بروتوكول الاستجابة الفورية. SLA الاستجابة: 30 دقيقة.
              </div>
              <div className="space-y-2"><Label>وصف الحالة الطارئة</Label><Input name="title" required placeholder="مثال: انقطاع كهرباء كامل في المبنى" /></div>
              <div className="space-y-2"><Label>التفاصيل</Label><Textarea name="description" required placeholder="وصف الوضع الحالي والمخاطر المحتملة..." /></div>
              <div className="grid grid-cols-2 gap-3">
                <div className="space-y-2">
                  <Label>التصنيف</Label>
                  <Select name="category" defaultValue="كهرباء">
                    <SelectTrigger><SelectValue /></SelectTrigger>
                    <SelectContent>{categoryOptions.map(c => <SelectItem key={c} value={c}>{c}</SelectItem>)}</SelectContent>
                  </Select>
                </div>
                <div className="space-y-2"><Label>المرفق</Label><Input name="facility" required placeholder="اسم المبنى" /></div>
              </div>
              <div className="grid grid-cols-2 gap-3">
                <div className="space-y-2"><Label>الموقع</Label><Input name="location" required placeholder="الموقع الدقيق" /></div>
                <div className="space-y-2"><Label>المُسنَد إليه</Label><Input name="assignedTo" placeholder="فريق الطوارئ" /></div>
              </div>
              <div className="space-y-2"><Label>التكلفة المقدرة (ر.س)</Label><Input name="cost" type="number" defaultValue={0} min={0} /></div>
              <Button type="submit" className="w-full bg-destructive text-destructive-foreground hover:bg-destructive/90">
                <Siren className="h-4 w-4 ml-1" /> فتح بلاغ طوارئ
              </Button>
            </form>
          </DialogContent>
        </Dialog>

        {/* حوار المرفقات */}
        <AttachmentDialog
          open={!!attachmentTarget}
          onOpenChange={() => setAttachmentTarget(null)}
          recordId={attachmentTarget?.id || ""}
          recordLabel={attachmentTarget ? `حالة طوارئ ${attachmentTarget.id}` : ""}
          attachments={emAttachments[attachmentTarget?.id || ""] || []}
          onAttachmentsChange={(atts) => {
            if (attachmentTarget) setEmAttachments(prev => ({ ...prev, [attachmentTarget.id]: atts }))
          }}
        />

        <PageAIAnalysisPanel title="تحليلات الصيانة الطارئة" actions={aiActions} buildContext={buildContext} />

      </div>
      </Layout>
  )
}