// cache-bust
import { useState, useMemo } from "react"
import { Layout } from "@/components/Layout"
import { Card, CardContent } from "@/components/ui/card"
import { Button } from "@/components/ui/button"
import { Input } from "@/components/ui/input"
import { Badge } from "@/components/ui/badge"
import { Table, TableBody, TableCell, TableHead, TableHeader, TableRow } from "@/components/ui/table"
import { Sheet, SheetContent, SheetHeader, SheetTitle } from "@/components/ui/sheet"
import { Tabs, TabsList, TabsTrigger } from "@/components/ui/tabs"
import { Select, SelectContent, SelectItem, SelectTrigger, SelectValue } from "@/components/ui/select"
import { Progress } from "@/components/ui/progress"
import { WorkflowMapButton, type WorkflowStage } from "@/components/WorkflowMapButton"
import {
  Plus, Search, CalendarDays, Eye, Trash2, Edit, Bot, Shield, CheckCircle, Clock,
  Building2, Printer, Download, Wrench, Play, FileText, ClipboardList, BarChart3,
  Link2, ExternalLink, Cpu, AlertTriangle, Loader2, Lightbulb, TrendingUp} from "lucide-react"
import {
  useITMaintenancePlans, useCreateITMaintenancePlan, useUpdateITMaintenancePlan,
  useDeleteITMaintenancePlan, useITMaintenanceOperations, useCreateITMaintenanceOperation,
  type ITMaintenancePlan, type ITMaintenanceOperation
} from "@/hooks/useITMaintenanceData"
import ReactMarkdown from "react-markdown"
import { supabase } from "@/integrations/supabase/client"
import { AnnualMaintenancePlanForm } from "@/components/it/AnnualMaintenancePlanForm"
import { useNavigate } from "react-router-dom"
import { toast } from "@/components/ui/sonner"
import { ConfirmDialog } from "@/components/ConfirmDialog"
import { StatCard } from "@/components/StatCard"
const priorityConfig: Record<string, { label: string; color: string }> = {
  "حرجة": { label: "🔴 حرجة", color: "bg-destructive/10 text-destructive border-destructive/30" },
  "عالية": { label: "🟠 عالية", color: "bg-warning/10 text-warning-foreground border-warning/30" },
  "متوسطة": { label: "🟡 متوسطة", color: "bg-accent/20 text-accent-foreground border-accent/30" },
  "منخفضة": { label: "🟢 منخفضة", color: "bg-success/10 text-success border-success/30" },
}

const statusConfig: Record<string, { label: string; color: string }> = {
  "نشطة": { label: "نشطة", color: "bg-success/10 text-success border-success/30" },
  "متوقفة": { label: "متوقفة", color: "bg-destructive/10 text-destructive border-destructive/30" },
  "مسودة": { label: "مسودة", color: "bg-muted text-muted-foreground border-border" },
}

const MONTHS = [
  { num: 1, label: "١" }, { num: 2, label: "٢" }, { num: 3, label: "٣" },
  { num: 4, label: "٤" }, { num: 5, label: "٥" }, { num: 6, label: "٦" },
  { num: 7, label: "٧" }, { num: 8, label: "٨" }, { num: 9, label: "٩" },
  { num: 10, label: "١٠" }, { num: 11, label: "١١" }, { num: 12, label: "١٢" },
]

const workflowStages: WorkflowStage[] = [
  { key: "draft", label: "إعداد الخطة", responsible: "مسؤول الصيانة", icon: ClipboardList, desc: "إنشاء وتعبئة بيانات الخطة السنوية" },
  { key: "review", label: "المراجعة والاعتماد", responsible: "رئيس الوحدة", icon: FileText, desc: "مراجعة واعتماد الخطة" },
  { key: "activate", label: "تفعيل الخطة", responsible: "النظام", icon: Play, desc: "تفعيل الخطة وبدء الجدولة" },
  { key: "execute", label: "تنفيذ العمليات", responsible: "الفنيون", icon: Wrench, desc: "تنفيذ عمليات الصيانة حسب الجدول" },
  { key: "monitor", label: "المتابعة والتقييم", responsible: "مسؤول الصيانة", icon: BarChart3, desc: "متابعة نسب الإنجاز والتقييم" },
  { key: "close", label: "إقفال الخطة", responsible: "النظام", icon: CheckCircle, desc: "إقفال الخطة بعد اكتمال جميع العمليات" },
]

function buildOptions(values: Array<string | null | undefined>) {
  return Array.from(new Set(values.filter(Boolean) as string[]))
}

function getLinkedOps(operations: ITMaintenanceOperation[], planId: string) {
  return operations.filter(op => op.planId === planId)
}

function calcPlanProgress(plan: ITMaintenancePlan, linkedOps: ITMaintenanceOperation[]) {
  const totalScheduled = (plan.devices || []).reduce((s, d) => s + (d.months?.length || 0), 0)


  if (totalScheduled === 0) return 0
  const completedOps = linkedOps.filter(op => op.status === "مكتملة").length
  return Math.min(100, Math.round((completedOps / totalScheduled) * 100))
}

