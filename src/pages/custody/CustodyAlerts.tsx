import React, { useState, useMemo, useCallback } from "react"
import { motion } from "framer-motion"
import { Layout } from "@/components/Layout"
import { Button } from "@/components/ui/button"
import { Input } from "@/components/ui/input"
import { Select, SelectContent, SelectItem, SelectTrigger, SelectValue } from "@/components/ui/select"
import { Bell, Search, Download, CheckCircle, ArrowUpRight, Printer, Trash2, AlertTriangle, BarChart3, TrendingUp} from "lucide-react"
import { CustodyAlert, formatDate } from "@/utils/custodyHelpers"
import { useCustodyAlerts } from "@/hooks/useCustodyData"
import { toast } from "@/components/ui/sonner"
import { CustodyAIPanel } from "@/components/custody/CustodyAIPanel"
import { AlertsKPICards } from "@/components/custody/alerts/AlertsKPICards"
import { AlertsCharts } from "@/components/custody/alerts/AlertsCharts"
import { AlertsTable } from "@/components/custody/alerts/AlertsTable"
import { AlertDetailSheet } from "@/components/custody/alerts/AlertDetailSheet"
import { ConfirmDialog } from "@/components/ConfirmDialog"
import { PageAIAnalysisPanel, type AIQuickAction } from "@/components/fixed-assets/PageAIAnalysisPanel"

const container = { hidden: {}, visible: { transition: { staggerChildren: 0.05 } } }
const item = { hidden: { opacity: 0, y: 15 }, visible: { opacity: 1, y: 0, transition: { type: "spring" as const, stiffness: 200 } } }

