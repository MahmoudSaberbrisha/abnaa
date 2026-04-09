import React, { useState, useMemo } from "react"
import { motion } from "framer-motion"
import { Layout } from "@/components/Layout"
import { Card, CardContent } from "@/components/ui/card"
import { Badge } from "@/components/ui/badge"
import { Button } from "@/components/ui/button"
import { Table, TableBody, TableCell, TableHead, TableHeader, TableRow } from "@/components/ui/table"
import { Input } from "@/components/ui/input"
import { Select, SelectContent, SelectItem, SelectTrigger, SelectValue } from "@/components/ui/select"
import { Sheet, SheetContent, SheetHeader, SheetTitle } from "@/components/ui/sheet"
import { Tabs, TabsContent, TabsList, TabsTrigger } from "@/components/ui/tabs"
import { Separator } from "@/components/ui/separator"
import { ConfirmDialog } from "@/components/ConfirmDialog"
import {
  Archive, Plus, Search, Eye, Download, Printer, Package, User, Calendar, Shield,
  FileText, CheckCircle, XCircle, ArrowRightLeft, Trash2, ClipboardCheck, AlertTriangle, BarChart3, TrendingUp} from "lucide-react"
import { StatCard } from "@/components/StatCard"
import { RowActionsMenu } from "@/components/RowActionsMenu"
import {
  CustodyReturn, CustodyHandover, CustodyTransfer,
  getConditionColor, formatDate
} from "@/utils/custodyHelpers"
import { useCustodyHandovers, useCustodyReturns, useCustodyTransfers } from "@/hooks/useCustodyData"
import { CustodyReturnFormDialog } from "@/components/custody/CustodyReturnFormDialog"
import { CustodyTransferFormDialog } from "@/components/custody/CustodyTransferFormDialog"
import { toast } from "@/components/ui/sonner"
import { CustodyAIPanel } from "@/components/custody/CustodyAIPanel"
import { PageAIAnalysisPanel, type AIQuickAction } from "@/components/fixed-assets/PageAIAnalysisPanel"

const container = { hidden: {}, visible: { transition: { staggerChildren: 0.05 } } }
const item = { hidden: { opacity: 0, y: 15 }, visible: { opacity: 1, y: 0, transition: { type: "spring" as const, stiffness: 200 } } }

