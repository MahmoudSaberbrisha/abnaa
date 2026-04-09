import { useState, useMemo, useCallback } from "react"
import { Layout } from "@/components/Layout"
import { Card, CardContent, CardHeader, CardTitle } from "@/components/ui/card"
import { Button } from "@/components/ui/button"
import { Badge } from "@/components/ui/badge"
import { Input } from "@/components/ui/input"
import { Select, SelectContent, SelectItem, SelectTrigger, SelectValue } from "@/components/ui/select"
import { Table, TableBody, TableCell, TableHead, TableHeader, TableRow } from "@/components/ui/table"
import { Sheet, SheetContent, SheetHeader, SheetTitle } from "@/components/ui/sheet"
import { Tabs, TabsContent, TabsList, TabsTrigger } from "@/components/ui/tabs"
import { Textarea } from "@/components/ui/textarea"
import { Label } from "@/components/ui/label"
import { toast } from "@/components/ui/sonner"
import { StatCard } from "@/components/StatCard"
import { RowActionsMenu } from "@/components/RowActionsMenu"
import { AIResultSheet } from "@/components/events/AIResultSheet"
import { useAcademyRoutes, useAcademyStudents } from "@/hooks/useAcademyRoutes"
import { useAcademyAttendance } from "@/hooks/useAcademyTrips"
import { statusColor, type AttendanceRecord, type RouteRecord, type StudentLink } from "@/utils/academyHelpers"
import {
  Search, CheckCircle2, Users, Sparkles, ClipboardCheck, XCircle,
  Clock, Bus, ShieldCheck, RotateCcw, Printer, Eye, UserCheck, UserX, AlertTriangle,
  GitCompareArrows
} from "lucide-react"

const SUPABASE_URL = import.meta.env.VITE_SUPABASE_URL