export default function CustodyAlerts() {
  const { data: dbAlerts = [] } = useCustodyAlerts()
  const [alerts, setAlerts] = useState<any[]>([])
  React.useEffect(() => { if (dbAlerts.length > 0) setAlerts(dbAlerts) }, [dbAlerts])
  const [search, setSearch] = useState("")
  const [severityFilter, setSeverityFilter] = useState("all")
  const [typeFilter, setTypeFilter] = useState("all")
  const [statusFilter, setStatusFilter] = useState("all")
  const [detailAlert, setDetailAlert] = useState<CustodyAlert | null>(null)
  const [selectedIds, setSelectedIds] = useState<string[]>([])
  const [confirmDelete, setConfirmDelete] = useState(false)

  // Memoized filtered alerts
  const filtered = useMemo(() => {
    return alerts.filter(a => {
      const matchSearch = !search || 
        a.assetName.includes(search) || 
        a.employeeName.includes(search) || 
        a.message.includes(search)
      const matchSeverity = severityFilter === "all" || a.severity === severityFilter
      const matchType = typeFilter === "all" || a.type === typeFilter
      const matchStatus = statusFilter === "all" || 
        (statusFilter === "unread" ? !a.acknowledged : 
         statusFilter === "read" ? a.acknowledged :
         statusFilter === "escalated" ? a.escalated :
         statusFilter === "action" ? a.actionTaken : true)
      return matchSearch && matchSeverity && matchType && matchStatus
    })
  }, [alerts, search, severityFilter, typeFilter, statusFilter])

  const types = useMemo(() => [...new Set(alerts.map(a => a.type))], [alerts])
  const unack = useMemo(() => alerts.filter(a => !a.acknowledged), [alerts])

  // Calculate average response time (mock calculation based on acknowledged alerts)
  const avgResponseMinutes = useMemo(() => {
    const acknowledgedAlerts = alerts.filter(a => a.acknowledged)
    if (acknowledgedAlerts.length === 0) return 0
    // Mock: assume average of 45 minutes for demo
    return 45
  }, [alerts])

  // Actions
  const markRead = useCallback((id: string) => {
    setAlerts(prev => prev.map(a => a.id === id ? { ...a, acknowledged: true } : a))
    toast.success("تم تعليم التنبيه كمقروء")
  }, [])

  const markAllRead = useCallback(() => {
    const targetIds = selectedIds.length > 0 ? selectedIds : unack.map(a => a.id)
    setAlerts(prev => prev.map(a => targetIds.includes(a.id) ? { ...a, acknowledged: true } : a))
    toast.success(`تم تعليم ${targetIds.length} تنبيه كمقروء`)
    setSelectedIds([])
  }, [selectedIds, unack])

  const escalateAlert = useCallback((id: string, level?: string) => {
    const targetLevel = level || "مدير القسم"
    setAlerts(prev => prev.map(a => 
      a.id === id ? { ...a, escalated: true, escalatedTo: targetLevel } : a
    ))
    toast.warning(`تم تصعيد التنبيه إلى ${targetLevel}`)
  }, [])

  const bulkEscalate = useCallback(() => {
    if (selectedIds.length === 0) {
      toast.error("يرجى تحديد تنبيهات للتصعيد")
      return
    }
    setAlerts(prev => prev.map(a => 
      selectedIds.includes(a.id) && !a.escalated 
        ? { ...a, escalated: true, escalatedTo: "مدير القسم" } 
        : a
    ))
    toast.warning(`تم تصعيد ${selectedIds.length} تنبيه`)
    setSelectedIds([])
  }, [selectedIds])

  const takeAction = useCallback((id: string, action: string) => {
    setAlerts(prev => prev.map(a => 
      a.id === id ? { ...a, acknowledged: true, actionTaken: action } : a
    ))
    toast.success(`تم تسجيل الإجراء: ${action}`)
    if (detailAlert?.id === id) {
      setDetailAlert(prev => prev ? { ...prev, acknowledged: true, actionTaken: action } : null)
    }
  }, [detailAlert])

  const dismissAlert = useCallback((id: string) => {
    setAlerts(prev => prev.filter(a => a.id !== id))
    toast.success("تم حذف التنبيه")
    setDetailAlert(null)
  }, [])

  const bulkDelete = useCallback(() => {
    if (selectedIds.length === 0) {
      toast.error("يرجى تحديد تنبيهات للحذف")
      return
    }
    setAlerts(prev => prev.filter(a => !selectedIds.includes(a.id)))
    toast.success(`تم حذف ${selectedIds.length} تنبيه`)
    setSelectedIds([])
    setConfirmDelete(false)
  }, [selectedIds])

  // Selection handlers
  const handleSelectAll = useCallback((checked: boolean) => {
    setSelectedIds(checked ? filtered.map(a => a.id) : [])
  }, [filtered])

  const handleSelectOne = useCallback((id: string, checked: boolean) => {
    setSelectedIds(prev => checked ? [...prev, id] : prev.filter(i => i !== id))
  }, [])

  // Export
  const exportCSV = useCallback(() => {
    const headers = "الرقم,النوع,الأصل,الموظف,الرسالة,الاستحقاق,الخطورة,مقروء,مُصعّد,الإجراء\n"
    const rows = filtered.map(a => 
      `${a.id},${a.type},${a.assetName},${a.employeeName},"${a.message}",${formatDate(a.dueDate)},${a.severity},${a.acknowledged ? "نعم" : "لا"},${a.escalated ? "نعم" : "لا"},"${a.actionTaken || ""}"`
    ).join("\n")
    const blob = new Blob(["\ufeff" + headers + rows], { type: "text/csv;charset=utf-8;" })
    const link = document.createElement("a")
    link.href = URL.createObjectURL(blob)
    link.download = `custody_alerts_${new Date().toISOString().split("T")[0]}.csv`
    link.click()
    toast.success("تم تصدير البيانات")
  }, [filtered])

  // Print
  const handlePrint = useCallback(() => {
    const printContent = `
      <!DOCTYPE html>
      <html dir="rtl" lang="ar">
      <head>
        <meta charset="UTF-8">
        <title>تقرير تنبيهات العُهد</title>
        <style>
          body { font-family: 'Segoe UI', Tahoma, sans-serif; padding: 20px; direction: rtl; }
          h1 { color: #1a365d; border-bottom: 2px solid #3182ce; padding-bottom: 10px; }
          .stats { display: flex; gap: 20px; margin: 20px 0; flex-wrap: wrap; }
          .stat { background: #f7fafc; padding: 15px; border-radius: 8px; min-width: 120px; }
          .stat-value { font-size: 24px; font-weight: bold; color: #2d3748; }
          .stat-label { font-size: 12px; color: #718096; }
          table { width: 100%; border-collapse: collapse; margin-top: 20px; }
          th, td { border: 1px solid #e2e8f0; padding: 10px; text-align: right; }
          th { background: #edf2f7; font-weight: 600; }
          .badge { display: inline-block; padding: 2px 8px; border-radius: 4px; font-size: 11px; }
          .high { background: #fed7d7; color: #c53030; }
          .medium { background: #fefcbf; color: #d69e2e; }
          .low { background: #e2e8f0; color: #4a5568; }
          .footer { margin-top: 30px; font-size: 11px; color: #718096; text-align: center; }
        </style>
      </head>
      <body>
        <h1>📋 تقرير تنبيهات العُهد</h1>
        <p>تاريخ التقرير: ${new Date().toLocaleDateString("ar-SA")}</p>
        <div class="stats">
          <div class="stat"><div class="stat-value">${alerts.length}</div><div class="stat-label">إجمالي التنبيهات</div></div>
          <div class="stat"><div class="stat-value">${unack.length}</div><div class="stat-label">غير مقروءة</div></div>
          <div class="stat"><div class="stat-value">${alerts.filter(a => a.severity === "عالي").length}</div><div class="stat-label">عالية الخطورة</div></div>
          <div class="stat"><div class="stat-value">${alerts.filter(a => a.escalated).length}</div><div class="stat-label">مُصعّدة</div></div>
        </div>
        <table>
          <thead>
            <tr>
              <th>الرقم</th><th>النوع</th><th>الأصل</th><th>الموظف</th><th>الخطورة</th><th>الحالة</th><th>الاستحقاق</th>
            </tr>
          </thead>
          <tbody>
            ${filtered.map(a => `
              <tr>
                <td>${a.id}</td>
                <td>${a.type}</td>
                <td>${a.assetName}</td>
                <td>${a.employeeName}</td>
                <td><span class="badge ${a.severity === "عالي" ? "high" : a.severity === "متوسط" ? "medium" : "low"}">${a.severity}</span></td>
                <td>${a.acknowledged ? "✅ مقروء" : "⏳ جديد"}${a.escalated ? " 🔺" : ""}</td>
                <td>${formatDate(a.dueDate)}</td>
              </tr>
            `).join("")}
          </tbody>
        </table>
        <div class="footer">
          <p>تم إنشاء التقرير بواسطة نظام إدارة الأصول — ${new Date().toLocaleString("ar-SA")}</p>
        </div>
      </body>
      </html>
    `
    const printWindow = window.open("", "_blank")
    if (printWindow) {
      printWindow.document.write(printContent)
      printWindow.document.close()
      printWindow.print()
    }
  }, [alerts, filtered, unack])

  // AI Context
  const aiContext = useMemo(() => {
    const highCount = alerts.filter(a => a.severity === "عالي").length
    const overdueCount = alerts.filter(a => !a.acknowledged && new Date(a.dueDate).getTime() < Date.now()).length
    return `تنبيهات العُهد: إجمالي ${alerts.length}, غير مقروءة ${unack.length}, عالية الخطورة ${highCount}, متأخرة ${overdueCount}, مصعّدة ${alerts.filter(a => a.escalated).length}. أنواع التنبيهات: ${types.join(", ")}.`
  }, [alerts, unack, types])

  const aiActions: AIQuickAction[] = [
    { id: "overview", label: "تحليل العهد", icon: TrendingUp, color: "text-blue-500", bgColor: "bg-blue-500/10", prompt: "قدم تحليلاً شاملاً لحالة العهد والتوزيع" },
    { id: "tracking", label: "تتبع الحركة", icon: BarChart3, color: "text-emerald-500", bgColor: "bg-emerald-500/10", prompt: "حلل حركة العهد والتسليم والإرجاع" },
    { id: "alerts", label: "تنبيهات ذكية", icon: AlertTriangle, color: "text-amber-500", bgColor: "bg-amber-500/10", prompt: "حدد العهد المتأخرة والمشكلات المحتملة" },
  ]
  const buildContext = (actionId: string) => `الصفحة: تحليلات تنبيهات العهد`



  return (
    <Layout title="تنبيهات العُهد" subtitle="تنبيهات ذكية مع تصعيد تلقائي ومتابعة الإجراءات">
      <motion.div className="space-y-5" variants={container} initial="hidden" animate="visible">
        {/* KPI Cards */}
        <AlertsKPICards alerts={alerts} avgResponseMinutes={avgResponseMinutes} />

        {/* Charts */}
        <AlertsCharts alerts={alerts} />

        {/* Toolbar */}
        <motion.div variants={item} className="flex flex-wrap gap-3 items-center justify-between">
          <div className="flex flex-wrap gap-2 items-center flex-1">
            <div className="relative max-w-xs flex-1 min-w-[180px]">
              <Search className="absolute right-3 top-1/2 -translate-y-1/2 h-4 w-4 text-muted-foreground" />
              <Input 
                placeholder="بحث بالأصل أو الموظف..." 
                value={search} 
                onChange={e => setSearch(e.target.value)} 
                className="pr-9" 
              />
            </div>
            <Select value={severityFilter} onValueChange={setSeverityFilter}>
              <SelectTrigger className="w-[110px]"><SelectValue placeholder="الخطورة" /></SelectTrigger>
              <SelectContent>
                <SelectItem value="all">كل الخطورة</SelectItem>
                <SelectItem value="عالي">عالي</SelectItem>
                <SelectItem value="متوسط">متوسط</SelectItem>
                <SelectItem value="منخفض">منخفض</SelectItem>
              </SelectContent>
            </Select>
            <Select value={typeFilter} onValueChange={setTypeFilter}>
              <SelectTrigger className="w-[150px]"><SelectValue placeholder="النوع" /></SelectTrigger>
              <SelectContent>
                <SelectItem value="all">كل الأنواع</SelectItem>
                {types.map(t => <SelectItem key={t} value={t}>{t}</SelectItem>)}
              </SelectContent>
            </Select>
            <Select value={statusFilter} onValueChange={setStatusFilter}>
              <SelectTrigger className="w-[130px]"><SelectValue placeholder="الحالة" /></SelectTrigger>
              <SelectContent>
                <SelectItem value="all">كل الحالات</SelectItem>
                <SelectItem value="unread">غير مقروءة</SelectItem>
                <SelectItem value="read">مقروءة</SelectItem>
                <SelectItem value="escalated">مُصعّدة</SelectItem>
                <SelectItem value="action">بها إجراء</SelectItem>
              </SelectContent>
            </Select>
          </div>
          <div className="flex gap-2 flex-wrap">
            {selectedIds.length > 0 && (
              <>
                <Button variant="outline" size="sm" onClick={markAllRead} className="gap-1.5">
                  <CheckCircle className="h-3.5 w-3.5" />
                  قراءة ({selectedIds.length})
                </Button>
                <Button variant="outline" size="sm" onClick={bulkEscalate} className="gap-1.5">
                  <ArrowUpRight className="h-3.5 w-3.5" />
                  تصعيد ({selectedIds.length})
                </Button>
                <Button variant="destructive" size="sm" onClick={() => setConfirmDelete(true)} className="gap-1.5">
                  <Trash2 className="h-3.5 w-3.5" />
                  حذف ({selectedIds.length})
                </Button>
              </>
            )}
            <Button variant="outline" size="sm" onClick={handlePrint} className="gap-1.5">
              <Printer className="h-3.5 w-3.5" />
              طباعة
            </Button>
            <Button variant="outline" size="sm" onClick={exportCSV} className="gap-1.5">
              <Download className="h-3.5 w-3.5" />
              تصدير
            </Button>
            {unack.length > 0 && selectedIds.length === 0 && (
              <Button variant="outline" size="sm" onClick={markAllRead} className="gap-1.5">
                <CheckCircle className="h-3.5 w-3.5" />
                تعليم الكل مقروء
              </Button>
            )}
          </div>
        </motion.div>

        {/* Alerts Table */}
        <AlertsTable
          alerts={filtered}
          selectedIds={selectedIds}
          onSelectAll={handleSelectAll}
          onSelectOne={handleSelectOne}
          onViewDetail={setDetailAlert}
          onMarkRead={markRead}
          onEscalate={(id) => escalateAlert(id)}
        />
      </motion.div>

      {/* Detail Sheet */}
      <AlertDetailSheet
        alert={detailAlert}
        onClose={() => setDetailAlert(null)}
        onMarkRead={(id) => {
          markRead(id)
          setDetailAlert(prev => prev ? { ...prev, acknowledged: true } : null)
        }}
        onEscalate={(id, level) => {
          escalateAlert(id, level)
          setDetailAlert(prev => prev ? { ...prev, escalated: true, escalatedTo: level } : null)
        }}
        onTakeAction={(id, action) => takeAction(id, action)}
        onDismiss={dismissAlert}
      />

      {/* Confirm Delete Dialog */}
      <ConfirmDialog
        open={confirmDelete}
        onOpenChange={setConfirmDelete}
        title="حذف التنبيهات المحددة"
        description={`هل أنت متأكد من حذف ${selectedIds.length} تنبيه؟ لا يمكن التراجع عن هذا الإجراء.`}
        onConfirm={bulkDelete}
        variant="danger"
      />

      {/* AI Panel */}
      <CustodyAIPanel context={aiContext} />
        <PageAIAnalysisPanel title="تحليلات تنبيهات العهد" actions={aiActions} buildContext={buildContext} />
      </Layout>
  )
}
