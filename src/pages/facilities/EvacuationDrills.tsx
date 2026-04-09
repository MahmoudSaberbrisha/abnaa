import { useState, useMemo, useEffect } from "react"
import { Layout } from "@/components/Layout"
import { Card, CardContent, CardHeader, CardTitle } from "@/components/ui/card"
import { Badge } from "@/components/ui/badge"
import { Button } from "@/components/ui/button"
import { Input } from "@/components/ui/input"
import { Label } from "@/components/ui/label"
import { Textarea } from "@/components/ui/textarea"
import { Select, SelectContent, SelectItem, SelectTrigger, SelectValue } from "@/components/ui/select"
import { Dialog, DialogContent, DialogHeader, DialogTitle } from "@/components/ui/dialog"
import { Table, TableBody, TableCell, TableHead, TableHeader, TableRow } from "@/components/ui/table"
import { StatCard } from "@/components/StatCard"
import { 
  Shield, Plus, Search, Eye, Calendar, Users, Clock, 
  CheckCircle2, AlertTriangle, MapPin, Timer, FileText, Printer, BarChart3, TrendingUp} from "lucide-react"
import { toast } from "@/components/ui/sonner"
import { cn } from "@/lib/utils"
import { motion } from "framer-motion"
import { RowActionsMenu } from "@/components/RowActionsMenu"
import { ConfirmDialog } from "@/components/ConfirmDialog"
import { useEvacuationDrills, useAddEvacuationDrill } from "@/hooks/useFacilitiesData"
import { PageAIAnalysisPanel, type AIQuickAction } from "@/components/fixed-assets/PageAIAnalysisPanel"

interface EvacuationDrill {
  id: string
  facility: string
  date: string
  time: string
  type: "مخطط" | "مفاجئ" | "تدريبي"
  scenario: string
  participants: number
  evacuationTime: number // بالدقائق
  targetTime: number
  assemblyPoint: string
  supervisor: string
  status: "مكتمل" | "مجدول" | "ملغي"
  result: "ناجح" | "يحتاج تحسين" | "فاشل" | "-"
  findings: string[]
  correctiveActions: string[]
  notes: string
}

const initialDrills: EvacuationDrill[] = [
  {
    id: "EVD-001", facility: "المبنى الرئيسي", date: "2026-02-20", time: "10:00",
    type: "مخطط", scenario: "حريق في الطابق الأرضي", participants: 85, evacuationTime: 4.5, targetTime: 5,
    assemblyPoint: "ساحة المبنى الأمامية", supervisor: "م. سلطان الشهري", status: "مكتمل", result: "ناجح",
    findings: ["تم الإخلاء في الوقت المحدد", "جميع المخارج تعمل بشكل سليم"],
    correctiveActions: [], notes: "تمرين ناجح - التزام كامل من الموظفين"
  },
  {
    id: "EVD-002", facility: "مبنى الأكاديمية", date: "2026-01-15", time: "14:30",
    type: "مفاجئ", scenario: "تسرب غاز", participants: 120, evacuationTime: 7.2, targetTime: 5,
    assemblyPoint: "الملعب الخارجي", supervisor: "أ. نورة السعيد", status: "مكتمل", result: "يحتاج تحسين",
    findings: ["تأخر في إخلاء الطابق الثاني", "بعض الموظفين لم يتجهوا لنقطة التجمع"],
    correctiveActions: ["إعادة تدريب موظفي الطابق الثاني", "تحديث لوحات الإرشاد"], notes: ""
  },
  {
    id: "EVD-003", facility: "المبنى الرئيسي", date: "2026-03-15", time: "09:00",
    type: "تدريبي", scenario: "زلزال", participants: 0, evacuationTime: 0, targetTime: 5,
    assemblyPoint: "ساحة المبنى الأمامية", supervisor: "م. سلطان الشهري", status: "مجدول", result: "-",
    findings: [], correctiveActions: [], notes: "تمرين مقرر - بالتنسيق مع الدفاع المدني"
  },
  {
    id: "EVD-004", facility: "المستودع المركزي", date: "2025-12-10", time: "11:00",
    type: "مخطط", scenario: "حريق كهربائي", participants: 25, evacuationTime: 2.8, targetTime: 3,
    assemblyPoint: "بوابة المستودع الخارجية", supervisor: "م. فهد الحربي", status: "مكتمل", result: "ناجح",
    findings: ["إخلاء سريع ومنظم"], correctiveActions: [], notes: ""
  },
]