export default function TransportAttendance() {
  const { routes: dbRoutes } = useAcademyRoutes()
  const { students: dbStudents } = useAcademyStudents()
  const { attendance: dbAttendance, createAttendance, updateAttendance } = useAcademyAttendance()

  // Map DB data to UI types
  const initialRoutes = dbRoutes.map(r => ({
    id: r.id, routeName: r.route_name, academy: r.academy, driver: r.driver,
    driverPhone: r.driver_phone, vehicle: r.vehicle, vehiclePlate: r.vehicle_plate,
    totalStudents: r.total_students, pickupPoints: Array.isArray(r.pickup_stops) ? (r.pickup_stops as any[]).length : 0,
    distanceKm: Number(r.distance_km), estimatedDuration: r.estimated_duration,
    startTime: r.start_time, endTime: r.end_time, status: r.status,
    supervisor: r.supervisor, supervisorPhone: r.supervisor_phone,
    companyName: r.company_name, contractNumber: r.contract_number,
    pricePerTrip: Number(r.price_per_trip), notes: r.notes, isActive: r.is_active,
    pickupStops: Array.isArray(r.pickup_stops) ? r.pickup_stops as any[] : [], createdDate: "",
  })) as RouteRecord[]

  const initialStudentLinks = dbStudents.map(s => ({
    id: s.id, studentName: s.student_name, idNumber: s.id_number,
    educationLevel: s.education_level, grade: s.grade, classification: s.classification,
    neighborhood: s.neighborhood, routeId: s.route_id || "", routeName: s.route_name,
    busId: s.bus_id, busName: s.bus_name, pickupStop: s.pickup_stop,
    parentPhone: s.parent_phone, status: s.status,
  })) as StudentLink[]

  const initialAttendance = dbAttendance.map(a => ({
    id: a.id, date: a.date, studentName: a.student_name, idNumber: a.id_number,
    routeId: a.route_id || "", routeName: a.route_name, classification: a.classification,
    busStatus: a.bus_status as any, busTime: a.bus_time, busDriver: a.bus_driver, busNotes: a.bus_notes,
    arrivalStatus: a.arrival_status as any, arrivalTime: a.arrival_time,
    supervisor: a.supervisor, receivedBy: a.received_by, arrivalNotes: a.arrival_notes,
  })) as AttendanceRecord[]

  const [attendance, setAttendance] = useState<AttendanceRecord[]>(initialAttendance)
  const [activeTab, setActiveTab] = useState("bus")

  // Route selection per tab
  const [busRouteId, setBusRouteId] = useState<string>("")
  const [arrivalRouteId, setArrivalRouteId] = useState<string>("")
  const [compareRouteId, setCompareRouteId] = useState<string>("")
  const [filterDate, setFilterDate] = useState("2026-03-16")
  const [search, setSearch] = useState("")
  const [filterClassification, setFilterClassification] = useState("all")
  const [filterBusStatus, setFilterBusStatus] = useState("all")
  const [filterArrivalStatus, setFilterArrivalStatus] = useState("all")

  // Detail sheet
  const [selectedRecord, setSelectedRecord] = useState<AttendanceRecord | null>(null)

  // AI
  const [aiLoading, setAiLoading] = useState(false)
  const [aiResult, setAiResult] = useState("")
  const [showAiSheet, setShowAiSheet] = useState(false)

  // Active route based on tab
  const activeRouteId = activeTab === "bus" ? busRouteId : activeTab === "arrival" ? arrivalRouteId : compareRouteId
  const selectedRoute = initialRoutes.find(r => r.id === activeRouteId)

  // Auto-generate attendance records
  const ensureAttendanceRecords = useCallback((routeId: string, date: string) => {
    const route = initialRoutes.find(r => r.id === routeId)
    if (!route) return
    const students = initialStudentLinks.filter(s => s.routeId === routeId && s.status === "مرتبط")
    setAttendance(prev => {
      const existing = prev.filter(a => a.routeId === routeId && a.date === date)
      const existingIds = new Set(existing.map(a => a.idNumber))
      const newRecords: AttendanceRecord[] = students
        .filter(s => !existingIds.has(s.idNumber))
        .map((s, i) => ({
          id: `ATT-${Date.now()}-${i}`,
          date,
          studentName: s.studentName,
          idNumber: s.idNumber,
          routeId: route.id,
          routeName: route.routeName,
          classification: s.classification,
          busStatus: "غائب" as const,
          busTime: null,
          busDriver: route.driver,
          busNotes: "",
          arrivalStatus: "بانتظار" as const,
          arrivalTime: null,
          supervisor: route.supervisor,
          receivedBy: "",
          arrivalNotes: "",
        }))
      return newRecords.length > 0 ? [...prev, ...newRecords] : prev
    })
  }, [])

  const handleRouteSelect = (routeId: string, tab: string) => {
    if (tab === "bus") setBusRouteId(routeId)
    else if (tab === "arrival") setArrivalRouteId(routeId)
    else setCompareRouteId(routeId)
    if (routeId) ensureAttendanceRecords(routeId, filterDate)
  }

  // All attendance for stats (all routes, current date)
  const allForDate = useMemo(() => attendance.filter(a => a.date === filterDate), [attendance, filterDate])

  // Filtered for active tab's route
  const filtered = useMemo(() => attendance.filter(a => {
    if (!activeRouteId) return false
    if (a.routeId !== activeRouteId) return false
    if (filterDate && a.date !== filterDate) return false
    if (filterClassification !== "all" && a.classification !== filterClassification) return false
    if (activeTab === "bus" && filterBusStatus !== "all" && a.busStatus !== filterBusStatus) return false
    if (activeTab === "arrival" && filterArrivalStatus !== "all" && a.arrivalStatus !== filterArrivalStatus) return false
    if (search && !a.studentName.includes(search) && !a.idNumber.includes(search)) return false
    return true
  }), [attendance, activeRouteId, filterDate, filterClassification, filterBusStatus, filterArrivalStatus, search, activeTab])

  // Global stats
  const totalStudents = allForDate.length
  const busPresent = allForDate.filter(a => a.busStatus === "حاضر").length
  const busAbsent = allForDate.filter(a => a.busStatus === "غائب").length
  const busLate = allForDate.filter(a => a.busStatus === "متأخر").length
  const arrDelivered = allForDate.filter(a => a.arrivalStatus === "مُسلَّم").length
  const arrPending = allForDate.filter(a => a.arrivalStatus === "بانتظار").length

  // Bus actions — persist to DB
  const handleMarkPresent = (att: AttendanceRecord) => {
    const now = new Date().toLocaleTimeString("ar-SA", { hour: "2-digit", minute: "2-digit" })
    updateAttendance.mutate({ id: att.id, bus_status: "حاضر", bus_time: now } as any)
    setAttendance(prev => prev.map(a => a.id === att.id ? { ...a, busStatus: "حاضر", busTime: now } : a))
  }
  const handleMarkAbsent = (att: AttendanceRecord) => {
    updateAttendance.mutate({ id: att.id, bus_status: "غائب", bus_time: null } as any)
    setAttendance(prev => prev.map(a => a.id === att.id ? { ...a, busStatus: "غائب", busTime: null } : a))
  }
  const handleMarkLate = (att: AttendanceRecord) => {
    const now = new Date().toLocaleTimeString("ar-SA", { hour: "2-digit", minute: "2-digit" })
    updateAttendance.mutate({ id: att.id, bus_status: "متأخر", bus_time: now } as any)
    setAttendance(prev => prev.map(a => a.id === att.id ? { ...a, busStatus: "متأخر", busTime: now } : a))
  }
  const handleMarkAllPresent = () => {
    const now = new Date().toLocaleTimeString("ar-SA", { hour: "2-digit", minute: "2-digit" })
    const ids = new Set(filtered.map(a => a.id))
    filtered.forEach(a => updateAttendance.mutate({ id: a.id, bus_status: "حاضر", bus_time: now } as any))
    setAttendance(prev => prev.map(a => ids.has(a.id) ? { ...a, busStatus: "حاضر", busTime: now } : a))
    toast.success(`تم تحضير جميع الطلاب (${filtered.length})`)
  }

  // Arrival actions — persist to DB
  const handleMarkDelivered = (att: AttendanceRecord) => {
    const now = new Date().toLocaleTimeString("ar-SA", { hour: "2-digit", minute: "2-digit" })
    updateAttendance.mutate({ id: att.id, arrival_status: "مُسلَّم", arrival_time: now, received_by: att.supervisor } as any)
    setAttendance(prev => prev.map(a => a.id === att.id ? {
      ...a, arrivalStatus: "مُسلَّم", arrivalTime: now, receivedBy: a.supervisor,
    } : a))
  }
  const handleMarkNotDelivered = (att: AttendanceRecord) => {
    updateAttendance.mutate({ id: att.id, arrival_status: "لم يُسلَّم", arrival_time: null, received_by: "" } as any)
    setAttendance(prev => prev.map(a => a.id === att.id ? {
      ...a, arrivalStatus: "لم يُسلَّم", arrivalTime: null, receivedBy: "",
    } : a))
  }
  const handleMarkAllDelivered = () => {
    const now = new Date().toLocaleTimeString("ar-SA", { hour: "2-digit", minute: "2-digit" })
    const targets = filtered.filter(a => a.busStatus === "حاضر" || a.busStatus === "متأخر")
    const ids = new Set(targets.map(a => a.id))
    targets.forEach(a => updateAttendance.mutate({ id: a.id, arrival_status: "مُسلَّم", arrival_time: now, received_by: a.supervisor } as any))
    setAttendance(prev => prev.map(a => ids.has(a.id) ? {
      ...a, arrivalStatus: "مُسلَّم", arrivalTime: now, receivedBy: a.supervisor,
    } : a))
    toast.success("تم تسليم جميع الطلاب الحاضرين")
  }

  // Notes
  const handleUpdateBusNotes = (id: string, notes: string) => {
    setAttendance(prev => prev.map(a => a.id === id ? { ...a, busNotes: notes } : a))
    toast.success("تم حفظ الملاحظة")
  }
  const handleUpdateArrivalNotes = (id: string, notes: string) => {
    setAttendance(prev => prev.map(a => a.id === id ? { ...a, arrivalNotes: notes } : a))
    toast.success("تم حفظ الملاحظة")
  }

  // AI
  const handleAIAnalysis = async () => {
    setAiLoading(true); setShowAiSheet(true); setAiResult("")
    try {
      const resp = await fetch(`${SUPABASE_URL}/functions/v1/academy-attendance-ai`, {
        method: "POST",
        headers: { "Content-Type": "application/json", Authorization: `Bearer ${import.meta.env.VITE_SUPABASE_PUBLISHABLE_KEY}` },
        body: JSON.stringify({ data: allForDate.length > 0 ? allForDate : filtered }),
      })
      if (!resp.ok || !resp.body) {
        if (resp.status === 429) { toast.error("تم تجاوز حد الطلبات"); setAiResult("تم تجاوز حد الطلبات"); return }
        if (resp.status === 402) { toast.error("يرجى إضافة رصيد"); setAiResult("يرجى إضافة رصيد"); return }
        throw new Error("فشل")
      }
      const reader = resp.body.getReader()
      const decoder = new TextDecoder()
      let buf = "", result = ""
      while (true) {
        const { done, value } = await reader.read()
        if (done) break
        buf += decoder.decode(value, { stream: true })
        let idx
        while ((idx = buf.indexOf("\n")) !== -1) {
          let line = buf.slice(0, idx); buf = buf.slice(idx + 1)
          if (line.endsWith("\r")) line = line.slice(0, -1)
          if (!line.startsWith("data: ")) continue
          const json = line.slice(6).trim()
          if (json === "[DONE]") break
          try { const p = JSON.parse(json); const c = p.choices?.[0]?.delta?.content; if (c) { result += c; setAiResult(result) } } catch {}
        }
      }
    } catch { toast.error("فشل الاتصال بالتحليل الذكي"); setAiResult("فشل الاتصال") }
    finally { setAiLoading(false) }
  }

  // Print
  const handlePrintAll = () => {
    const tab = activeTab === "bus" ? "تحضير الباص (السائق)" : activeTab === "arrival" ? "تحضير الوصول (المشرف)" : "مقارنة التحضير"
    const routeName = selectedRoute?.routeName || ""
    const rows = filtered.map((a, i) => {
      if (activeTab === "bus") {
        return `<tr><td>${i + 1}</td><td>${a.studentName}</td><td>${a.idNumber}</td><td>${a.classification}</td><td>${a.busStatus}</td><td>${a.busTime || "-"}</td><td>${a.busNotes || "-"}</td></tr>`
      }
      if (activeTab === "arrival") {
        return `<tr><td>${i + 1}</td><td>${a.studentName}</td><td>${a.idNumber}</td><td>${a.classification}</td><td>${a.arrivalStatus}</td><td>${a.arrivalTime || "-"}</td><td>${a.receivedBy || "-"}</td><td>${a.arrivalNotes || "-"}</td></tr>`
      }
      const match = a.busStatus === "حاضر" && a.arrivalStatus === "مُسلَّم" ? "✅ متطابق" : a.busStatus === "غائب" && a.arrivalStatus === "لم يُسلَّم" ? "⬜ متطابق (غائب)" : "⚠️ غير متطابق"
      return `<tr><td>${i + 1}</td><td>${a.studentName}</td><td>${a.idNumber}</td><td>${a.busStatus}</td><td>${a.busTime || "-"}</td><td>${a.arrivalStatus}</td><td>${a.arrivalTime || "-"}</td><td>${match}</td></tr>`
    }).join("")
    const headers = activeTab === "bus"
      ? "<th>م</th><th>الطالب</th><th>الهوية</th><th>التصنيف</th><th>الحالة</th><th>الوقت</th><th>ملاحظات</th>"
      : activeTab === "arrival"
        ? "<th>م</th><th>الطالب</th><th>الهوية</th><th>التصنيف</th><th>الحالة</th><th>الوقت</th><th>المستلم</th><th>ملاحظات</th>"
        : "<th>م</th><th>الطالب</th><th>الهوية</th><th>تحضير الباص</th><th>وقت الباص</th><th>تحضير الوصول</th><th>وقت الوصول</th><th>المطابقة</th>"
    const html = `<!DOCTYPE html><html dir="rtl"><head><meta charset="utf-8"><title>${tab} - ${routeName}</title>
    <style>body{font-family:'Segoe UI',Tahoma,sans-serif;padding:30px;direction:rtl;font-size:13px}
    h1{color:#1a5632;text-align:center;font-size:18px;border-bottom:3px solid #d4af37;padding-bottom:10px}
    table{width:100%;border-collapse:collapse;margin:15px 0}th,td{border:1px solid #999;padding:6px 10px;text-align:right}
    th{background:#e8f5e9;font-weight:bold;color:#1a5632}
    @media print{body{padding:15px}}</style></head><body>
    <div style="display:flex;justify-content:space-between;margin-bottom:10px"><span style="font-size:16px;font-weight:bold;color:#1a5632">جمعية أبناء الخيرية</span><span style="color:#666;font-size:12px">التاريخ: ${filterDate} | النموذج: AC-ATT</span></div>
    <h1>${tab} — ${routeName}</h1>
    <table><tr>${headers}</tr>${rows}</table>
    <div style="margin-top:30px;display:grid;grid-template-columns:1fr 1fr;gap:20px">
      <div><strong>توقيع السائق:</strong> ________________</div>
      <div><strong>توقيع المشرف:</strong> ________________</div>
    </div></body></html>`
    const w = window.open("", "_blank")
    if (w) { w.document.write(html); w.document.close(); w.print() }
  }

  const printRecord = (a: AttendanceRecord) => `
    <div style="display:grid;grid-template-columns:1fr 1fr;gap:8px;margin:10px 0">
      <div style="border:1px solid #ddd;padding:8px;border-radius:6px"><div style="font-size:11px;color:#666">الطالب</div><div style="font-weight:bold;color:#1a5632">${a.studentName}</div></div>
      <div style="border:1px solid #ddd;padding:8px;border-radius:6px"><div style="font-size:11px;color:#666">رقم الهوية</div><div style="font-weight:bold;color:#1a5632">${a.idNumber}</div></div>
      <div style="border:1px solid #ddd;padding:8px;border-radius:6px"><div style="font-size:11px;color:#666">المسار</div><div style="font-weight:bold;color:#1a5632">${a.routeName}</div></div>
      <div style="border:1px solid #ddd;padding:8px;border-radius:6px"><div style="font-size:11px;color:#666">التصنيف</div><div style="font-weight:bold;color:#1a5632">${a.classification}</div></div>
    </div>
    <h3 style="color:#1a5632;font-size:14px;margin-top:15px">تحضير الباص</h3>
    <table><tr><th>الحالة</th><td>${a.busStatus}</td><th>الوقت</th><td>${a.busTime || "-"}</td></tr>
    <tr><th>السائق</th><td>${a.busDriver}</td><th>ملاحظات</th><td>${a.busNotes || "-"}</td></tr></table>
    <h3 style="color:#1a5632;font-size:14px;margin-top:15px">تحضير الوصول</h3>
    <table><tr><th>الحالة</th><td>${a.arrivalStatus}</td><th>الوقت</th><td>${a.arrivalTime || "-"}</td></tr>
    <tr><th>المشرف</th><td>${a.supervisor}</td><th>المستلم</th><td>${a.receivedBy || "-"}</td></tr></table>`

  const resetFilters = () => {
    setSearch(""); setFilterClassification("all"); setFilterBusStatus("all"); setFilterArrivalStatus("all")
  }

  // Comparison data
  const compareFiltered = useMemo(() => attendance.filter(a => {
    if (!compareRouteId) return false
    if (a.routeId !== compareRouteId) return false
    if (filterDate && a.date !== filterDate) return false
    return true
  }), [attendance, compareRouteId, filterDate])

  const getMatchStatus = (a: AttendanceRecord) => {
    if (a.busStatus === "حاضر" && a.arrivalStatus === "مُسلَّم") return { label: "متطابق", color: "bg-emerald-100 text-emerald-700", icon: <CheckCircle2 className="h-3 w-3 me-1" /> }
    if (a.busStatus === "غائب" && (a.arrivalStatus === "لم يُسلَّم" || a.arrivalStatus === "بانتظار")) return { label: "متطابق (غائب)", color: "bg-muted text-muted-foreground", icon: <XCircle className="h-3 w-3 me-1" /> }
    if (a.busStatus === "حاضر" && a.arrivalStatus !== "مُسلَّم") return { label: "فجوة — ركب ولم يُسلَّم", color: "bg-destructive/10 text-destructive", icon: <AlertTriangle className="h-3 w-3 me-1" /> }
    if (a.busStatus === "متأخر" && a.arrivalStatus === "مُسلَّم") return { label: "متأخر — تم تسليمه", color: "bg-amber-100 text-amber-700", icon: <Clock className="h-3 w-3 me-1" /> }
    return { label: "غير متطابق", color: "bg-amber-100 text-amber-700", icon: <AlertTriangle className="h-3 w-3 me-1" /> }
  }

  // Route selector inline component
  const InlineRouteSelector = ({ routeId, onSelect }: { routeId: string; onSelect: (id: string) => void }) => (
    <div className="flex flex-wrap items-center gap-3 p-3 bg-muted/40 rounded-lg border border-border/60 mb-4">
      <div className="flex items-center gap-2">
        <Bus className="h-4 w-4 text-primary" />
        <Label className="font-semibold text-sm">اختر الباص / المسار:</Label>
      </div>
      <Select value={routeId} onValueChange={onSelect}>
        <SelectTrigger className="w-64 bg-background">
          <SelectValue placeholder="اختر المسار لعرض الطلاب..." />
        </SelectTrigger>
        <SelectContent>
          {initialRoutes.filter(r => r.isActive).map(r => (
            <SelectItem key={r.id} value={r.id}>
              {r.routeName} — {r.vehicle} ({r.totalStudents} طالب)
            </SelectItem>
          ))}
        </SelectContent>
      </Select>
      <Input type="date" className="w-40 bg-background" value={filterDate} onChange={e => {
        setFilterDate(e.target.value)
        if (routeId) ensureAttendanceRecords(routeId, e.target.value)
      }} />
      {routeId && (() => {
        const route = initialRoutes.find(r => r.id === routeId)
        if (!route) return null
        return (
          <div className="flex items-center gap-4 text-xs text-muted-foreground">
            <span>السائق: <strong className="text-foreground">{route.driver}</strong></span>
            <span>المشرف: <strong className="text-foreground">{route.supervisor}</strong></span>
            <span>المركبة: <strong className="text-foreground">{route.vehicle}</strong></span>
          </div>
        )
      })()}
    </div>
  )

  const EmptyRouteState = () => (
    <div className="flex flex-col items-center justify-center text-center gap-2 py-12">
      <div className="h-12 w-12 rounded-full bg-muted flex items-center justify-center">
        <Bus className="h-6 w-6 text-muted-foreground" />
      </div>
      <p className="text-muted-foreground text-sm">اختر المسار / الباص لعرض قائمة الطلاب</p>
    </div>
  )

  return (
    <Layout title="تحضير الطلاب — الباص والوصول">
      <div className="space-y-5" dir="rtl">
        {/* Stats — always visible */}
        <div className="grid grid-cols-2 md:grid-cols-6 gap-3">
          <StatCard title="إجمالي الطلاب" value={totalStudents} icon={Users} variant="primary" subtitle="لهذا اليوم" unit="طالب" />
          <StatCard title="حاضرون (باص)" value={busPresent} icon={UserCheck} variant="green" subtitle={`${totalStudents > 0 ? Math.round(busPresent / totalStudents * 100) : 0}%`} />
          <StatCard title="غائبون (باص)" value={busAbsent} icon={UserX} variant="amber" subtitle={`${totalStudents > 0 ? Math.round(busAbsent / totalStudents * 100) : 0}%`} />
          <StatCard title="تم تسليمهم" value={arrDelivered} icon={ShieldCheck} variant="blue" subtitle="تسليم مؤكد" />
          <StatCard title="بانتظار التسليم" value={arrPending} icon={Clock} variant="amber" subtitle="لم يُسلَّموا بعد" />
          <StatCard title="متأخرون" value={busLate} icon={AlertTriangle} variant="amber" subtitle="ركبوا متأخرين" />
        </div>

        <Card>
          <CardHeader className="pb-3">
            <div className="flex flex-wrap items-center justify-between gap-3">
              <CardTitle className="text-base flex items-center gap-2">
                <ClipboardCheck className="h-5 w-5 text-primary" /> تحضير الطلاب
              </CardTitle>
              <div className="flex gap-2">
                <Button size="sm" variant="outline" onClick={handlePrintAll} disabled={!activeRouteId} className="gap-1"><Printer className="h-3.5 w-3.5" /> طباعة</Button>
                <Button size="sm" variant="outline" onClick={handleAIAnalysis} className="gap-1"><Sparkles className="h-3.5 w-3.5" /> تحليل ذكي</Button>
              </div>
            </div>
          </CardHeader>
          <CardContent className="space-y-4">
            <Tabs value={activeTab} onValueChange={setActiveTab} dir="rtl">
              <TabsList className="grid grid-cols-3 w-full max-w-2xl">
                <TabsTrigger value="bus" className="gap-1.5"><Bus className="h-4 w-4" /> تحضير الباص (السائق)</TabsTrigger>
                <TabsTrigger value="arrival" className="gap-1.5"><ShieldCheck className="h-4 w-4" /> تحضير الوصول (المشرف)</TabsTrigger>
                <TabsTrigger value="compare" className="gap-1.5"><GitCompareArrows className="h-4 w-4" /> المقارنة</TabsTrigger>
              </TabsList>

              {/* ═══ Tab 1: Bus Attendance (السائق) ═══ */}
              <TabsContent value="bus">
                <InlineRouteSelector routeId={busRouteId} onSelect={id => handleRouteSelect(id, "bus")} />

                {!busRouteId ? <EmptyRouteState /> : (
                  <>
                    {/* Filters */}
                    <div className="flex flex-wrap items-center gap-2 mb-3">
                      <div className="relative">
                        <Search className="absolute right-3 top-2.5 h-4 w-4 text-muted-foreground" />
                        <Input className="pr-9 w-52" placeholder="بحث بالاسم أو الهوية..." value={search} onChange={e => setSearch(e.target.value)} />
                      </div>
                      <Select value={filterClassification} onValueChange={setFilterClassification}>
                        <SelectTrigger className="w-32"><SelectValue placeholder="التصنيف" /></SelectTrigger>
                        <SelectContent>
                          <SelectItem value="all">الكل</SelectItem>
                          <SelectItem value="أيتام">أيتام</SelectItem>
                          <SelectItem value="غير أيتام">غير أيتام</SelectItem>
                        </SelectContent>
                      </Select>
                      <Select value={filterBusStatus} onValueChange={setFilterBusStatus}>
                        <SelectTrigger className="w-28"><SelectValue placeholder="الحالة" /></SelectTrigger>
                        <SelectContent>
                          <SelectItem value="all">الكل</SelectItem>
                          <SelectItem value="حاضر">حاضر</SelectItem>
                          <SelectItem value="غائب">غائب</SelectItem>
                          <SelectItem value="متأخر">متأخر</SelectItem>
                        </SelectContent>
                      </Select>
                      <Button size="sm" variant="ghost" onClick={resetFilters} className="gap-1"><RotateCcw className="h-3.5 w-3.5" /> إعادة ضبط</Button>
                    </div>

                    <div className="flex justify-end mb-3">
                      <Button size="sm" onClick={handleMarkAllPresent} className="gap-1.5">
                        <CheckCircle2 className="h-4 w-4" /> تحضير الجميع
                      </Button>
                    </div>

                    <Table>
                      <TableHeader><TableRow>
                        <TableHead>م</TableHead><TableHead>اسم الطالب</TableHead><TableHead>رقم الهوية</TableHead>
                        <TableHead>التصنيف</TableHead><TableHead>محطة الركوب</TableHead><TableHead>الحالة</TableHead>
                        <TableHead>وقت الركوب</TableHead><TableHead>إجراء سريع</TableHead><TableHead>إجراءات</TableHead>
                      </TableRow></TableHeader>
                      <TableBody>
                        {filtered.map((a, i) => {
                          const studentLink = initialStudentLinks.find(s => s.idNumber === a.idNumber && s.routeId === a.routeId)
                          return (
                            <TableRow key={a.id} className={a.busStatus === "غائب" ? "bg-destructive/5" : a.busStatus === "حاضر" ? "bg-emerald-50/50" : ""}>
                              <TableCell className="font-mono text-xs">{i + 1}</TableCell>
                              <TableCell className="font-medium">{a.studentName}</TableCell>
                              <TableCell className="font-mono text-xs">{a.idNumber}</TableCell>
                              <TableCell><Badge variant={a.classification === "أيتام" ? "default" : "secondary"} className="text-xs">{a.classification}</Badge></TableCell>
                              <TableCell className="text-xs">{studentLink?.pickupStop || "-"}</TableCell>
                              <TableCell>
                                <Badge className={statusColor(a.busStatus)}>
                                  {a.busStatus === "حاضر" ? <CheckCircle2 className="h-3 w-3 me-1" /> : a.busStatus === "غائب" ? <XCircle className="h-3 w-3 me-1" /> : <Clock className="h-3 w-3 me-1" />}
                                  {a.busStatus}
                                </Badge>
                              </TableCell>
                              <TableCell className="font-mono text-xs">{a.busTime || "-"}</TableCell>
                              <TableCell>
                                <div className="flex gap-1">
                                  <Button size="sm" variant={a.busStatus === "حاضر" ? "default" : "outline"} className="h-7 px-2 text-xs gap-1" onClick={() => handleMarkPresent(a)}>
                                    <CheckCircle2 className="h-3 w-3" /> حاضر
                                  </Button>
                                  <Button size="sm" variant={a.busStatus === "غائب" ? "destructive" : "outline"} className="h-7 px-2 text-xs gap-1" onClick={() => handleMarkAbsent(a)}>
                                    <XCircle className="h-3 w-3" /> غائب
                                  </Button>
                                  <Button size="sm" variant={a.busStatus === "متأخر" ? "secondary" : "outline"} className="h-7 px-2 text-xs gap-1" onClick={() => handleMarkLate(a)}>
                                    <Clock className="h-3 w-3" /> متأخر
                                  </Button>
                                </div>
                              </TableCell>
                              <TableCell>
                                <RowActionsMenu
                                  onView={() => setSelectedRecord(a)}
                                  hide={["edit", "delete", "attachments"]}
                                  printConfig={{ title: `سجل تحضير - ${a.studentName}`, formCode: "AC-ATT", getContentHTML: () => printRecord(a) }}
                                />
                              </TableCell>
                            </TableRow>
                          )
                        })}
                        {filtered.length === 0 && busRouteId && <TableRow><TableCell colSpan={9} className="text-center py-8 text-muted-foreground">لا يوجد طلاب مرتبطون بهذا المسار</TableCell></TableRow>}
                      </TableBody>
                    </Table>
                  </>
                )}
              </TabsContent>

              {/* ═══ Tab 2: Arrival Attendance (المشرف) ═══ */}
              <TabsContent value="arrival">
                <InlineRouteSelector routeId={arrivalRouteId} onSelect={id => handleRouteSelect(id, "arrival")} />

                {!arrivalRouteId ? <EmptyRouteState /> : (
                  <>
                    <div className="flex flex-wrap items-center gap-2 mb-3">
                      <div className="relative">
                        <Search className="absolute right-3 top-2.5 h-4 w-4 text-muted-foreground" />
                        <Input className="pr-9 w-52" placeholder="بحث بالاسم أو الهوية..." value={search} onChange={e => setSearch(e.target.value)} />
                      </div>
                      <Select value={filterClassification} onValueChange={setFilterClassification}>
                        <SelectTrigger className="w-32"><SelectValue placeholder="التصنيف" /></SelectTrigger>
                        <SelectContent>
                          <SelectItem value="all">الكل</SelectItem>
                          <SelectItem value="أيتام">أيتام</SelectItem>
                          <SelectItem value="غير أيتام">غير أيتام</SelectItem>
                        </SelectContent>
                      </Select>
                      <Select value={filterArrivalStatus} onValueChange={setFilterArrivalStatus}>
                        <SelectTrigger className="w-32"><SelectValue placeholder="الحالة" /></SelectTrigger>
                        <SelectContent>
                          <SelectItem value="all">الكل</SelectItem>
                          <SelectItem value="مُسلَّم">مُسلَّم</SelectItem>
                          <SelectItem value="لم يُسلَّم">لم يُسلَّم</SelectItem>
                          <SelectItem value="بانتظار">بانتظار</SelectItem>
                        </SelectContent>
                      </Select>
                      <Button size="sm" variant="ghost" onClick={resetFilters} className="gap-1"><RotateCcw className="h-3.5 w-3.5" /> إعادة ضبط</Button>
                    </div>

                    <div className="flex justify-end mb-3">
                      <Button size="sm" onClick={handleMarkAllDelivered} className="gap-1.5">
                        <ShieldCheck className="h-4 w-4" /> تسليم جميع الحاضرين
                      </Button>
                    </div>

                    <Table>
                      <TableHeader><TableRow>
                        <TableHead>م</TableHead><TableHead>اسم الطالب</TableHead><TableHead>رقم الهوية</TableHead>
                        <TableHead>التصنيف</TableHead><TableHead>حالة الباص</TableHead><TableHead>حالة التسليم</TableHead>
                        <TableHead>وقت التسليم</TableHead><TableHead>المستلم</TableHead><TableHead>إجراء سريع</TableHead><TableHead>إجراءات</TableHead>
                      </TableRow></TableHeader>
                      <TableBody>
                        {filtered.map((a, i) => (
                          <TableRow key={a.id} className={a.arrivalStatus === "لم يُسلَّم" ? "bg-destructive/5" : a.arrivalStatus === "مُسلَّم" ? "bg-emerald-50/50" : ""}>
                            <TableCell className="font-mono text-xs">{i + 1}</TableCell>
                            <TableCell className="font-medium">{a.studentName}</TableCell>
                            <TableCell className="font-mono text-xs">{a.idNumber}</TableCell>
                            <TableCell><Badge variant={a.classification === "أيتام" ? "default" : "secondary"} className="text-xs">{a.classification}</Badge></TableCell>
                            <TableCell><Badge className={statusColor(a.busStatus)}>{a.busStatus}</Badge></TableCell>
                            <TableCell>
                              <Badge className={statusColor(a.arrivalStatus)}>
                                {a.arrivalStatus === "مُسلَّم" ? <CheckCircle2 className="h-3 w-3 me-1" /> : a.arrivalStatus === "لم يُسلَّم" ? <XCircle className="h-3 w-3 me-1" /> : <Clock className="h-3 w-3 me-1" />}
                                {a.arrivalStatus}
                              </Badge>
                            </TableCell>
                            <TableCell className="font-mono text-xs">{a.arrivalTime || "-"}</TableCell>
                            <TableCell className="text-xs">{a.receivedBy || "-"}</TableCell>
                            <TableCell>
                              <div className="flex gap-1">
                                <Button size="sm" variant={a.arrivalStatus === "مُسلَّم" ? "default" : "outline"} className="h-7 px-2 text-xs gap-1" onClick={() => handleMarkDelivered(a)}>
                                  <CheckCircle2 className="h-3 w-3" /> مُسلَّم
                                </Button>
                                <Button size="sm" variant={a.arrivalStatus === "لم يُسلَّم" ? "destructive" : "outline"} className="h-7 px-2 text-xs gap-1" onClick={() => handleMarkNotDelivered(a)}>
                                  <XCircle className="h-3 w-3" /> لم يُسلَّم
                                </Button>
                              </div>
                            </TableCell>
                            <TableCell>
                              <RowActionsMenu
                                onView={() => setSelectedRecord(a)}
                                hide={["edit", "delete", "attachments"]}
                                printConfig={{ title: `سجل تحضير - ${a.studentName}`, formCode: "AC-ATT", getContentHTML: () => printRecord(a) }}
                              />
                            </TableCell>
                          </TableRow>
                        ))}
                        {filtered.length === 0 && arrivalRouteId && <TableRow><TableCell colSpan={10} className="text-center py-8 text-muted-foreground">لا يوجد طلاب مرتبطون بهذا المسار</TableCell></TableRow>}
                      </TableBody>
                    </Table>
                  </>
                )}
              </TabsContent>

              {/* ═══ Tab 3: Comparison ═══ */}
              <TabsContent value="compare">
                <InlineRouteSelector routeId={compareRouteId} onSelect={id => handleRouteSelect(id, "compare")} />

                {!compareRouteId ? <EmptyRouteState /> : (
                  <>
                    {/* Comparison stats */}
                    {(() => {
                      const matched = compareFiltered.filter(a => (a.busStatus === "حاضر" && a.arrivalStatus === "مُسلَّم") || (a.busStatus === "غائب" && (a.arrivalStatus === "لم يُسلَّم" || a.arrivalStatus === "بانتظار"))).length
                      const gaps = compareFiltered.filter(a => a.busStatus === "حاضر" && a.arrivalStatus !== "مُسلَّم").length
                      const matchRate = compareFiltered.length > 0 ? Math.round(matched / compareFiltered.length * 100) : 0
                      return (
                        <div className="grid grid-cols-2 md:grid-cols-4 gap-3 mb-4">
                          <div className="bg-muted/50 rounded-lg p-3 border text-center">
                            <p className="text-2xl font-bold text-primary">{compareFiltered.length}</p>
                            <p className="text-xs text-muted-foreground">إجمالي الطلاب</p>
                          </div>
                          <div className="bg-emerald-50 rounded-lg p-3 border border-emerald-200 text-center">
                            <p className="text-2xl font-bold text-emerald-700">{matched}</p>
                            <p className="text-xs text-emerald-600">متطابق</p>
                          </div>
                          <div className="bg-destructive/5 rounded-lg p-3 border border-destructive/20 text-center">
                            <p className="text-2xl font-bold text-destructive">{gaps}</p>
                            <p className="text-xs text-destructive">فجوات (ركب ولم يُسلَّم)</p>
                          </div>
                          <div className="bg-blue-50 rounded-lg p-3 border border-blue-200 text-center">
                            <p className="text-2xl font-bold text-blue-700">{matchRate}%</p>
                            <p className="text-xs text-blue-600">نسبة التطابق</p>
                          </div>
                        </div>
                      )
                    })()}

                    <Table>
                      <TableHeader><TableRow>
                        <TableHead>م</TableHead><TableHead>اسم الطالب</TableHead><TableHead>رقم الهوية</TableHead>
                        <TableHead>التصنيف</TableHead>
                        <TableHead className="bg-primary/5">تحضير الباص</TableHead>
                        <TableHead className="bg-primary/5">وقت الباص</TableHead>
                        <TableHead className="bg-blue-50">تحضير الوصول</TableHead>
                        <TableHead className="bg-blue-50">وقت الوصول</TableHead>
                        <TableHead>المطابقة</TableHead>
                        <TableHead>إجراءات</TableHead>
                      </TableRow></TableHeader>
                      <TableBody>
                        {compareFiltered.map((a, i) => {
                          const match = getMatchStatus(a)
                          return (
                            <TableRow key={a.id} className={match.color.includes("destructive") ? "bg-destructive/5" : ""}>
                              <TableCell className="font-mono text-xs">{i + 1}</TableCell>
                              <TableCell className="font-medium">{a.studentName}</TableCell>
                              <TableCell className="font-mono text-xs">{a.idNumber}</TableCell>
                              <TableCell><Badge variant={a.classification === "أيتام" ? "default" : "secondary"} className="text-xs">{a.classification}</Badge></TableCell>
                              <TableCell>
                                <Badge className={statusColor(a.busStatus)}>
                                  {a.busStatus === "حاضر" ? <CheckCircle2 className="h-3 w-3 me-1" /> : a.busStatus === "غائب" ? <XCircle className="h-3 w-3 me-1" /> : <Clock className="h-3 w-3 me-1" />}
                                  {a.busStatus}
                                </Badge>
                              </TableCell>
                              <TableCell className="font-mono text-xs">{a.busTime || "-"}</TableCell>
                              <TableCell>
                                <Badge className={statusColor(a.arrivalStatus)}>
                                  {a.arrivalStatus === "مُسلَّم" ? <CheckCircle2 className="h-3 w-3 me-1" /> : a.arrivalStatus === "لم يُسلَّم" ? <XCircle className="h-3 w-3 me-1" /> : <Clock className="h-3 w-3 me-1" />}
                                  {a.arrivalStatus}
                                </Badge>
                              </TableCell>
                              <TableCell className="font-mono text-xs">{a.arrivalTime || "-"}</TableCell>
                              <TableCell>
                                <Badge className={match.color}>
                                  {match.icon}{match.label}
                                </Badge>
                              </TableCell>
                              <TableCell>
                                <RowActionsMenu
                                  onView={() => setSelectedRecord(a)}
                                  hide={["edit", "delete", "attachments"]}
                                  printConfig={{ title: `مقارنة تحضير - ${a.studentName}`, formCode: "AC-ATT", getContentHTML: () => printRecord(a) }}
                                />
                              </TableCell>
                            </TableRow>
                          )
                        })}
                        {compareFiltered.length === 0 && compareRouteId && <TableRow><TableCell colSpan={10} className="text-center py-8 text-muted-foreground">لا توجد بيانات تحضير لهذا المسار</TableCell></TableRow>}
                      </TableBody>
                    </Table>
                  </>
                )}
              </TabsContent>
            </Tabs>
          </CardContent>
        </Card>

        {/* Detail Sheet */}
        <Sheet open={!!selectedRecord} onOpenChange={() => setSelectedRecord(null)}>
          <SheetContent side="left" className="w-full sm:max-w-lg overflow-y-auto" dir="rtl">
            {selectedRecord && (
              <>
                <SheetHeader>
                  <SheetTitle className="flex items-center gap-2"><Eye className="h-5 w-5 text-primary" /> تفاصيل التحضير</SheetTitle>
                </SheetHeader>
                <div className="space-y-5 mt-4">
                  <div>
                    <h3 className="section-title"><span className="section-number">1</span> بيانات الطالب</h3>
                    <div className="grid grid-cols-2 gap-3 mt-2">
                      <div className="border rounded-lg p-3"><p className="text-xs text-muted-foreground">الاسم</p><p className="font-semibold text-sm">{selectedRecord.studentName}</p></div>
                      <div className="border rounded-lg p-3"><p className="text-xs text-muted-foreground">رقم الهوية</p><p className="font-mono text-sm">{selectedRecord.idNumber}</p></div>
                      <div className="border rounded-lg p-3"><p className="text-xs text-muted-foreground">المسار</p><p className="text-sm">{selectedRecord.routeName}</p></div>
                      <div className="border rounded-lg p-3"><p className="text-xs text-muted-foreground">التصنيف</p><Badge variant={selectedRecord.classification === "أيتام" ? "default" : "secondary"}>{selectedRecord.classification}</Badge></div>
                    </div>
                  </div>

                  <div>
                    <h3 className="section-title"><span className="section-number">2</span> تحضير الباص (السائق)</h3>
                    <div className="grid grid-cols-2 gap-3 mt-2">
                      <div className="border rounded-lg p-3"><p className="text-xs text-muted-foreground">الحالة</p><Badge className={statusColor(selectedRecord.busStatus)}>{selectedRecord.busStatus}</Badge></div>
                      <div className="border rounded-lg p-3"><p className="text-xs text-muted-foreground">الوقت</p><p className="font-mono text-sm">{selectedRecord.busTime || "-"}</p></div>
                      <div className="border rounded-lg p-3 col-span-2"><p className="text-xs text-muted-foreground">السائق</p><p className="text-sm">{selectedRecord.busDriver}</p></div>
                    </div>
                    <div className="mt-2">
                      <Label className="text-xs">ملاحظات السائق</Label>
                      <Textarea className="mt-1" rows={2} value={selectedRecord.busNotes} onChange={e => {
                        const val = e.target.value
                        setSelectedRecord(prev => prev ? { ...prev, busNotes: val } : null)
                      }} />
                      <Button size="sm" variant="outline" className="mt-1" onClick={() => handleUpdateBusNotes(selectedRecord.id, selectedRecord.busNotes)}>حفظ</Button>
                    </div>
                  </div>

                  <div>
                    <h3 className="section-title"><span className="section-number">3</span> تحضير الوصول (المشرف)</h3>
                    <div className="grid grid-cols-2 gap-3 mt-2">
                      <div className="border rounded-lg p-3"><p className="text-xs text-muted-foreground">الحالة</p><Badge className={statusColor(selectedRecord.arrivalStatus)}>{selectedRecord.arrivalStatus}</Badge></div>
                      <div className="border rounded-lg p-3"><p className="text-xs text-muted-foreground">الوقت</p><p className="font-mono text-sm">{selectedRecord.arrivalTime || "-"}</p></div>
                      <div className="border rounded-lg p-3"><p className="text-xs text-muted-foreground">المشرف</p><p className="text-sm">{selectedRecord.supervisor}</p></div>
                      <div className="border rounded-lg p-3"><p className="text-xs text-muted-foreground">المستلم</p><p className="text-sm">{selectedRecord.receivedBy || "-"}</p></div>
                    </div>
                    <div className="mt-2">
                      <Label className="text-xs">ملاحظات المشرف</Label>
                      <Textarea className="mt-1" rows={2} value={selectedRecord.arrivalNotes} onChange={e => {
                        const val = e.target.value
                        setSelectedRecord(prev => prev ? { ...prev, arrivalNotes: val } : null)
                      }} />
                      <Button size="sm" variant="outline" className="mt-1" onClick={() => handleUpdateArrivalNotes(selectedRecord.id, selectedRecord.arrivalNotes)}>حفظ</Button>
                    </div>
                  </div>
                </div>
              </>
            )}
          </SheetContent>
        </Sheet>

        <AIResultSheet open={showAiSheet} onOpenChange={setShowAiSheet} title="تحليل الحضور الذكي" subtitle="تحليل أداء التحضير في الباص والوصول" result={aiResult} loading={aiLoading} loadingContext="جاري تحليل بيانات الحضور..." />
      </div>
    </Layout>
  )
}