export default function ITMaintenancePlans() {
  const { data: plans = [], isLoading } = useITMaintenancePlans()
  const { data: operations = [] } = useITMaintenanceOperations()
  const createPlan = useCreateITMaintenancePlan()
  const updatePlan = useUpdateITMaintenancePlan()
  const deletePlan = useDeleteITMaintenancePlan()
  const navigate = useNavigate()

  const currentYear = new Date().getFullYear().toString()
  const [search, setSearch] = useState("")
  const [filterStatus, setFilterStatus] = useState("الكل")
  const [filterYear, setFilterYear] = useState(currentYear)
  const [filterDepartment, setFilterDepartment] = useState("الكل")
  const [filterLocation, setFilterLocation] = useState("الكل")
  const [filterCategory, setFilterCategory] = useState("الكل")
  const [filterFrequency, setFilterFrequency] = useState("الكل")
  const [showForm, setShowForm] = useState(false)
  const [editPlan, setEditPlan] = useState<ITMaintenancePlan | null>(null)
  const [detailPlan, setDetailPlan] = useState<ITMaintenancePlan | null>(null)
  const [deleteId, setDeleteId] = useState<string | null>(null)
  const [aiLoading, setAiLoading] = useState(false)
  const [aiResult, setAiResult] = useState("")
  const [showAiSheet, setShowAiSheet] = useState(false)

  const yearOptions = useMemo(() => {
    const years = new Set(plans.map(p => p.year).filter(Boolean) as string[])
    years.add(currentYear)
    return Array.from(years).sort((a, b) => Number(b) - Number(a))
  }, [plans, currentYear])

  const departmentOptions = useMemo(() => buildOptions(plans.map(p => p.department)), [plans])
  const locationOptions = useMemo(() => buildOptions(plans.map(p => p.location)), [plans])
  const categoryOptions = useMemo(() => buildOptions(plans.map(p => p.deviceCategory)), [plans])
  const frequencyOptions = useMemo(() => buildOptions(plans.map(p => p.frequency)), [plans])

  const baseFiltered = useMemo(() => {
    return plans.filter(p => {
      const matchSearch = !search || p.title.includes(search) || p.planNumber.includes(search) ||
        (p.department || "").includes(search) || (p.location || "").includes(search)
      const matchYear = filterYear === "الكل" || p.year === filterYear
      const matchDepartment = filterDepartment === "الكل" || p.department === filterDepartment
      const matchLocation = filterLocation === "الكل" || p.location === filterLocation
      const matchCategory = filterCategory === "الكل" || p.deviceCategory === filterCategory
      const matchFrequency = filterFrequency === "الكل" || p.frequency === filterFrequency
      return matchSearch && matchYear && matchDepartment && matchLocation && matchCategory && matchFrequency
    })
  }, [plans, search, filterYear, filterDepartment, filterLocation, filterCategory, filterFrequency])

  const filtered = useMemo(() => {
    return baseFiltered.filter(p => filterStatus === "الكل" || p.status === filterStatus)
  }, [baseFiltered, filterStatus])

  const statusCounts = useMemo(() => ({
    all: baseFiltered.length,
    active: baseFiltered.filter(p => p.status === "نشطة").length,
    stopped: baseFiltered.filter(p => p.status === "متوقفة").length,
    draft: baseFiltered.filter(p => p.status === "مسودة").length,
  }), [baseFiltered])

  const stats = useMemo(() => {
    const totalDevices = baseFiltered.reduce((sum, p) => sum + (p.devices?.length || 0), 0)
    const totalScheduled = baseFiltered.reduce((sum, p) =>
      sum + (p.devices || []).reduce((s, d) => s + (d.months?.length || 0), 0), 0)
    const linkedOpsAll = baseFiltered.flatMap(p => getLinkedOps(operations, p.id))
    const completedOps = linkedOpsAll.filter(op => op.status === "مكتملة").length
    const overallProgress = totalScheduled > 0 ? Math.round((completedOps / totalScheduled) * 100) : 0
    const overdueCount = baseFiltered.filter(p => {
      const currentMonth = new Date().getMonth() + 1
      const linkedOps = getLinkedOps(operations, p.id)
      const completedMonths = new Set(linkedOps.filter(o => o.status === "مكتملة")
        .map(o => o.maintenanceDate ? new Date(o.maintenanceDate).getMonth() + 1 : null).filter(Boolean))


      return (p.devices || []).some(d => (d.months || []).some(m => m < currentMonth && !completedMonths.has(m)))
    }).length

    return {
      total: baseFiltered.length,
      active: baseFiltered.filter(p => p.status === "نشطة").length,
      totalDevices,
      totalOps: linkedOpsAll.length,
      completedOps,
      overallProgress,
      overdueCount,
      stopped: baseFiltered.filter(p => p.status === "متوقفة").length,
    }
  }, [baseFiltered, operations])

  const resetAllFilters = () => {
    setSearch(""); setFilterStatus("الكل"); setFilterYear(currentYear)
    setFilterDepartment("الكل"); setFilterLocation("الكل"); setFilterCategory("الكل"); setFilterFrequency("الكل")
  }

  const openEdit = (plan: ITMaintenancePlan) => { setEditPlan(plan); setShowForm(true) }

  const handleSubmit = (payload: Record<string, unknown>) => {
    if (editPlan) {
      updatePlan.mutate({ id: editPlan.id, ...payload })
    } else {
      createPlan.mutate(payload)
    }
  }

  const handleCreateOpFromPlan = (plan: ITMaintenancePlan, device?: { deviceName: string; serialNumber: string; deviceCode: string }) => {
    const params = new URLSearchParams({
      planId: plan.id,
      planTitle: plan.title,
      deviceCategory: plan.deviceCategory,
      priority: plan.priority,
      assignedTo: plan.assignedTo || "",
      ...(device ? { deviceName: device.deviceName, serialNumber: device.serialNumber } : {}),
    })
    navigate(`/it/equipment/maintenance/operations?newFromPlan=${params.toString()}`)
  }

  // ─── Auto-generate all pending maintenance operations from plan schedule ───
  const [generatingOps, setGeneratingOps] = useState(false)
  const handleAutoGenerateOps = async (plan: ITMaintenancePlan) => {
    if (plan.status !== "نشطة") { toast.error("يجب تفعيل الخطة أولاً"); return }
    const devices = plan.devices || []
    if (devices.length === 0) { toast.error("لا توجد أجهزة في الخطة"); return }

    setGeneratingOps(true)
    try {
      const linkedOps = getLinkedOps(operations, plan.id)
      const year = plan.year || new Date().getFullYear().toString()
      let created = 0

      for (const device of devices) {
        for (const month of (device.months || [])) {
          // Check if operation already exists for this device+month
          const alreadyExists = linkedOps.some(op => {
            if (op.deviceName !== device.deviceName && op.serialNumber !== device.serialNumber) return false
            if (!op.maintenanceDate) return false
            const opMonth = new Date(op.maintenanceDate).getMonth() + 1
            return opMonth === month
          })
          if (alreadyExists) continue

          const maintenanceDate = `${year}-${String(month).padStart(2, "0")}-15`
          const opNumber = `MOP-${year}-${String(month).padStart(2, "0")}-${device.deviceCode || created + 1}`

          await supabase.from("it_maintenance_operations").insert({
            operation_number: opNumber,
            plan_id: plan.id,
            operation_type: "وقائية",
            title: `صيانة وقائية — ${device.deviceName} (${plan.title})`,
            device_name: device.deviceName,
            device_category: plan.deviceCategory,
            serial_number: device.serialNumber || null,
            priority: plan.priority,
            status: "معلقة",
            assigned_to: plan.assignedTo,
            maintenance_source: "داخلية",
            maintenance_date: maintenanceDate,
            checklist: (plan.checklist || []).map(c => ({ item: c.item, done: false })),
            notes: `عملية مُنشأة تلقائياً من الخطة: ${plan.planNumber}`,
          })
          created++
        }
      }

      if (created === 0) {
        toast.info("جميع العمليات موجودة بالفعل — لا حاجة لإنشاء عمليات جديدة")
      } else {
        toast.success(`تم إنشاء ${created} عملية صيانة تلقائياً من الخطة`)
      }
      // Refresh operations
      await supabase.from("it_maintenance_operations").select("id").limit(1) // trigger
      window.location.reload() // simplest way to refresh all queries
    } catch (e: any) {
      toast.error(`خطأ في إنشاء العمليات: ${e.message}`)
    } finally {
      setGeneratingOps(false)
    }
  }

  const handleAiAnalysis = async () => {
    setAiLoading(true); setShowAiSheet(true); setAiResult("")
    try {
      const summary = plans.map(p => {
        const linked = getLinkedOps(operations, p.id)
        const progress = calcPlanProgress(p, linked)
        const devicesList = (p.devices || []).map(d => `${d.deviceName} (${d.deviceCode || "بدون كود"}) - أشهر: ${d.months?.join(",") || "غير محدد"}`).join(" | ")
        return `- ${p.title} | الإدارة: ${p.department || "غير محدد"} | الموقع: ${p.location || "غير محدد"} | عدد الأجهزة: ${p.devices?.length || 0} | الدورية: ${p.frequency} | الأولوية: ${p.priority} | الحالة: ${p.status} | المسؤول: ${p.assignedTo || "غير معيّن"} | نسبة التنفيذ: ${progress}% | عمليات مكتملة: ${linked.filter(o => o.status === "مكتملة").length}/${linked.length} | الأجهزة: ${devicesList}`
      }).join("\n")
      const resp = await supabase.functions.invoke("it-maintenance-ai", {
        body: { type: "plan-analysis", context: summary },
      })
      if (resp.error) throw resp.error
      setAiResult(resp.data?.result || "لا توجد نتائج")
    } catch (e: any) {
      if (e?.status === 429) setAiResult("⚠️ تم تجاوز حد الطلبات، يرجى المحاولة لاحقاً")
      else if (e?.status === 402) setAiResult("⚠️ يرجى إضافة رصيد للاستمرار في استخدام التحليل الذكي")
      else setAiResult("حدث خطأ في التحليل الذكي، يرجى المحاولة مجدداً")
    } finally { setAiLoading(false) }
  }

  const printPlan = (plan: ITMaintenancePlan) => {
    const linked = getLinkedOps(operations, plan.id)
    const progress = calcPlanProgress(plan, linked)
    const checklistRows = (plan.checklist || []).map((c, i) => `<tr><td style="padding:3px 6px;border:1px solid #ccc;text-align:center;">${i + 1}</td><td style="padding:3px 6px;border:1px solid #ccc;">${c.item}</td><td style="padding:3px 6px;border:1px solid #ccc;text-align:center;">☐</td></tr>`).join("")
    const devicesRows = (plan.devices || []).map((d, i) => {
      const deviceOps = linked.filter(o => o.deviceName === d.deviceName || o.serialNumber === d.serialNumber)
      return `<tr>
        ${MONTHS.map(m => {
          const opForMonth = deviceOps.find(o => o.maintenanceDate && new Date(o.maintenanceDate).getMonth() + 1 === m.num)
          const scheduled = d.months?.includes(m.num)
          const done = opForMonth?.status === "مكتملة"
          return `<td style="text-align:center;padding:4px 2px;border:1px solid #999;font-size:11px;${done ? "background:#c8e6c9;color:#1b5e20;font-weight:bold;" : scheduled ? "background:#fff3e0;color:#e65100;" : ""}">${done ? "✓" : scheduled ? "◉" : ""}</td>`
        }).reverse().join("")}
        <td style="padding:4px 6px;border:1px solid #999;font-size:10px;">${plan.department || "-"}</td>
        <td style="padding:4px 6px;border:1px solid #999;font-size:10px;font-weight:500;">${d.deviceName}</td>
        <td style="padding:4px 6px;border:1px solid #999;font-family:monospace;font-size:9px;">${d.serialNumber || "-"}</td>
        <td style="padding:4px 6px;border:1px solid #999;font-family:monospace;font-size:9px;">${d.deviceCode || "-"}</td>
        <td style="text-align:center;padding:4px;border:1px solid #999;font-weight:bold;">${i + 1}</td>
      </tr>`
    }).join("")

    const html = `<!DOCTYPE html><html dir="rtl"><head><meta charset="utf-8"><title>خطة الصيانة السنوية - ${plan.planNumber}</title>
    <style>
      @page{size:A4 landscape;margin:12mm}
      body{font-family:'Segoe UI',Tahoma,sans-serif;padding:15px;font-size:11px;color:#333}
      table{width:100%;border-collapse:collapse;margin-bottom:12px}
      th{background:#2d5016;color:#fff;padding:5px 3px;border:1px solid #999;font-size:9px;text-align:center}
      td{font-size:10px}
      .header{text-align:center;margin-bottom:12px;border-bottom:2px solid #2d5016;padding-bottom:8px}
      .header h2{color:#2d5016;margin:3px 0;font-size:16px}
      .header p{color:#555;font-size:11px;margin:2px 0}
      .meta{display:flex;justify-content:space-between;margin-bottom:10px;padding:6px 10px;background:#f5f5f5;border-radius:4px;font-size:10px}
      .meta span{margin:0 8px}
      .footer{margin-top:15px;display:flex;justify-content:space-between;font-size:11px;border-top:1px solid #ddd;padding-top:10px}
      .footer div{text-align:center}
      .footer .line{display:inline-block;width:180px;border-bottom:1px dotted #999;margin:0 5px}
      .badge{display:inline-block;padding:2px 8px;border-radius:10px;font-size:9px;font-weight:bold}
      .badge-active{background:#e8f5e9;color:#2d5016}
      .badge-stopped{background:#ffebee;color:#c62828}
      .progress-bar{height:8px;border-radius:4px;background:#e0e0e0;margin-top:4px}
      .progress-fill{height:100%;border-radius:4px;background:#2d5016}
      .legend{display:flex;gap:15px;font-size:9px;margin-bottom:6px}
      .legend span{display:flex;align-items:center;gap:3px}
      .legend .dot{width:10px;height:10px;border-radius:2px;display:inline-block}
      .doc-code{color:#999;font-size:8px;text-align:center;margin-top:15px;border-top:1px solid #eee;padding-top:5px}
    </style></head>
    <body>
      <div class="header">
        <h2>الخطة السنوية للصيانة الدورية (الوقائية) للأجهزة التقنية</h2>
        <p>${plan.title}</p>
      </div>
      <div class="meta">
        <span><strong>رقم الخطة:</strong> ${plan.planNumber}</span>
        <span><strong>الإدارة:</strong> ${plan.department || "-"}</span>
        <span><strong>الموقع:</strong> ${plan.location || "-"}</span>
        <span><strong>السنة:</strong> ${plan.year || "-"}م</span>
        <span><strong>الدورية:</strong> ${plan.frequency}</span>
        <span><strong>الأولوية:</strong> ${plan.priority}</span>
        <span><strong>المسؤول:</strong> ${plan.assignedTo || "-"}</span>
        <span><strong>الحالة:</strong> <span class="badge ${plan.status === "نشطة" ? "badge-active" : "badge-stopped"}">${plan.status}</span></span>
        <span><strong>نسبة التنفيذ:</strong> ${progress}%</span>
      </div>
      <div class="legend">
        <span><span class="dot" style="background:#c8e6c9"></span> تم التنفيذ</span>
        <span><span class="dot" style="background:#fff3e0"></span> مجدول</span>
        <span><span class="dot" style="background:#fff"></span> غير مجدول</span>
      </div>
      <div class="progress-bar"><div class="progress-fill" style="width:${progress}%"></div></div>
      <p style="text-align:center;font-size:9px;color:#666;margin:4px 0 10px">عمليات مكتملة: ${linked.filter(o => o.status === "مكتملة").length} / ${linked.length} عملية</p>
      <table>
        <thead><tr>
          ${MONTHS.map(m => `<th>${m.label}</th>`).reverse().join("")}
          <th>الإدارة/القسم</th><th>اسم الجهاز</th><th>الرقم التسلسلي</th><th>كود الجهاز</th><th>م</th>
        </tr></thead>
        <tbody>${devicesRows}</tbody>
      </table>
      ${checklistRows ? `<div style="margin-top:8px"><h3 style="color:#2d5016;font-size:12px;margin-bottom:5px">قائمة بنود الفحص</h3><table><thead><tr><th style="width:30px">م</th><th>البند</th><th style="width:40px">تم</th></tr></thead><tbody>${checklistRows}</tbody></table></div>` : ""}
      ${plan.notes ? `<div style="margin-top:8px;padding:6px 10px;background:#fff9e6;border-radius:4px;font-size:10px;border:1px solid #f0e0a0"><strong>ملاحظات:</strong> ${plan.notes}</div>` : ""}
      <div class="footer">
        <div><strong>مسؤول الدعم الفني</strong><br/><span class="line"></span><br/> /&nbsp;&nbsp;&nbsp;/&nbsp;&nbsp;&nbsp;٢٠&nbsp;&nbsp;م</div>
        <div><strong>رئيس وحدة تقنية المعلومات والدعم الفني</strong><br/><span class="line"></span><br/> /&nbsp;&nbsp;&nbsp;/&nbsp;&nbsp;&nbsp;٢٠&nbsp;&nbsp;م</div>
      </div>
      <div class="doc-code">تقنية – ن – ١ – ٠٧</div>
    </body></html>`

    const w = window.open("", "_blank")
    if (w) { w.document.write(html); w.document.close(); w.print() }
  }

  const exportCSV = () => {
    const headers = ["رقم الخطة", "العنوان", "الإدارة", "الموقع", "السنة", "عدد الأجهزة", "الدورية", "الأولوية", "الحالة", "المسؤول", "نسبة التنفيذ"]
    const rows = filtered.map(p => {
      const linked = getLinkedOps(operations, p.id)
      return [
        p.planNumber, p.title, p.department || "", p.location || "", p.year || "",
        String(p.devices?.length || 0), p.frequency, p.priority, p.status, p.assignedTo || "",
        `${calcPlanProgress(p, linked)}%`
      ]
    })
    const csv = "\uFEFF" + [headers.join(","), ...rows.map(r => r.map(c => `"${c}"`).join(","))].join("\n")
    const blob = new Blob([csv], { type: "text/csv;charset=utf-8;" })
    const url = URL.createObjectURL(blob)
    const a = document.createElement("a")
    a.href = url; a.download = `خطط_الصيانة_الوقائية_${new Date().toISOString().slice(0, 10)}.csv`
    a.click(); URL.revokeObjectURL(url)
  }

  const detailLinked = detailPlan ? getLinkedOps(operations, detailPlan.id) : []
  const detailProgress = detailPlan ? calcPlanProgress(detailPlan, detailLinked) : 0

  return (
    <Layout title="خطة الصيانة الوقائية التقنية">
      <div className="space-y-6 p-6" dir="rtl">
        <div className="flex items-center justify-between">
          <div className="flex items-center gap-3">
            <div className="rounded-xl bg-primary/10 p-2.5">
              <Shield className="h-6 w-6 text-primary" />
            </div>
            <div>
              <h1 className="text-2xl font-bold text-foreground">الخطة السنوية للصيانة الوقائية</h1>
            </div>
          </div>
          <div className="flex gap-2">
            <Button variant="outline" size="sm" onClick={exportCSV}>
              <Download className="ml-2 h-4 w-4" /> تصدير CSV
            </Button>
            <Button variant="outline" onClick={handleAiAnalysis} disabled={aiLoading}>
              <Bot className="ml-2 h-4 w-4" /> تحليل ذكي
            </Button>
            <Button onClick={() => { setEditPlan(null); setShowForm(true) }}>
              <Plus className="ml-2 h-4 w-4" /> خطة سنوية جديدة
            </Button>
          </div>
        </div>

        {/* Enhanced KPIs */}
        <div className="grid grid-cols-4 gap-4">
          <StatCard title="إجمالي الخطط" value={stats.total} icon={CalendarDays} />
          <StatCard title="خطط نشطة" value={stats.active} icon={CheckCircle} />
          <StatCard title="إجمالي الأجهزة المشمولة" value={stats.totalDevices} icon={Cpu} />
          <Card className="border-border/50">
            <CardContent className="flex items-center gap-3 p-4">
              <div className="rounded-lg bg-muted/50 p-2"><BarChart3 className="h-5 w-5 text-primary" /></div>
              <div className="flex-1">
                <p className="text-2xl font-bold text-foreground">{stats.overallProgress}%</p>
                <p className="text-xs text-muted-foreground">نسبة التنفيذ الإجمالية</p>
                <Progress value={stats.overallProgress} className="mt-1 h-1.5" />
              </div>
            </CardContent>
          </Card>
        </div>

        {stats.overdueCount > 0 && (
          <div className="flex items-center gap-2 p-3 rounded-lg bg-warning/10 border border-warning/30 text-sm">
            <AlertTriangle className="h-4 w-4 text-warning shrink-0" />
            <span className="font-medium text-warning">تنبيه: {stats.overdueCount} خطط تحتوي على عمليات متأخرة عن الجدول الزمني</span>
          </div>
        )}

        {/* Year filter */}
        <div className="grid grid-cols-[auto_1fr] items-center gap-3">
          <div className="flex items-center gap-2">
            <CalendarDays className="h-4 w-4 text-muted-foreground" />
            <span className="text-sm font-medium text-foreground">السنة:</span>
          </div>
          <div className="flex flex-wrap gap-2">
            {yearOptions.map(y => (
              <Button key={y} variant={filterYear === y ? "default" : "outline"} size="sm" onClick={() => setFilterYear(y)} className="min-w-[60px]">{y}م</Button>
            ))}
            <Button variant={filterYear === "الكل" ? "default" : "ghost"} size="sm" onClick={() => setFilterYear("الكل")}>الكل</Button>
          </div>
        </div>

        {/* Filters */}
        <div className="grid grid-cols-5 gap-4">
          <div className="space-y-2">
            <span className="text-sm font-medium text-foreground">الإدارة / القسم</span>
            <Select value={filterDepartment} onValueChange={setFilterDepartment}>
              <SelectTrigger><SelectValue placeholder="كل الإدارات" /></SelectTrigger>
              <SelectContent>
                <SelectItem value="الكل">كل الإدارات</SelectItem>
                {departmentOptions.map(o => <SelectItem key={o} value={o}>{o}</SelectItem>)}
              </SelectContent>
            </Select>
          </div>
          <div className="space-y-2">
            <span className="text-sm font-medium text-foreground">الموقع</span>
            <Select value={filterLocation} onValueChange={setFilterLocation}>
              <SelectTrigger><SelectValue placeholder="كل المواقع" /></SelectTrigger>
              <SelectContent>
                <SelectItem value="الكل">كل المواقع</SelectItem>
                {locationOptions.map(o => <SelectItem key={o} value={o}>{o}</SelectItem>)}
              </SelectContent>
            </Select>
          </div>
          <div className="space-y-2">
            <span className="text-sm font-medium text-foreground">تصنيف الأجهزة</span>
            <Select value={filterCategory} onValueChange={setFilterCategory}>
              <SelectTrigger><SelectValue placeholder="كل التصنيفات" /></SelectTrigger>
              <SelectContent>
                <SelectItem value="الكل">كل التصنيفات</SelectItem>
                {categoryOptions.map(o => <SelectItem key={o} value={o}>{o}</SelectItem>)}
              </SelectContent>
            </Select>
          </div>
          <div className="space-y-2">
            <span className="text-sm font-medium text-foreground">الدورية</span>
            <Select value={filterFrequency} onValueChange={setFilterFrequency}>
              <SelectTrigger><SelectValue placeholder="كل الدوريات" /></SelectTrigger>
              <SelectContent>
                <SelectItem value="الكل">كل الدوريات</SelectItem>
                {frequencyOptions.map(o => <SelectItem key={o} value={o}>{o}</SelectItem>)}
              </SelectContent>
            </Select>
          </div>
          <div className="flex items-end">
            <Button variant="outline" className="w-full" onClick={resetAllFilters}>إعادة ضبط الفلاتر</Button>
          </div>
        </div>

        {/* Status tabs + search */}
        <div className="grid grid-cols-[auto_1fr] items-center gap-4">
          <Tabs value={filterStatus} onValueChange={setFilterStatus}>
            <TabsList className="grid min-w-[430px] grid-cols-4">
              <TabsTrigger value="الكل">الكل <Badge variant="secondary" className="mr-1 px-1.5 text-[10px]">{statusCounts.all}</Badge></TabsTrigger>
              <TabsTrigger value="نشطة">نشطة <Badge variant="secondary" className="mr-1 px-1.5 text-[10px]">{statusCounts.active}</Badge></TabsTrigger>
              <TabsTrigger value="متوقفة">متوقفة <Badge variant="secondary" className="mr-1 px-1.5 text-[10px]">{statusCounts.stopped}</Badge></TabsTrigger>
              <TabsTrigger value="مسودة">مسودة <Badge variant="secondary" className="mr-1 px-1.5 text-[10px]">{statusCounts.draft}</Badge></TabsTrigger>
            </TabsList>
          </Tabs>
          <div className="relative">
            <Search className="absolute right-3 top-1/2 h-4 w-4 -translate-y-1/2 text-muted-foreground" />
            <Input placeholder="بحث بالاسم أو الإدارة أو الموقع..." className="pr-10" value={search} onChange={e => setSearch(e.target.value)} />
          </div>
        </div>

        {/* Table */}
        <Card className="border-border/50">
          <CardContent className="p-0">
            <Table>
              <TableHeader>
                <TableRow>
                  <TableHead>رقم الخطة</TableHead>
                  <TableHead>العنوان</TableHead>
                  <TableHead>الإدارة / القسم</TableHead>
                  <TableHead>الموقع</TableHead>
                  <TableHead>السنة</TableHead>
                  <TableHead>الأجهزة</TableHead>
                  <TableHead>الدورية</TableHead>
                  <TableHead>الأولوية</TableHead>
                  <TableHead>الحالة</TableHead>
                  <TableHead>نسبة التنفيذ</TableHead>
                  <TableHead>إجراءات</TableHead>
                </TableRow>
              </TableHeader>
              <TableBody>
                {isLoading ? (
                  <TableRow><TableCell colSpan={11} className="py-8 text-center text-muted-foreground">جاري التحميل...</TableCell></TableRow>
                ) : filtered.length === 0 ? (
                  <TableRow><TableCell colSpan={11} className="py-8 text-center text-muted-foreground">لا توجد خطط مطابقة للفلاتر</TableCell></TableRow>
                ) : (
                  filtered.map(plan => {
                    const linked = getLinkedOps(operations, plan.id)
                    const progress = calcPlanProgress(plan, linked)
                    return (
                      <TableRow key={plan.id}>
                        <TableCell className="font-mono text-xs">{plan.planNumber}</TableCell>
                        <TableCell className="font-medium">{plan.title}</TableCell>
                        <TableCell>
                          <Badge variant="outline" className="border-primary/20 bg-primary/5 text-primary">
                            <Building2 className="ml-1 h-3 w-3" />{plan.department || "-"}
                          </Badge>
                        </TableCell>
                        <TableCell className="text-sm">{plan.location || "-"}</TableCell>
                        <TableCell className="font-mono text-sm">{plan.year || "-"}</TableCell>
                        <TableCell className="text-center font-bold">{plan.devices?.length || 0}</TableCell>
                        <TableCell>{plan.frequency}</TableCell>
                        <TableCell>
                          <Badge variant="outline" className={priorityConfig[plan.priority]?.color}>{priorityConfig[plan.priority]?.label || plan.priority}</Badge>
                        </TableCell>
                        <TableCell>
                          <Badge variant="outline" className={statusConfig[plan.status]?.color}>{statusConfig[plan.status]?.label || plan.status}</Badge>
                        </TableCell>
                        <TableCell>
                          <div className="flex items-center gap-2 min-w-[100px]">
                            <Progress value={progress} className="h-1.5 flex-1" />
                            <span className="text-xs font-bold whitespace-nowrap">{progress}%</span>
                            {linked.length > 0 && (
                              <Badge variant="secondary" className="text-[9px] px-1">
                                <Link2 className="h-2.5 w-2.5 ml-0.5" />{linked.filter(o => o.status === "مكتملة").length}/{linked.length}
                              </Badge>
                            )}
                          </div>
                        </TableCell>
                        <TableCell>
                          <div className="flex gap-1">
                            <Button variant="ghost" size="icon" className="h-7 w-7" onClick={() => setDetailPlan(plan)} title="التفاصيل"><Eye className="h-3.5 w-3.5" /></Button>
                            <Button variant="ghost" size="icon" className="h-7 w-7" onClick={() => openEdit(plan)} title="تعديل"><Edit className="h-3.5 w-3.5" /></Button>
                            <Button variant="ghost" size="icon" className="h-7 w-7" onClick={() => printPlan(plan)} title="طباعة"><Printer className="h-3.5 w-3.5" /></Button>
                            <Button variant="ghost" size="icon" className="h-7 w-7 text-destructive" onClick={() => setDeleteId(plan.id)} title="حذف"><Trash2 className="h-3.5 w-3.5" /></Button>
                          </div>
                        </TableCell>
                      </TableRow>
                    )
                  })
                )}
              </TableBody>
            </Table>
          </CardContent>
        </Card>

        {/* Form */}
        <AnnualMaintenancePlanForm
          open={showForm}
          onOpenChange={v => { if (!v) { setShowForm(false); setEditPlan(null) } else setShowForm(true) }}
          editPlan={editPlan}
          onSubmit={handleSubmit}
        />

        {/* Detail Sheet */}
        <Sheet open={!!detailPlan} onOpenChange={v => { if (!v) setDetailPlan(null) }}>
          <SheetContent side="left" className="w-[750px] overflow-y-auto" dir="rtl">
            <SheetHeader className="pr-8">
              <SheetTitle>تفاصيل الخطة السنوية</SheetTitle>
            </SheetHeader>
            {detailPlan && (
              <div className="mt-4 space-y-4">
                <div className="rounded-lg border border-border/50 bg-muted/30 p-3">
                  <p className="mb-1 font-mono text-xs text-muted-foreground">{detailPlan.planNumber}</p>
                  <p className="text-lg font-bold">{detailPlan.title}</p>
                  {detailPlan.description && <p className="mt-1 text-sm text-muted-foreground">{detailPlan.description}</p>}
                </div>

                {/* Progress section */}
                <div className="p-3 rounded-lg border border-primary/20 bg-primary/5">
                  <div className="flex items-center justify-between mb-2">
                    <span className="text-sm font-bold flex items-center gap-2">
                      <BarChart3 className="h-4 w-4 text-primary" /> نسبة التنفيذ
                    </span>
                    <span className="text-lg font-bold text-primary">{detailProgress}%</span>
                  </div>
                  <Progress value={detailProgress} className="h-2" />
                  <div className="flex justify-between mt-2 text-xs text-muted-foreground">
                    <span>عمليات مرتبطة: {detailLinked.length}</span>
                    <span>مكتملة: {detailLinked.filter(o => o.status === "مكتملة").length}</span>
                    <span>قيد التنفيذ: {detailLinked.filter(o => o.status === "قيد التنفيذ").length}</span>
                  </div>
                </div>

                {/* Info grid */}
                <div className="grid grid-cols-3 gap-3 text-sm">
                  <div><span className="text-muted-foreground">الإدارة:</span> <strong>{detailPlan.department || "-"}</strong></div>
                  <div><span className="text-muted-foreground">الموقع:</span> <strong>{detailPlan.location || "-"}</strong></div>
                  <div><span className="text-muted-foreground">السنة:</span> <strong>{detailPlan.year || "-"}م</strong></div>
                  <div><span className="text-muted-foreground">التصنيف:</span> <strong>{detailPlan.deviceCategory}</strong></div>
                  <div><span className="text-muted-foreground">الدورية:</span> <strong>{detailPlan.frequency}</strong></div>
                  <div><span className="text-muted-foreground">المسؤول:</span> <strong>{detailPlan.assignedTo || "-"}</strong></div>
                  <div><span className="text-muted-foreground">الأولوية:</span> <Badge variant="outline" className={priorityConfig[detailPlan.priority]?.color}>{detailPlan.priority}</Badge></div>
                  <div><span className="text-muted-foreground">الحالة:</span> <Badge variant="outline" className={statusConfig[detailPlan.status]?.color}>{detailPlan.status}</Badge></div>
                  <div><span className="text-muted-foreground">المدة:</span> <strong>{detailPlan.estimatedDurationHours} ساعة</strong></div>
                </div>

                {/* Scheduling Grid with execution status */}
                {detailPlan.devices && detailPlan.devices.length > 0 && (
                  <div>
                    <div className="flex items-center justify-between mb-2">
                      <p className="font-medium">الجدولة السنوية ({detailPlan.devices.length} جهاز)</p>
                      <Button size="sm" variant="outline" className="gap-1.5 text-xs" onClick={() => handleCreateOpFromPlan(detailPlan)}>
                        <Plus className="h-3 w-3" /> إنشاء عملية صيانة
                      </Button>
                    </div>
                    <div className="overflow-x-auto rounded-lg border border-border/50">
                      <Table>
                        <TableHeader>
                          <TableRow className="bg-muted/30">
                            <TableHead className="w-8 text-center text-xs">م</TableHead>
                            <TableHead className="text-xs">كود</TableHead>
                            <TableHead className="text-xs">الجهاز</TableHead>
                            {MONTHS.map(m => (
                              <TableHead key={m.num} className="w-8 px-0.5 text-center text-xs">{m.label}</TableHead>
                            ))}
                            <TableHead className="text-xs text-center">حالة التنفيذ</TableHead>
                          </TableRow>
                        </TableHeader>
                        <TableBody>
                          {detailPlan.devices.map((d, i) => {
                            const deviceOps = detailLinked.filter(o => o.deviceName === d.deviceName || o.serialNumber === d.serialNumber)
                            const completedMonths = new Set(
                              deviceOps.filter(o => o.status === "مكتملة")
                                .map(o => o.maintenanceDate ? new Date(o.maintenanceDate).getMonth() + 1 : null)
                                .filter(Boolean)
                            )
                            const scheduledCount = d.months?.length || 0
                            const doneCount = (d.months || []).filter(m => completedMonths.has(m)).length

                            return (
                              <TableRow key={i}>
                                <TableCell className="text-center text-xs">{i + 1}</TableCell>
                                <TableCell className="font-mono text-xs">{d.deviceCode || "-"}</TableCell>
                                <TableCell className="text-xs font-medium">{d.deviceName}</TableCell>
                                {MONTHS.map(m => {
                                  const scheduled = d.months?.includes(m.num)
                                  const done = completedMonths.has(m.num)
                                  return (
                                    <TableCell key={m.num} className="px-0.5 text-center">
                                      {done ? (
                                        <CheckCircle className="mx-auto h-3.5 w-3.5 text-success" />
                                      ) : scheduled ? (
                                        <div className="mx-auto h-3.5 w-3.5 rounded-full border-2 border-warning bg-warning/20" />
                                      ) : (
                                        <span className="text-muted-foreground/30">-</span>
                                      )}
                                    </TableCell>
                                  )
                                })}
                                <TableCell className="text-center">
                                  <span className="text-xs font-bold">
                                    {doneCount}/{scheduledCount}
                                  </span>
                                </TableCell>
                              </TableRow>
                            )
                          })}
                        </TableBody>
                      </Table>
                    </div>
                    <div className="flex gap-4 mt-2 text-[10px] text-muted-foreground">
                      <span className="flex items-center gap-1"><CheckCircle className="h-3 w-3 text-success" /> تم التنفيذ</span>
                      <span className="flex items-center gap-1"><div className="h-3 w-3 rounded-full border-2 border-warning bg-warning/20" /> مجدول</span>
                      <span className="flex items-center gap-1"><span className="text-muted-foreground/30 font-bold">-</span> غير مجدول</span>
                    </div>
                  </div>
                )}

                {/* Linked Operations */}
                {detailLinked.length > 0 && (
                  <div>
                    <p className="font-medium mb-2 flex items-center gap-2">
                      <Link2 className="h-4 w-4 text-primary" /> عمليات الصيانة المرتبطة ({detailLinked.length})
                    </p>
                    <div className="space-y-2">
                      {detailLinked.map(op => (
                        <div key={op.id} className="flex items-center gap-3 p-2.5 rounded-lg border border-border/50 bg-background text-sm">
                          <Badge variant="outline" className={
                            op.status === "مكتملة" ? "bg-success/10 text-success border-success/30" :
                            op.status === "قيد التنفيذ" ? "bg-primary/10 text-primary border-primary/30" :
                            "bg-muted text-muted-foreground"
                          }>
                            {op.status}
                          </Badge>
                          <div className="flex-1 min-w-0">
                            <p className="font-medium truncate">{op.title}</p>
                            <p className="text-xs text-muted-foreground">{op.deviceName} • {op.operationNumber}</p>
                          </div>
                          {op.maintenanceDate && (
                            <span className="text-xs text-muted-foreground">{new Date(op.maintenanceDate).toLocaleDateString("ar-SA")}</span>
                          )}
                          <Button variant="ghost" size="icon" className="h-7 w-7 shrink-0"
                            onClick={() => navigate(`/it/equipment/maintenance/operations`)} title="عرض العملية">
                            <ExternalLink className="h-3.5 w-3.5" />
                          </Button>
                        </div>
                      ))}
                    </div>
                  </div>
                )}

                {/* Checklist */}
                {detailPlan.checklist.length > 0 && (
                  <div>
                    <p className="mb-2 font-medium">قائمة الفحص</p>
                    <div className="space-y-1">
                      {detailPlan.checklist.map((c, i) => (
                        <div key={i} className="flex items-center gap-2 rounded bg-muted/20 p-2 text-sm">
                          <CheckCircle className="h-4 w-4 text-success" />
                          <span>{c.item}</span>
                        </div>
                      ))}
                    </div>
                  </div>
                )}

                {detailPlan.notes && (
                  <div>
                    <p className="mb-1 font-medium">ملاحظات</p>
                    <p className="text-sm text-muted-foreground">{detailPlan.notes}</p>
                  </div>
                )}

                <div className="flex gap-2 pt-2 flex-wrap">
                  <Button variant="outline" onClick={() => printPlan(detailPlan)}>
                    <Printer className="ml-2 h-4 w-4" /> طباعة الخطة
                  </Button>
                  <Button variant="outline" onClick={() => handleCreateOpFromPlan(detailPlan)}>
                    <Wrench className="ml-2 h-4 w-4" /> إنشاء عملية صيانة
                  </Button>
                  <Button 
                    variant="default" 
                    onClick={() => handleAutoGenerateOps(detailPlan)}
                    disabled={generatingOps || detailPlan.status !== "نشطة"}
                    className="gap-1.5"
                  >
                    {generatingOps ? <Loader2 className="h-4 w-4 animate-spin" /> : <Play className="h-4 w-4" />}
                    توليد جميع العمليات تلقائياً
                  </Button>
                </div>
              </div>
            )}
          </SheetContent>
        </Sheet>

        {/* Delete confirm */}
        <ConfirmDialog
          open={!!deleteId}
          onOpenChange={v => { if (!v) setDeleteId(null) }}
          title="حذف خطة الصيانة"
          description="هل أنت متأكد من حذف هذه الخطة؟ لا يمكن التراجع عن هذا الإجراء."
          confirmText="حذف"
          onConfirm={() => { if (deleteId) { deletePlan.mutate(deleteId); setDeleteId(null) } }}
          variant="danger"
        />

        {/* AI Sheet */}
        <Sheet open={showAiSheet} onOpenChange={setShowAiSheet}>
          <SheetContent side="left" className="w-[550px] overflow-y-auto" dir="rtl">
            <SheetHeader className="pr-8">
              <SheetTitle className="flex items-center gap-2"><Bot className="h-5 w-5 text-primary" /> التحليل الذكي لخطط الصيانة</SheetTitle>
            </SheetHeader>
            <div className="mt-4">
              {aiLoading ? (
                <div className="flex items-center justify-center py-12">
                  <div className="h-8 w-8 animate-spin rounded-full border-4 border-primary border-t-transparent" />
                  <span className="mr-3 text-muted-foreground">جاري التحليل...</span>
                </div>
              ) : (
                <div className="prose prose-sm max-w-none text-sm leading-relaxed"><ReactMarkdown>{aiResult}</ReactMarkdown></div>
              )}
            </div>
          </SheetContent>
        </Sheet>

        <WorkflowMapButton
          title="خريطة تدفق العمل — دورة حياة خطة الصيانة الوقائية"
          stages={workflowStages}
        />
      </div>
      </Layout>
  )
}