export default function EvacuationDrills() {
  const drillsQuery = useEvacuationDrills()
  const addDrill = useAddEvacuationDrill()
  const [drills, setDrills] = useState(initialDrills)

  useEffect(() => {
    if (drillsQuery.data && drillsQuery.data.length > 0) {
      const dbDrills = drillsQuery.data.map((d: any) => ({
        id: d.drill_number || d.id,
        facility: d.facility || "",
        date: d.drill_date || d.created_at?.split("T")[0] || "",
        time: d.start_time || "",
        type: (d.drill_type || "مخطط") as EvacuationDrill["type"],
        scenario: d.scenario || "",
        participants: d.participants_count || 0,
        evacuationTime: d.evacuation_time_seconds ? Math.round(d.evacuation_time_seconds / 60 * 10) / 10 : 0,
        targetTime: 5,
        assemblyPoint: d.assembly_point || "",
        supervisor: d.coordinator || "",
        status: (d.status || "مكتمل") as EvacuationDrill["status"],
        result: (d.overall_rating || "-") as EvacuationDrill["result"],
        findings: Array.isArray(d.issues_found) ? d.issues_found : [],
        correctiveActions: Array.isArray(d.recommendations) ? d.recommendations : [],
        notes: d.notes || "",
      }))
      setDrills(dbDrills)
    }
  }, [drillsQuery.data])
  const [search, setSearch] = useState("")
  const [filterStatus, setFilterStatus] = useState("all")
  const [selectedDrill, setSelectedDrill] = useState<EvacuationDrill | null>(null)
  const [showDetails, setShowDetails] = useState(false)
  const [showForm, setShowForm] = useState(false)
  const [editDrill, setEditDrill] = useState<EvacuationDrill | null>(null)
  const [deleteId, setDeleteId] = useState<string | null>(null)

  const filtered = useMemo(() => {
    return drills.filter(d => {
      if (search && !d.facility.includes(search) && !d.scenario.includes(search) && !d.id.includes(search)) return false
      if (filterStatus !== "all" && d.status !== filterStatus) return false
      return true
    })
  }, [drills, search, filterStatus])

  const stats = useMemo(() => {
    const completed = drills.filter(d => d.status === "مكتمل")
    const successful = completed.filter(d => d.result === "ناجح").length
    const avgTime = completed.length > 0 ? completed.reduce((s, d) => s + d.evacuationTime, 0) / completed.length : 0
    const totalParticipants = completed.reduce((s, d) => s + d.participants, 0)
    return { total: drills.length, completed: completed.length, successful, avgTime: Math.round(avgTime * 10) / 10, totalParticipants, scheduled: drills.filter(d => d.status === "مجدول").length }
  }, [drills])

  const resultColor = (r: string) => {
    if (r === "ناجح") return "bg-success/15 text-success border-success/30"
    if (r === "يحتاج تحسين") return "bg-warning/15 text-warning border-warning/30"
    if (r === "فاشل") return "bg-destructive/15 text-destructive border-destructive/30"
    return "bg-muted text-muted-foreground"
  }

  const statusColor = (s: string) => {
    if (s === "مكتمل") return "bg-success/15 text-success border-success/30"
    if (s === "مجدول") return "bg-info/15 text-info border-info/30"
    return "bg-muted text-muted-foreground"
  }

  const handleSave = (ev: React.FormEvent<HTMLFormElement>) => {
    ev.preventDefault()
    const fd = new FormData(ev.currentTarget)
    const drillId = editDrill?.id || `EVD-${String(drills.length + 1).padStart(3, '0')}`
    const drill: EvacuationDrill = {
      id: drillId,
      facility: fd.get("facility") as string,
      date: fd.get("date") as string,
      time: fd.get("time") as string,
      type: fd.get("type") as EvacuationDrill["type"],
      scenario: fd.get("scenario") as string,
      participants: Number(fd.get("participants")) || 0,
      evacuationTime: Number(fd.get("evacuationTime")) || 0,
      targetTime: Number(fd.get("targetTime")) || 5,
      assemblyPoint: fd.get("assemblyPoint") as string,
      supervisor: fd.get("supervisor") as string,
      status: fd.get("status") as EvacuationDrill["status"],
      result: fd.get("result") as EvacuationDrill["result"],
      findings: (fd.get("findings") as string || "").split("\n").filter(Boolean),
      correctiveActions: (fd.get("correctiveActions") as string || "").split("\n").filter(Boolean),
      notes: fd.get("notes") as string || "",
    }
    if (editDrill) {
      setDrills(prev => prev.map(d => d.id === editDrill.id ? drill : d))
      toast.success("تم تحديث التمرين بنجاح")
    } else {
      addDrill.mutate({
        drill_number: drillId,
        facility: drill.facility,
        drill_type: drill.type,
        drill_date: drill.date,
        start_time: drill.time,
        evacuation_time_seconds: Math.round(drill.evacuationTime * 60),
        participants_count: drill.participants,
        scenario: drill.scenario,
        assembly_point: drill.assemblyPoint,
        coordinator: drill.supervisor,
        status: drill.status,
        overall_rating: drill.result,
        issues_found: drill.findings,
        recommendations: drill.correctiveActions,
        notes: drill.notes,
      })
      setDrills(prev => [drill, ...prev])
      toast.success("تم إضافة التمرين بنجاح")
    }
    setShowForm(false)
    setEditDrill(null)
  }

  const aiActions: AIQuickAction[] = [
    { id: "overview", label: "نظرة عامة", icon: TrendingUp, color: "text-blue-500", bgColor: "bg-blue-500/10", prompt: "قدم تحليلاً شاملاً لبيانات المرافق مع توصيات" },
    { id: "efficiency", label: "تحليل الكفاءة", icon: BarChart3, color: "text-emerald-500", bgColor: "bg-emerald-500/10", prompt: "حلل كفاءة العمليات وحدد فرص التحسين" },
    { id: "risks", label: "تقييم المخاطر", icon: AlertTriangle, color: "text-red-500", bgColor: "bg-red-500/10", prompt: "حدد المخاطر المحتملة وقدم خطط التخفيف" },
  ]
  const buildContext = (actionId: string) => `الصفحة: تحليلات تمارين الإخلاء`



  return (
    <Layout title="تدريبات الإخلاء" subtitle="توثيق ومتابعة تمارين الإخلاء وخطط الطوارئ">
      <div className="space-y-6" dir="rtl">
        {/* KPIs */}
        <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-4">
          <StatCard title="إجمالي التمارين" value={stats.total} icon={Shield} variant="blue"
            subStats={[{ label: "مكتمل", value: stats.completed }, { label: "مجدول", value: stats.scheduled }]}
          />
          <StatCard title="نسبة النجاح" value={stats.completed > 0 ? `${Math.round((stats.successful / stats.completed) * 100)}%` : '-'} icon={CheckCircle2} variant="green" />
          <StatCard title="متوسط زمن الإخلاء" value={`${stats.avgTime} دقيقة`} icon={Timer} variant="yellow" />
          <StatCard title="إجمالي المشاركين" value={stats.totalParticipants} icon={Users} variant="peach" />
        </div>

        {/* Controls */}
        <div className="flex flex-wrap gap-3 items-center">
          <div className="relative flex-1 min-w-[200px] max-w-sm">
            <Search className="absolute right-3 top-1/2 -translate-y-1/2 h-4 w-4 text-muted-foreground" />
            <Input placeholder="بحث..." value={search} onChange={e => setSearch(e.target.value)} className="pr-9" />
          </div>
          <Select value={filterStatus} onValueChange={setFilterStatus}>
            <SelectTrigger className="w-[140px]"><SelectValue /></SelectTrigger>
            <SelectContent>
              <SelectItem value="all">جميع الحالات</SelectItem>
              <SelectItem value="مكتمل">مكتمل</SelectItem>
              <SelectItem value="مجدول">مجدول</SelectItem>
              <SelectItem value="ملغي">ملغي</SelectItem>
            </SelectContent>
          </Select>
          <Button onClick={() => { setEditDrill(null); setShowForm(true) }}><Plus className="h-4 w-4 ml-1" /> تمرين جديد</Button>
        </div>

        {/* Table */}
        <Card className="shadow-elegant">
          <CardContent className="p-0">
            <Table>
              <TableHeader>
                <TableRow>
                  <TableHead className="text-right">الرقم</TableHead>
                  <TableHead className="text-right">المرفق</TableHead>
                  <TableHead className="text-right">التاريخ</TableHead>
                  <TableHead className="text-right">النوع</TableHead>
                  <TableHead className="text-right">السيناريو</TableHead>
                  <TableHead className="text-right">زمن الإخلاء</TableHead>
                  <TableHead className="text-right">النتيجة</TableHead>
                  <TableHead className="text-right">الحالة</TableHead>
                  <TableHead className="text-right w-10"></TableHead>
                </TableRow>
              </TableHeader>
              <TableBody>
                {filtered.map(d => (
                  <TableRow key={d.id} className="cursor-pointer hover:bg-muted/40" onClick={() => { setSelectedDrill(d); setShowDetails(true) }}>
                    <TableCell className="font-mono text-xs">{d.id}</TableCell>
                    <TableCell>{d.facility}</TableCell>
                    <TableCell className="text-xs">{d.date}</TableCell>
                    <TableCell><Badge variant="outline" className="text-xs">{d.type}</Badge></TableCell>
                    <TableCell className="text-xs max-w-[200px] truncate">{d.scenario}</TableCell>
                    <TableCell>{d.evacuationTime > 0 ? `${d.evacuationTime} د` : '-'}</TableCell>
                    <TableCell><Badge variant="outline" className={cn("text-xs", resultColor(d.result))}>{d.result}</Badge></TableCell>
                    <TableCell><Badge variant="outline" className={cn("text-xs", statusColor(d.status))}>{d.status}</Badge></TableCell>
                    <TableCell onClick={e => e.stopPropagation()}>
                      <RowActionsMenu
                        onView={() => { setSelectedDrill(d); setShowDetails(true) }}
                        onEdit={() => { setEditDrill(d); setShowForm(true) }}
                        onDelete={() => setDeleteId(d.id)}
                      />
                    </TableCell>
                  </TableRow>
                ))}
                {filtered.length === 0 && (
                  <TableRow><TableCell colSpan={9} className="text-center py-8 text-muted-foreground">لا توجد نتائج</TableCell></TableRow>
                )}
              </TableBody>
            </Table>
          </CardContent>
        </Card>

        {/* Details Dialog */}
        <Dialog open={showDetails} onOpenChange={setShowDetails}>
          <DialogContent className="max-w-lg" dir="rtl">
            <DialogHeader><DialogTitle>تفاصيل تمرين الإخلاء — {selectedDrill?.id}</DialogTitle></DialogHeader>
            {selectedDrill && (
              <div className="space-y-4 text-sm">
                <div className="grid grid-cols-2 gap-3">
                  <div><p className="text-xs text-muted-foreground">المرفق</p><p className="font-medium">{selectedDrill.facility}</p></div>
                  <div><p className="text-xs text-muted-foreground">التاريخ</p><p className="font-medium">{selectedDrill.date} - {selectedDrill.time}</p></div>
                  <div><p className="text-xs text-muted-foreground">النوع</p><Badge variant="outline">{selectedDrill.type}</Badge></div>
                  <div><p className="text-xs text-muted-foreground">المشرف</p><p className="font-medium">{selectedDrill.supervisor}</p></div>
                  <div><p className="text-xs text-muted-foreground">السيناريو</p><p className="font-medium">{selectedDrill.scenario}</p></div>
                  <div><p className="text-xs text-muted-foreground">نقطة التجمع</p><p className="font-medium">{selectedDrill.assemblyPoint}</p></div>
                  <div><p className="text-xs text-muted-foreground">عدد المشاركين</p><p className="font-medium">{selectedDrill.participants}</p></div>
                  <div><p className="text-xs text-muted-foreground">زمن الإخلاء</p><p className="font-medium">{selectedDrill.evacuationTime > 0 ? `${selectedDrill.evacuationTime} دقيقة (الهدف: ${selectedDrill.targetTime} د)` : '-'}</p></div>
                  <div><p className="text-xs text-muted-foreground">النتيجة</p><Badge variant="outline" className={resultColor(selectedDrill.result)}>{selectedDrill.result}</Badge></div>
                  <div><p className="text-xs text-muted-foreground">الحالة</p><Badge variant="outline" className={statusColor(selectedDrill.status)}>{selectedDrill.status}</Badge></div>
                </div>
                {selectedDrill.findings.length > 0 && (
                  <div><p className="text-xs text-muted-foreground mb-1">الملاحظات</p>
                    <ul className="list-disc pr-4 space-y-1">{selectedDrill.findings.map((f, i) => <li key={i}>{f}</li>)}</ul>
                  </div>
                )}
                {selectedDrill.correctiveActions.length > 0 && (
                  <div><p className="text-xs text-muted-foreground mb-1">الإجراءات التصحيحية</p>
                    <ul className="list-disc pr-4 space-y-1">{selectedDrill.correctiveActions.map((a, i) => <li key={i}>{a}</li>)}</ul>
                  </div>
                )}
                {selectedDrill.notes && <div><p className="text-xs text-muted-foreground mb-1">ملاحظات</p><p>{selectedDrill.notes}</p></div>}
              </div>
            )}
          </DialogContent>
        </Dialog>

        {/* Form Dialog */}
        <Dialog open={showForm} onOpenChange={v => { setShowForm(v); if (!v) setEditDrill(null) }}>
          <DialogContent className="max-w-lg max-h-[85vh] overflow-y-auto" dir="rtl">
            <DialogHeader><DialogTitle>{editDrill ? "تعديل تمرين" : "إضافة تمرين إخلاء جديد"}</DialogTitle></DialogHeader>
            <form onSubmit={handleSave} className="space-y-4">
              <div className="grid grid-cols-2 gap-4">
                <div className="space-y-2"><Label>المرفق *</Label><Input name="facility" defaultValue={editDrill?.facility} required /></div>
                <div className="space-y-2"><Label>التاريخ *</Label><Input name="date" type="date" defaultValue={editDrill?.date} required /></div>
                <div className="space-y-2"><Label>الوقت *</Label><Input name="time" type="time" defaultValue={editDrill?.time} required /></div>
                <div className="space-y-2"><Label>النوع</Label>
                  <Select name="type" defaultValue={editDrill?.type || "مخطط"}>
                    <SelectTrigger><SelectValue /></SelectTrigger>
                    <SelectContent>
                      <SelectItem value="مخطط">مخطط</SelectItem>
                      <SelectItem value="مفاجئ">مفاجئ</SelectItem>
                      <SelectItem value="تدريبي">تدريبي</SelectItem>
                    </SelectContent>
                  </Select>
                </div>
                <div className="space-y-2 col-span-2"><Label>السيناريو *</Label><Input name="scenario" defaultValue={editDrill?.scenario} required /></div>
                <div className="space-y-2"><Label>نقطة التجمع</Label><Input name="assemblyPoint" defaultValue={editDrill?.assemblyPoint} /></div>
                <div className="space-y-2"><Label>المشرف</Label><Input name="supervisor" defaultValue={editDrill?.supervisor} /></div>
                <div className="space-y-2"><Label>عدد المشاركين</Label><Input name="participants" type="number" defaultValue={editDrill?.participants || 0} /></div>
                <div className="space-y-2"><Label>زمن الإخلاء (دقيقة)</Label><Input name="evacuationTime" type="number" step="0.1" defaultValue={editDrill?.evacuationTime || 0} /></div>
                <div className="space-y-2"><Label>الزمن المستهدف (دقيقة)</Label><Input name="targetTime" type="number" defaultValue={editDrill?.targetTime || 5} /></div>
                <div className="space-y-2"><Label>الحالة</Label>
                  <Select name="status" defaultValue={editDrill?.status || "مجدول"}>
                    <SelectTrigger><SelectValue /></SelectTrigger>
                    <SelectContent>
                      <SelectItem value="مكتمل">مكتمل</SelectItem>
                      <SelectItem value="مجدول">مجدول</SelectItem>
                      <SelectItem value="ملغي">ملغي</SelectItem>
                    </SelectContent>
                  </Select>
                </div>
                <div className="space-y-2"><Label>النتيجة</Label>
                  <Select name="result" defaultValue={editDrill?.result || "-"}>
                    <SelectTrigger><SelectValue /></SelectTrigger>
                    <SelectContent>
                      <SelectItem value="ناجح">ناجح</SelectItem>
                      <SelectItem value="يحتاج تحسين">يحتاج تحسين</SelectItem>
                      <SelectItem value="فاشل">فاشل</SelectItem>
                      <SelectItem value="-">-</SelectItem>
                    </SelectContent>
                  </Select>
                </div>
              </div>
              <div className="space-y-2"><Label>الملاحظات (سطر لكل ملاحظة)</Label><Textarea name="findings" defaultValue={editDrill?.findings.join("\n")} rows={3} /></div>
              <div className="space-y-2"><Label>الإجراءات التصحيحية (سطر لكل إجراء)</Label><Textarea name="correctiveActions" defaultValue={editDrill?.correctiveActions.join("\n")} rows={3} /></div>
              <div className="space-y-2"><Label>ملاحظات إضافية</Label><Textarea name="notes" defaultValue={editDrill?.notes} rows={2} /></div>
              <div className="flex gap-2">
                <Button type="submit" className="flex-1">{editDrill ? "حفظ التعديلات" : "إضافة التمرين"}</Button>
                <Button type="button" variant="outline" className="flex-1" onClick={() => { setShowForm(false); setEditDrill(null) }}>إلغاء</Button>
              </div>
            </form>
          </DialogContent>
        </Dialog>

        <ConfirmDialog
          open={!!deleteId}
          onOpenChange={() => setDeleteId(null)}
          title="حذف التمرين"
          description="هل أنت متأكد من حذف هذا التمرين؟"
          onConfirm={() => { setDrills(prev => prev.filter(d => d.id !== deleteId)); setDeleteId(null); toast.success("تم الحذف") }}
        />

        <PageAIAnalysisPanel title="تحليلات تمارين الإخلاء" actions={aiActions} buildContext={buildContext} />

      </div>
      </Layout>
  )
}