export default function CustodyReturn_() {
  const { data: dbReturns = [] } = useCustodyReturns()
  const { data: dbTransfers = [] } = useCustodyTransfers()
  const { data: dbHandovers = [] } = useCustodyHandovers()
  const [returns, setReturns] = useState<any[]>([])
  const [transfers, setTransfers] = useState<any[]>([])
  const [handovers, setHandovers] = useState<any[]>([])
  React.useEffect(() => { if (dbReturns.length > 0) setReturns(dbReturns) }, [dbReturns])
  React.useEffect(() => { if (dbTransfers.length > 0) setTransfers(dbTransfers) }, [dbTransfers])
  React.useEffect(() => { if (dbHandovers.length > 0) setHandovers(dbHandovers) }, [dbHandovers])
  const [formOpen, setFormOpen] = useState(false)
  const [transferOpen, setTransferOpen] = useState(false)
  const [search, setSearch] = useState("")
  const [conditionFilter, setConditionFilter] = useState("all")
  const [inspectionFilter, setInspectionFilter] = useState("all")
  const [reasonFilter, setReasonFilter] = useState("all")
  const [detailItem, setDetailItem] = useState<CustodyReturn | null>(null)
  const [detailTransfer, setDetailTransfer] = useState<CustodyTransfer | null>(null)
  const [activeTab, setActiveTab] = useState("returns")
  const [deleteTarget, setDeleteTarget] = useState<{ type: "return" | "transfer"; id: string } | null>(null)
  const [selectedIds, setSelectedIds] = useState<string[]>([])

  const filteredReturns = useMemo(() => {
    return returns.filter(r => {
      const matchSearch = !search || r.assetName.includes(search) || r.employeeName.includes(search) || r.id.includes(search)
      const matchCondition = conditionFilter === "all" || r.conditionAfter === conditionFilter
      const matchInspection = inspectionFilter === "all" || (inspectionFilter === "yes" ? r.inspected : !r.inspected)
      return matchSearch && matchCondition && matchInspection
    })
  }, [returns, search, conditionFilter, inspectionFilter])

  const filteredTransfers = useMemo(() => {
    return transfers.filter(t => {
      const matchSearch = !search || t.assetName.includes(search) || t.fromEmployeeName.includes(search) || t.toEmployeeName.includes(search) || t.id.includes(search)
      const matchReason = reasonFilter === "all" || t.reason === reasonFilter
      return matchSearch && matchReason
    })
  }, [transfers, search, reasonFilter])

  const handleSaveReturn = (ret: CustodyReturn) => {
    setReturns(prev => [...prev, ret])
    setHandovers(prev => prev.map(h => h.id === ret.handoverId ? { ...h, status: "مُرجع" as const } : h))
    toast.success("تم تسجيل إرجاع العهدة بنجاح")
  }

  const handleSaveTransfer = (tr: CustodyTransfer) => {
    setTransfers(prev => [...prev, tr])
    setHandovers(prev => prev.map(h => h.id === tr.handoverId ? {
      ...h, status: "محوّل" as const, employeeId: tr.toEmployeeId, employeeName: tr.toEmployeeName, department: tr.toDepartment
    } : h))
    toast.success("تم تحويل العهدة بنجاح")
  }

  const handleDelete = () => {
    if (!deleteTarget) return
    if (deleteTarget.type === "return") {
      setReturns(prev => prev.filter(r => r.id !== deleteTarget.id))
      toast.success("تم حذف سجل الإرجاع")
    } else {
      setTransfers(prev => prev.filter(t => t.id !== deleteTarget.id))
      toast.success("تم حذف سجل التحويل")
    }
    setDeleteTarget(null)
  }

  const toggleSelect = (id: string) => {
    setSelectedIds(prev => prev.includes(id) ? prev.filter(i => i !== id) : [...prev, id])
  }

  const handleBulkDelete = () => {
    if (activeTab === "returns") {
      setReturns(prev => prev.filter(r => !selectedIds.includes(r.id)))
    } else {
      setTransfers(prev => prev.filter(t => !selectedIds.includes(t.id)))
    }
    toast.success(`تم حذف ${selectedIds.length} سجل`)
    setSelectedIds([])
  }

  const exportCSV = () => {
    if (activeTab === "returns") {
      const headers = "الرقم,الأصل,الموظف,تاريخ الإرجاع,المستلم,الحالة قبل,الحالة بعد,فحص,ملاحظات\n"
      const rows = filteredReturns.map(r => `${r.id},${r.assetName},${r.employeeName},${formatDate(r.returnDate)},${r.receivedBy},${r.conditionBefore},${r.conditionAfter},${r.inspected ? "نعم" : "لا"},${r.damageNotes || ""}`).join("\n")
      const blob = new Blob(["\ufeff" + headers + rows], { type: "text/csv;charset=utf-8;" })
      const link = document.createElement("a"); link.href = URL.createObjectURL(blob); link.download = "custody_returns.csv"; link.click()
    } else {
      const headers = "الرقم,الأصل,من,إلى,القسم الجديد,السبب,التاريخ,المعتمد\n"
      const rows = filteredTransfers.map(t => `${t.id},${t.assetName},${t.fromEmployeeName},${t.toEmployeeName},${t.toDepartment},${t.reason},${formatDate(t.transferDate)},${t.approvedBy}`).join("\n")
      const blob = new Blob(["\ufeff" + headers + rows], { type: "text/csv;charset=utf-8;" })
      const link = document.createElement("a"); link.href = URL.createObjectURL(blob); link.download = "custody_transfers.csv"; link.click()
    }
    toast.success("تم تصدير البيانات")
  }

  const printReturn = (r: CustodyReturn) => {
    const handover = handovers.find(h => h.id === r.handoverId)
    const html = `<html dir="rtl"><head><title>إيصال إرجاع عهدة - ${r.id}</title>
    <style>
      *{margin:0;padding:0;box-sizing:border-box}
      body{font-family:'Segoe UI',Tahoma,Arial,sans-serif;padding:25px;max-width:750px;margin:0 auto;color:#1a1a2e;font-size:11.5px;line-height:1.6}
      .header{display:flex;justify-content:space-between;align-items:center;border-bottom:3px solid #1a365d;padding-bottom:12px;margin-bottom:16px}
      .header h1{font-size:16px;color:#1a365d}.header .org{text-align:left;font-size:10px;color:#666}
      .ref{background:#f0f4ff;border:1px solid #c3d4f7;border-radius:8px;padding:8px 14px;display:inline-flex;gap:20px;margin-bottom:14px;font-size:10.5px}
      .section{margin-bottom:14px}.section-title{font-size:12px;font-weight:bold;color:#1a365d;border-right:3px solid #3182ce;padding-right:8px;margin-bottom:8px}
      .grid{display:grid;grid-template-columns:1fr 1fr;gap:8px}
      .field{padding:8px 10px;border:1px solid #e2e8f0;border-radius:6px;background:#fafbfc}
      .field label{display:block;font-size:9px;color:#718096;margin-bottom:2px;font-weight:600}.field span{font-weight:600;font-size:11px}
      .condition-box{display:flex;align-items:center;justify-content:center;gap:20px;padding:14px;background:#f7fafc;border:2px solid #e2e8f0;border-radius:10px;margin:12px 0}
      .condition-box .label{text-align:center}.condition-box .label small{display:block;font-size:9px;color:#718096;margin-bottom:3px}
      .condition-box .label strong{font-size:13px;padding:3px 10px;border-radius:12px}
      .condition-box .arrow{font-size:22px;color:#718096}
      .ok{background:#c6f6d5;color:#22543d}.warn{background:#fefcbf;color:#744210}.bad{background:#fed7d7;color:#9b2c2c}
      .inspection{background:#ebf8ff;border:1px solid #bee3f8;border-radius:8px;padding:10px;margin:10px 0}
      .inspection h4{font-size:11px;color:#2b6cb0;margin-bottom:6px}
      .checklist{list-style:none;padding:0}.checklist li{padding:3px 0;font-size:10.5px}.checklist li::before{content:"✓ ";color:#38a169;font-weight:bold}
      .damage{background:#fffbeb;border:1px solid #fbd38d;border-radius:8px;padding:10px;margin:10px 0;font-size:10.5px}
      .damage strong{color:#c05621}
      .workflow{margin:16px 0;padding:10px;border:1px solid #e2e8f0;border-radius:8px}
      .workflow-title{font-size:10px;color:#718096;margin-bottom:8px;font-weight:600}
      .workflow-steps{display:flex;align-items:center;justify-content:center;gap:4px;flex-wrap:wrap}
      .workflow-step{padding:4px 10px;border-radius:16px;font-size:9px;font-weight:600;border:1px solid #e2e8f0;background:#f7fafc}
      .workflow-step.done{background:#c6f6d5;border-color:#9ae6b4;color:#22543d}
      .workflow-step.active{background:#bee3f8;border-color:#90cdf4;color:#2b6cb0}
      .workflow-arrow{color:#a0aec0;font-size:12px}
      .sig{margin-top:30px;display:grid;grid-template-columns:1fr 1fr 1fr;gap:16px;page-break-inside:avoid}
      .sig div{text-align:center;border-top:2px solid #2d3748;padding-top:10px;font-size:10px;font-weight:600}
      .sig div small{display:block;font-size:9px;color:#718096;margin-top:2px}
      @media print{body{padding:15px}}
    </style></head>
    <body>
      <div class="header">
        <div><h1>إيصال إرجاع عهدة</h1><p style="font-size:10px;color:#666">نموذج توثيق إرجاع الأصول والعُهد</p></div>
        <div class="org"><strong>جمعية أبناء</strong><br/>إدارة الأصول والعُهد</div>
      </div>
      <div class="ref"><span>رقم الإيصال: <strong>${r.id}</strong></span><span>رقم العهدة: <strong>${r.handoverId}</strong></span><span>التاريخ: <strong>${formatDate(r.returnDate)}</strong></span></div>

      <div class="condition-box">
        <div class="label"><small>الحالة عند التسليم</small><strong class="${r.conditionBefore === "ممتاز" || r.conditionBefore === "جيد" ? "ok" : r.conditionBefore === "مقبول" ? "warn" : "bad"}">${r.conditionBefore}</strong></div>
        <div class="arrow">→</div>
        <div class="label"><small>الحالة عند الإرجاع</small><strong class="${r.conditionAfter === "ممتاز" || r.conditionAfter === "جيد" ? "ok" : r.conditionAfter === "مقبول" ? "warn" : "bad"}">${r.conditionAfter}</strong></div>
      </div>

      <div class="section">
        <div class="section-title">بيانات الأصل والإرجاع</div>
        <div class="grid">
          <div class="field"><label>اسم الأصل</label><span>${r.assetName}</span></div>
          <div class="field"><label>رقم الأصل</label><span>${r.assetId}</span></div>
          <div class="field"><label>الموظف المُرجع</label><span>${r.employeeName}</span></div>
          <div class="field"><label>المستلم (أمين العهد)</label><span>${r.receivedBy}</span></div>
          ${handover ? `<div class="field"><label>تاريخ التسليم الأصلي</label><span>${formatDate(handover.handoverDate)}</span></div>
          <div class="field"><label>الرقم التسلسلي</label><span>${handover.serialNumber || "—"}</span></div>` : ""}
        </div>
      </div>

      ${r.inspected ? `<div class="inspection">
        <h4>🔍 تقرير الفحص — الفاحص: ${r.inspectedBy || "غير محدد"}</h4>
        <ul class="checklist">
          <li>التحقق من الرقم التسلسلي</li>
          <li>فحص المظهر الخارجي</li>
          <li>اختبار الوظائف الأساسية</li>
          <li>التحقق من الملحقات المرفقة</li>
          <li>فحص كابلات/وصلات الشحن</li>
        </ul>
      </div>` : `<p style="color:#c05621;font-size:10.5px;padding:8px;background:#fffbeb;border-radius:6px;border:1px solid #fbd38d">⚠️ لم يتم إجراء فحص على الأصل</p>`}

      ${r.damageNotes ? `<div class="damage"><strong>⚠️ ملاحظات / أضرار:</strong> ${r.damageNotes}</div>` : ""}

      <div class="workflow">
        <div class="workflow-title">مسار العمل</div>
        <div class="workflow-steps">
          <span class="workflow-step done">طلب إرجاع</span><span class="workflow-arrow">←</span>
          <span class="workflow-step done">فحص الأصل</span><span class="workflow-arrow">←</span>
          <span class="workflow-step done">تقييم الحالة</span><span class="workflow-arrow">←</span>
          <span class="workflow-step active">اعتماد المستلم</span><span class="workflow-arrow">←</span>
          <span class="workflow-step">تحديث السجلات</span>
        </div>
      </div>

      <div class="sig">
        <div>توقيع المُرجع<small>${r.employeeName}</small></div>
        <div>توقيع المستلم<small>${r.receivedBy}</small></div>
        <div>اعتماد المدير</div>
      </div>
    </body></html>`
    const w = window.open("", "_blank"); w?.document.write(html); w?.document.close(); w?.print()
  }

  const printTransfer = (t: CustodyTransfer) => {
    const html = `<html dir="rtl"><head><title>محضر تحويل عهدة - ${t.id}</title>
    <style>
      *{margin:0;padding:0;box-sizing:border-box}
      body{font-family:'Segoe UI',Tahoma,Arial,sans-serif;padding:25px;max-width:750px;margin:0 auto;color:#1a1a2e;font-size:11.5px;line-height:1.6}
      .header{display:flex;justify-content:space-between;align-items:center;border-bottom:3px solid #1a365d;padding-bottom:12px;margin-bottom:16px}
      .header h1{font-size:16px;color:#1a365d}.header .org{text-align:left;font-size:10px;color:#666}
      .ref{background:#f0f4ff;border:1px solid #c3d4f7;border-radius:8px;padding:8px 14px;display:inline-flex;gap:20px;margin-bottom:14px;font-size:10.5px}
      .section{margin-bottom:14px}.section-title{font-size:12px;font-weight:bold;color:#1a365d;border-right:3px solid #3182ce;padding-right:8px;margin-bottom:8px}
      .transfer-box{display:grid;grid-template-columns:1fr auto 1fr;gap:12px;margin:16px 0;align-items:center}
      .party{padding:16px;border:2px solid #e2e8f0;border-radius:12px;background:#f7fafc;text-align:center}
      .party.from{border-color:#fed7d7}.party.to{border-color:#c6f6d5}
      .party h3{margin:0 0 6px;font-size:11px;color:#718096}.party p{margin:2px 0;font-size:12px}
      .party .name{font-weight:bold;font-size:14px;color:#1a365d}
      .arrow-col{font-size:30px;color:#1a365d;text-align:center}
      .grid{display:grid;grid-template-columns:1fr 1fr;gap:8px}
      .field{padding:8px 10px;border:1px solid #e2e8f0;border-radius:6px;background:#fafbfc}
      .field label{display:block;font-size:9px;color:#718096;margin-bottom:2px;font-weight:600}.field span{font-weight:600;font-size:11px}
      .reason{display:inline-block;padding:4px 14px;border-radius:16px;background:#ebf8ff;color:#2b6cb0;font-weight:bold;font-size:11px;border:1px solid #bee3f8}
      .notes{background:#fffbeb;border:1px solid #fbd38d;border-radius:8px;padding:10px;margin:10px 0;font-size:10.5px}
      .workflow{margin:16px 0;padding:10px;border:1px solid #e2e8f0;border-radius:8px}
      .workflow-title{font-size:10px;color:#718096;margin-bottom:8px;font-weight:600}
      .workflow-steps{display:flex;align-items:center;justify-content:center;gap:4px;flex-wrap:wrap}
      .workflow-step{padding:4px 10px;border-radius:16px;font-size:9px;font-weight:600;border:1px solid #e2e8f0;background:#f7fafc}
      .workflow-step.done{background:#c6f6d5;border-color:#9ae6b4;color:#22543d}
      .workflow-step.active{background:#bee3f8;border-color:#90cdf4;color:#2b6cb0}
      .workflow-arrow{color:#a0aec0;font-size:12px}
      .sig{margin-top:30px;display:grid;grid-template-columns:1fr 1fr 1fr 1fr;gap:12px;page-break-inside:avoid}
      .sig div{text-align:center;border-top:2px solid #2d3748;padding-top:10px;font-size:10px;font-weight:600}
      .sig div small{display:block;font-size:9px;color:#718096;margin-top:2px}
      @media print{body{padding:15px}}
    </style></head>
    <body>
      <div class="header">
        <div><h1>محضر تحويل عهدة</h1><p style="font-size:10px;color:#666">نموذج توثيق تحويل الأصول بين الموظفين</p></div>
        <div class="org"><strong>جمعية أبناء</strong><br/>إدارة الأصول والعُهد</div>
      </div>
      <div class="ref"><span>رقم المحضر: <strong>${t.id}</strong></span><span>رقم العهدة: <strong>${t.handoverId}</strong></span><span>التاريخ: <strong>${formatDate(t.transferDate)}</strong></span></div>

      <div class="transfer-box">
        <div class="party from"><h3>المُسلِّم (من)</h3><p class="name">${t.fromEmployeeName}</p><p>${t.fromDepartment}</p></div>
        <div class="arrow-col">←</div>
        <div class="party to"><h3>المُستلِم (إلى)</h3><p class="name">${t.toEmployeeName}</p><p>${t.toDepartment}</p></div>
      </div>

      <div class="section">
        <div class="section-title">بيانات الأصل والتحويل</div>
        <div class="grid">
          <div class="field"><label>اسم الأصل</label><span>${t.assetName}</span></div>
          <div class="field"><label>رقم الأصل</label><span>${t.assetId}</span></div>
          <div class="field"><label>حالة الأصل</label><span>${t.condition}</span></div>
          <div class="field"><label>المعتمِد</label><span>${t.approvedBy}</span></div>
        </div>
        <div style="margin-top:10px;text-align:center"><span>سبب التحويل: </span><span class="reason">${t.reason}</span></div>
      </div>

      ${t.notes ? `<div class="notes"><strong>ملاحظات:</strong> ${t.notes}</div>` : ""}

      <div class="workflow">
        <div class="workflow-title">مسار العمل</div>
        <div class="workflow-steps">
          <span class="workflow-step done">طلب تحويل</span><span class="workflow-arrow">←</span>
          <span class="workflow-step done">فحص الأصل</span><span class="workflow-arrow">←</span>
          <span class="workflow-step done">موافقة المدير</span><span class="workflow-arrow">←</span>
          <span class="workflow-step active">إقرار المُحوَّل إليه</span><span class="workflow-arrow">←</span>
          <span class="workflow-step">تحديث السجلات</span>
        </div>
      </div>

      <div class="sig">
        <div>المُسلِّم<small>${t.fromEmployeeName}</small></div>
        <div>المُستلِم<small>${t.toEmployeeName}</small></div>
        <div>المعتمِد<small>${t.approvedBy}</small></div>
        <div>إدارة الأصول</div>
      </div>
    </body></html>`
    const w = window.open("", "_blank"); w?.document.write(html); w?.document.close(); w?.print()
  }

  const conditionChanged = returns.filter(r => r.conditionBefore !== r.conditionAfter).length
  const inspectedCount = returns.filter(r => r.inspected).length
  const damagedCount = returns.filter(r => r.damageNotes).length

  const aiActions: AIQuickAction[] = [
    { id: "overview", label: "تحليل العهد", icon: TrendingUp, color: "text-blue-500", bgColor: "bg-blue-500/10", prompt: "قدم تحليلاً شاملاً لحالة العهد والتوزيع" },
    { id: "tracking", label: "تتبع الحركة", icon: BarChart3, color: "text-emerald-500", bgColor: "bg-emerald-500/10", prompt: "حلل حركة العهد والتسليم والإرجاع" },
    { id: "alerts", label: "تنبيهات ذكية", icon: AlertTriangle, color: "text-amber-500", bgColor: "bg-amber-500/10", prompt: "حدد العهد المتأخرة والمشكلات المحتملة" },
  ]
  const buildContext = (actionId: string) => `الصفحة: تحليلات إرجاع العهد`



  return (
    <Layout title="إرجاع وتحويل العهد" subtitle="إرجاع العهد وتحويلها بين الموظفين مع الفحص والتوثيق ومسار الاعتماد">
      <motion.div className="space-y-5" variants={container} initial="hidden" animate="visible">
        <motion.div className="grid grid-cols-2 sm:grid-cols-3 lg:grid-cols-6 gap-3" variants={item}>
          <StatCard title="إجمالي الإرجاعات" value={returns.length} icon={Archive} variant="blue" />
          <StatCard title="تم الفحص" value={inspectedCount} icon={ClipboardCheck} variant="green" />
          <StatCard title="بتلفيات" value={damagedCount} icon={XCircle} variant="peach" />
          <StatCard title="تغيّرت حالتها" value={conditionChanged} icon={Shield} variant="yellow" />
          <StatCard title="تحويلات" value={transfers.length} icon={ArrowRightLeft} variant="blue" />
          <StatCard title="نسبة الفحص" value={`${returns.length ? Math.round((inspectedCount / returns.length) * 100) : 0}%`} icon={CheckCircle} variant="green" />
        </motion.div>

        <motion.div variants={item}>
          <Tabs value={activeTab} onValueChange={v => { setActiveTab(v); setSelectedIds([]); setSearch("") }} className="space-y-4">
            <div className="flex items-center justify-between flex-wrap gap-3">
              <TabsList>
                <TabsTrigger value="returns" className="gap-1.5"><Archive className="h-3.5 w-3.5" /> الإرجاعات ({returns.length})</TabsTrigger>
                <TabsTrigger value="transfers" className="gap-1.5"><ArrowRightLeft className="h-3.5 w-3.5" /> التحويلات ({transfers.length})</TabsTrigger>
              </TabsList>
              <div className="flex gap-2 flex-wrap">
                {selectedIds.length > 0 && (
                  <Button variant="destructive" size="sm" onClick={handleBulkDelete} className="gap-1.5">
                    <Trash2 className="h-3.5 w-3.5" /> حذف ({selectedIds.length})
                  </Button>
                )}
                <div className="relative min-w-[200px]">
                  <Search className="absolute right-3 top-1/2 -translate-y-1/2 h-4 w-4 text-muted-foreground" />
                  <Input placeholder="بحث..." value={search} onChange={e => setSearch(e.target.value)} className="pr-9" />
                </div>
                {activeTab === "returns" && (
                  <>
                    <Select value={conditionFilter} onValueChange={setConditionFilter}>
                      <SelectTrigger className="w-[110px]"><SelectValue placeholder="الحالة" /></SelectTrigger>
                      <SelectContent>
                        <SelectItem value="all">الكل</SelectItem>
                        <SelectItem value="ممتاز">ممتاز</SelectItem>
                        <SelectItem value="جيد">جيد</SelectItem>
                        <SelectItem value="مقبول">مقبول</SelectItem>
                        <SelectItem value="تالف">تالف</SelectItem>
                      </SelectContent>
                    </Select>
                    <Select value={inspectionFilter} onValueChange={setInspectionFilter}>
                      <SelectTrigger className="w-[110px]"><SelectValue placeholder="الفحص" /></SelectTrigger>
                      <SelectContent>
                        <SelectItem value="all">الكل</SelectItem>
                        <SelectItem value="yes">تم الفحص</SelectItem>
                        <SelectItem value="no">لم يُفحص</SelectItem>
                      </SelectContent>
                    </Select>
                  </>
                )}
                {activeTab === "transfers" && (
                  <Select value={reasonFilter} onValueChange={setReasonFilter}>
                    <SelectTrigger className="w-[130px]"><SelectValue placeholder="السبب" /></SelectTrigger>
                    <SelectContent>
                      <SelectItem value="all">الكل</SelectItem>
                      <SelectItem value="نقل إداري">نقل إداري</SelectItem>
                      <SelectItem value="ترقية">ترقية</SelectItem>
                      <SelectItem value="إعارة مؤقتة">إعارة مؤقتة</SelectItem>
                      <SelectItem value="إحلال">إحلال</SelectItem>
                      <SelectItem value="إعادة توزيع">إعادة توزيع</SelectItem>
                    </SelectContent>
                  </Select>
                )}
                <Button variant="outline" size="sm" onClick={exportCSV} className="gap-1.5"><Download className="h-3.5 w-3.5" /> تصدير</Button>
                {activeTab === "returns" ? (
                  <Button onClick={() => setFormOpen(true)} className="gap-1.5"><Plus className="h-4 w-4" /> إرجاع عهدة</Button>
                ) : (
                  <Button onClick={() => setTransferOpen(true)} className="gap-1.5"><ArrowRightLeft className="h-4 w-4" /> تحويل عهدة</Button>
                )}
              </div>
            </div>

            <TabsContent value="returns">
              <Card className="shadow-sm">
                <CardContent className="pt-5">
                  <Table>
                    <TableHeader><TableRow>
                      <TableHead className="w-8"><input type="checkbox" className="rounded" checked={selectedIds.length === filteredReturns.length && filteredReturns.length > 0} onChange={e => setSelectedIds(e.target.checked ? filteredReturns.map(r => r.id) : [])} /></TableHead>
                      <TableHead className="text-right">الرقم</TableHead><TableHead className="text-right">الأصل</TableHead><TableHead className="text-right">الموظف</TableHead>
                      <TableHead className="text-right">تاريخ الإرجاع</TableHead><TableHead className="text-right">المستلم</TableHead>
                      <TableHead className="text-right">قبل</TableHead><TableHead className="text-right">بعد</TableHead>
                      <TableHead className="text-right">فحص</TableHead><TableHead className="text-right">إجراءات</TableHead>
                    </TableRow></TableHeader>
                    <TableBody>
                      {filteredReturns.length === 0 && (
                        <TableRow><TableCell colSpan={10} className="text-center py-10 text-muted-foreground">لا توجد نتائج</TableCell></TableRow>
                      )}
                      {filteredReturns.map((r, i) => (
                        <motion.tr key={r.id} initial={{ opacity: 0, x: -8 }} animate={{ opacity: 1, x: 0 }} transition={{ delay: i * 0.03 }}
                          className={`border-b transition-colors hover:bg-muted/50 cursor-pointer ${selectedIds.includes(r.id) ? "bg-primary/5" : ""}`}>
                          <TableCell onClick={e => e.stopPropagation()}>
                            <input type="checkbox" className="rounded" checked={selectedIds.includes(r.id)} onChange={() => toggleSelect(r.id)} />
                          </TableCell>
                          <TableCell className="font-mono text-primary text-xs" onClick={() => setDetailItem(r)}>{r.id}</TableCell>
                          <TableCell className="font-medium text-sm" onClick={() => setDetailItem(r)}>{r.assetName}</TableCell>
                          <TableCell onClick={() => setDetailItem(r)}>{r.employeeName}</TableCell>
                          <TableCell className="text-xs" onClick={() => setDetailItem(r)}>{formatDate(r.returnDate)}</TableCell>
                          <TableCell onClick={() => setDetailItem(r)}>{r.receivedBy}</TableCell>
                          <TableCell onClick={() => setDetailItem(r)}><Badge className={getConditionColor(r.conditionBefore)}>{r.conditionBefore}</Badge></TableCell>
                          <TableCell onClick={() => setDetailItem(r)}>
                            <Badge className={getConditionColor(r.conditionAfter)}>{r.conditionAfter}</Badge>
                            {r.conditionBefore !== r.conditionAfter && <span className="text-warning text-[10px] mr-1">⚠️</span>}
                          </TableCell>
                          <TableCell onClick={() => setDetailItem(r)}>
                            {r.inspected ? <span className="text-success flex items-center gap-0.5"><CheckCircle className="h-3.5 w-3.5" /></span> : <span className="text-muted-foreground">—</span>}
                          </TableCell>
                          <TableCell>
                            <div className="flex gap-1" onClick={e => e.stopPropagation()}>
                              <RowActionsMenu
                                onView={() => setDetailItem(r)}
                                onPrint={() => printReturn(r)}
                                onDelete={() => setDeleteTarget({ type: "return", id: r.id })}
                              />
                            </div>
                          </TableCell>
                        </motion.tr>
                      ))}
                    </TableBody>
                  </Table>
                </CardContent>
              </Card>
            </TabsContent>

            <TabsContent value="transfers">
              <Card className="shadow-sm">
                <CardContent className="pt-5">
                  <Table>
                    <TableHeader><TableRow>
                      <TableHead className="w-8"><input type="checkbox" className="rounded" checked={selectedIds.length === filteredTransfers.length && filteredTransfers.length > 0} onChange={e => setSelectedIds(e.target.checked ? filteredTransfers.map(t => t.id) : [])} /></TableHead>
                      <TableHead className="text-right">الرقم</TableHead><TableHead className="text-right">الأصل</TableHead>
                      <TableHead className="text-right">من</TableHead><TableHead className="text-right">إلى</TableHead>
                      <TableHead className="text-right">القسم الجديد</TableHead><TableHead className="text-right">السبب</TableHead>
                      <TableHead className="text-right">التاريخ</TableHead><TableHead className="text-right">الحالة</TableHead>
                      <TableHead className="text-right">إجراءات</TableHead>
                    </TableRow></TableHeader>
                    <TableBody>
                      {filteredTransfers.length === 0 && (
                        <TableRow><TableCell colSpan={10} className="text-center py-10 text-muted-foreground">لا توجد تحويلات</TableCell></TableRow>
                      )}
                      {filteredTransfers.map((t, i) => (
                        <motion.tr key={t.id} initial={{ opacity: 0, x: -8 }} animate={{ opacity: 1, x: 0 }} transition={{ delay: i * 0.03 }}
                          className={`border-b transition-colors hover:bg-muted/50 cursor-pointer ${selectedIds.includes(t.id) ? "bg-primary/5" : ""}`}>
                          <TableCell onClick={e => e.stopPropagation()}>
                            <input type="checkbox" className="rounded" checked={selectedIds.includes(t.id)} onChange={() => toggleSelect(t.id)} />
                          </TableCell>
                          <TableCell className="font-mono text-primary text-xs" onClick={() => setDetailTransfer(t)}>{t.id}</TableCell>
                          <TableCell className="font-medium text-sm" onClick={() => setDetailTransfer(t)}>{t.assetName}</TableCell>
                          <TableCell className="text-sm" onClick={() => setDetailTransfer(t)}>{t.fromEmployeeName}</TableCell>
                          <TableCell className="text-sm" onClick={() => setDetailTransfer(t)}>{t.toEmployeeName}</TableCell>
                          <TableCell className="text-xs" onClick={() => setDetailTransfer(t)}>{t.toDepartment}</TableCell>
                          <TableCell onClick={() => setDetailTransfer(t)}><Badge variant="outline" className="text-[10px]">{t.reason}</Badge></TableCell>
                          <TableCell className="text-xs" onClick={() => setDetailTransfer(t)}>{formatDate(t.transferDate)}</TableCell>
                          <TableCell onClick={() => setDetailTransfer(t)}><Badge className={getConditionColor(t.condition)}>{t.condition}</Badge></TableCell>
                          <TableCell>
                            <div className="flex gap-1" onClick={e => e.stopPropagation()}>
                              <RowActionsMenu
                                onView={() => setDetailTransfer(t)}
                                onPrint={() => printTransfer(t)}
                                onDelete={() => setDeleteTarget({ type: "transfer", id: t.id })}
                              />
                            </div>
                          </TableCell>
                        </motion.tr>
                      ))}
                    </TableBody>
                  </Table>
                </CardContent>
              </Card>
            </TabsContent>
          </Tabs>
        </motion.div>
      </motion.div>

      {/* Return Detail Sheet */}
      <Sheet open={!!detailItem} onOpenChange={() => setDetailItem(null)}>
        <SheetContent side="left" className="w-[450px] overflow-y-auto">
          {detailItem && (
            <>
              <SheetHeader><SheetTitle className="text-right">تفاصيل الإرجاع — {detailItem.id}</SheetTitle></SheetHeader>
              <div className="mt-5 space-y-4">
                {/* Condition change */}
                <div className="flex gap-3 justify-center items-center py-3 bg-muted/30 rounded-xl border">
                  <div className="text-center">
                    <p className="text-[10px] text-muted-foreground mb-1">قبل</p>
                    <Badge className={getConditionColor(detailItem.conditionBefore)}>{detailItem.conditionBefore}</Badge>
                  </div>
                  <span className="text-lg text-muted-foreground">→</span>
                  <div className="text-center">
                    <p className="text-[10px] text-muted-foreground mb-1">بعد</p>
                    <Badge className={getConditionColor(detailItem.conditionAfter)}>{detailItem.conditionAfter}</Badge>
                  </div>
                </div>
                {detailItem.conditionBefore !== detailItem.conditionAfter && (
                  <div className="bg-warning/10 border border-warning/30 rounded-lg p-2.5 text-xs text-warning text-center flex items-center justify-center gap-1.5">
                    <Shield className="h-3.5 w-3.5" /> تغيرت حالة الأصل — يتطلب مراجعة
                  </div>
                )}
                <Separator />
                <DetailField icon={Package} label="الأصل" value={detailItem.assetName} />
                <DetailField icon={User} label="الموظف" value={detailItem.employeeName} />
                <DetailField icon={Calendar} label="تاريخ الإرجاع" value={formatDate(detailItem.returnDate)} />
                <DetailField icon={User} label="المستلم (أمين العهد)" value={detailItem.receivedBy} />
                <Separator />
                <DetailField icon={ClipboardCheck} label="الفحص" value={
                  detailItem.inspected
                    ? <span className="text-success flex items-center gap-1"><CheckCircle className="h-3.5 w-3.5" /> تم الفحص — {detailItem.inspectedBy || ""}</span>
                    : <span className="text-muted-foreground">لم يُفحص</span>
                } />
                {detailItem.damageNotes && (
                  <div className="bg-warning/10 border border-warning/30 rounded-lg p-3 text-xs">
                    <p className="font-bold text-warning mb-1 flex items-center gap-1"><FileText className="h-3.5 w-3.5" /> ملاحظات / أضرار</p>
                    <p>{detailItem.damageNotes}</p>
                  </div>
                )}

                {/* Workflow in detail */}
                <div className="border rounded-lg p-3">
                  <p className="text-[10px] text-muted-foreground font-semibold mb-2">مسار العمل</p>
                  <div className="space-y-2">
                    {["طلب إرجاع", "فحص الأصل", "تقييم الحالة", "اعتماد المستلم", "تحديث السجلات"].map((s, i) => (
                      <div key={i} className="flex items-center gap-2">
                        <div className={`w-5 h-5 rounded-full flex items-center justify-center text-[10px] ${
                          i <= 3 ? "bg-success text-success-foreground" : "bg-muted text-muted-foreground"
                        }`}>
                          {i <= 3 ? <CheckCircle className="h-3 w-3" /> : (i + 1)}
                        </div>
                        <span className={`text-xs ${i <= 3 ? "font-medium" : "text-muted-foreground"}`}>{s}</span>
                      </div>
                    ))}
                  </div>
                </div>

                <Separator />
                <div className="flex gap-2">
                  <Button className="flex-1 gap-2" variant="outline" onClick={() => printReturn(detailItem)}>
                    <Printer className="h-4 w-4" /> طباعة الإيصال
                  </Button>
                  <Button variant="destructive" size="icon" onClick={() => { setDeleteTarget({ type: "return", id: detailItem.id }); setDetailItem(null) }}>
                    <Trash2 className="h-4 w-4" />
                  </Button>
                </div>
              </div>
            </>
          )}
        </SheetContent>
      </Sheet>

      {/* Transfer Detail Sheet */}
      <Sheet open={!!detailTransfer} onOpenChange={() => setDetailTransfer(null)}>
        <SheetContent side="left" className="w-[450px] overflow-y-auto">
          {detailTransfer && (
            <>
              <SheetHeader><SheetTitle className="text-right">تفاصيل التحويل — {detailTransfer.id}</SheetTitle></SheetHeader>
              <div className="mt-5 space-y-4">
                <Badge className={getConditionColor(detailTransfer.condition)}>{detailTransfer.condition}</Badge>
                <Separator />
                <DetailField icon={Package} label="الأصل" value={detailTransfer.assetName} />

                {/* Transfer visualization */}
                <div className="bg-muted/30 rounded-xl p-4 border space-y-3">
                  <div className="flex items-center justify-between">
                    <div className="text-center flex-1 bg-background rounded-lg p-3 border">
                      <p className="text-[10px] text-muted-foreground">من</p>
                      <p className="text-sm font-bold">{detailTransfer.fromEmployeeName}</p>
                      <p className="text-[10px] text-muted-foreground">{detailTransfer.fromDepartment}</p>
                    </div>
                    <ArrowRightLeft className="h-5 w-5 text-primary mx-3 shrink-0" />
                    <div className="text-center flex-1 bg-background rounded-lg p-3 border border-primary/30">
                      <p className="text-[10px] text-muted-foreground">إلى</p>
                      <p className="text-sm font-bold text-primary">{detailTransfer.toEmployeeName}</p>
                      <p className="text-[10px] text-muted-foreground">{detailTransfer.toDepartment}</p>
                    </div>
                  </div>
                </div>

                <DetailField icon={Calendar} label="تاريخ التحويل" value={formatDate(detailTransfer.transferDate)} />
                <DetailField icon={FileText} label="السبب" value={<Badge variant="outline">{detailTransfer.reason}</Badge>} />
                <DetailField icon={Shield} label="المعتمِد" value={detailTransfer.approvedBy} />
                {detailTransfer.notes && <DetailField icon={FileText} label="ملاحظات" value={detailTransfer.notes} />}

                {/* Workflow */}
                <div className="border rounded-lg p-3">
                  <p className="text-[10px] text-muted-foreground font-semibold mb-2">مسار العمل</p>
                  <div className="space-y-2">
                    {["طلب تحويل", "فحص الأصل", "موافقة المدير", "إقرار المُحوَّل إليه", "تحديث السجلات"].map((s, i) => (
                      <div key={i} className="flex items-center gap-2">
                        <div className={`w-5 h-5 rounded-full flex items-center justify-center text-[10px] ${
                          i <= 3 ? "bg-success text-success-foreground" : "bg-muted text-muted-foreground"
                        }`}>
                          {i <= 3 ? <CheckCircle className="h-3 w-3" /> : (i + 1)}
                        </div>
                        <span className={`text-xs ${i <= 3 ? "font-medium" : "text-muted-foreground"}`}>{s}</span>
                      </div>
                    ))}
                  </div>
                </div>

                <Separator />
                <div className="flex gap-2">
                  <Button className="flex-1 gap-2" variant="outline" onClick={() => printTransfer(detailTransfer)}>
                    <Printer className="h-4 w-4" /> طباعة المحضر
                  </Button>
                  <Button variant="destructive" size="icon" onClick={() => { setDeleteTarget({ type: "transfer", id: detailTransfer.id }); setDetailTransfer(null) }}>
                    <Trash2 className="h-4 w-4" />
                  </Button>
                </div>
              </div>
            </>
          )}
        </SheetContent>
      </Sheet>

      <CustodyReturnFormDialog open={formOpen} onOpenChange={setFormOpen} onSave={handleSaveReturn} handovers={handovers} />
      <CustodyTransferFormDialog open={transferOpen} onOpenChange={setTransferOpen} onSave={handleSaveTransfer} handovers={handovers} />

      <ConfirmDialog
        open={!!deleteTarget}
        onOpenChange={() => setDeleteTarget(null)}
        title="تأكيد الحذف"
        description="هل أنت متأكد من حذف هذا السجل؟ لا يمكن التراجع عن هذا الإجراء."
        onConfirm={handleDelete}
      />

      <CustodyAIPanel context={`إرجاعات: ${returns.length}, تحويلات: ${transfers.length}, بتلفيات: ${damagedCount}, نسبة الفحص: ${returns.length ? Math.round((inspectedCount / returns.length) * 100) : 0}%`} />
        <PageAIAnalysisPanel title="تحليلات إرجاع العهد" actions={aiActions} buildContext={buildContext} />
      </Layout>
  )
}

function DetailField({ icon: Icon, label, value }: { icon: any; label: string; value: React.ReactNode }) {
  return (
    <div className="flex items-start gap-3 py-1.5">
      <Icon className="h-4 w-4 text-muted-foreground mt-0.5 shrink-0" />
      <div>
        <p className="text-[10px] text-muted-foreground">{label}</p>
        <div className="text-sm font-medium">{value}</div>
      </div>
    </div>
  )
}
