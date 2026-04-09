import { useState, useMemo } from "react"
import { Layout } from "@/components/Layout"
import { Card, CardContent, CardHeader, CardTitle } from "@/components/ui/card"
import { Button } from "@/components/ui/button"
import { Badge } from "@/components/ui/badge"
import { Input } from "@/components/ui/input"
import { Select, SelectContent, SelectItem, SelectTrigger, SelectValue } from "@/components/ui/select"
import { Table, TableBody, TableCell, TableHead, TableHeader, TableRow } from "@/components/ui/table"
import { Sheet, SheetContent, SheetHeader, SheetTitle } from "@/components/ui/sheet"
import { Dialog, DialogContent, DialogHeader, DialogTitle, DialogFooter } from "@/components/ui/dialog"
import { Label } from "@/components/ui/label"
import { Textarea } from "@/components/ui/textarea"
import { Tabs, TabsContent, TabsList, TabsTrigger } from "@/components/ui/tabs"
import { toast } from "@/components/ui/sonner"
import { StatCard } from "@/components/StatCard"
import { RowActionsMenu } from "@/components/RowActionsMenu"
import { useAcademyRoutes } from "@/hooks/useAcademyRoutes"
import { useAcademyTrips, type AcademyDailyTrip } from "@/hooks/useAcademyTrips"
import { statusColor, type DailyTrip } from "@/utils/academyHelpers"
import {
  Search, Plus, CheckCircle2, Bus, Users, Clock, AlertTriangle,
  MapPin, Gauge, Calendar, Route, Filter, RotateCcw, Sparkles, Printer
} from "lucide-react"

const generateId = () => `DT-${String(Math.floor(Math.random() * 9000) + 1000).padStart(3, "0")}`

const emptyForm = (): Omit<DailyTrip, "id"> => ({
  date: new Date().toISOString().split("T")[0],
  routeId: "", routeName: "", academy: "", driver: "", vehicle: "",
  studentsBoarded: 0, studentsExpected: 0, absentStudents: [],
  departureTime: "", arrivalTime: "", onTimeStatus: "في الوقت",
  odometerStart: 0, odometerEnd: 0, distanceKm: 0,
  tripType: "ذهاب", period: "صباحي", status: "جارٍ",
  notes: "", reviewStatus: "بانتظار المراجعة", reviewedBy: "",
})

export default function TransportDailyTrips() {
  const { routes: dbRoutes } = useAcademyRoutes()
  const { trips: dbTrips, isLoading, createTrip, updateTrip, deleteTrip } = useAcademyTrips()

  // Map DB trips to UI type
  const mappedTrips: DailyTrip[] = dbTrips.map(t => ({
    id: t.id, date: t.date, routeId: t.route_id || "", routeName: t.route_name,
    academy: t.academy, driver: t.driver, vehicle: t.vehicle,
    studentsBoarded: t.students_boarded, studentsExpected: t.students_expected,
    absentStudents: Array.isArray(t.absent_students) ? t.absent_students as string[] : [],
    departureTime: t.departure_time, arrivalTime: t.arrival_time, onTimeStatus: t.on_time_status,
    odometerStart: Number(t.odometer_start), odometerEnd: Number(t.odometer_end), distanceKm: Number(t.distance_km),
    tripType: t.trip_type, period: t.period, status: t.status,
    notes: t.notes, reviewStatus: t.review_status, reviewedBy: t.reviewed_by,
  }))

  const [trips, setTrips] = useState<DailyTrip[]>([])
  useState(() => { if (mappedTrips.length) setTrips(mappedTrips) })
  // Sync from DB
  const tripsToUse = mappedTrips.length > 0 ? mappedTrips : trips

  const [search, setSearch] = useState("")
  const [filterStatus, setFilterStatus] = useState("all")
  const [filterRoute, setFilterRoute] = useState("all")
  const [filterType, setFilterType] = useState("all")
  const [filterPeriod, setFilterPeriod] = useState("all")
  const [filterDate, setFilterDate] = useState("")
  const [selectedTrip, setSelectedTrip] = useState<DailyTrip | null>(null)
  const [showForm, setShowForm] = useState(false)
  const [editingTrip, setEditingTrip] = useState<DailyTrip | null>(null)
  const [showDeleteConfirm, setShowDeleteConfirm] = useState<string | null>(null)
  const [showAI, setShowAI] = useState(false)
  const [aiResult, setAIResult] = useState("")
  const [aiLoading, setAILoading] = useState(false)
  const [form, setForm] = useState(emptyForm())
  const routes = dbRoutes.map(r => ({ id: r.id, routeName: r.route_name, academy: r.academy, driver: r.driver, vehicle: r.vehicle, totalStudents: r.total_students, distanceKm: Number(r.distance_km), startTime: r.start_time, endTime: r.end_time, pickupStops: r.pickup_stops }))

  // ─── Filters ───
  const filtered = useMemo(() => trips.filter(t => {
    if (filterStatus !== "all" && t.status !== filterStatus) return false
    if (filterRoute !== "all" && t.routeId !== filterRoute) return false
    if (filterType !== "all" && t.tripType !== filterType) return false
    if (filterPeriod !== "all" && t.period !== filterPeriod) return false
    if (filterDate && t.date !== filterDate) return false
    if (search && !t.routeName.includes(search) && !t.driver.includes(search) && !t.id.includes(search) && !t.academy.includes(search)) return false
    return true
  }), [trips, filterStatus, filterRoute, filterType, filterPeriod, filterDate, search])

  // ─── Stats ───
  const completed = trips.filter(t => t.status === "مكتمل").length
  const totalBoarded = trips.reduce((s, t) => s + t.studentsBoarded, 0)
  const totalExpected = trips.reduce((s, t) => s + t.studentsExpected, 0)
  const onTime = trips.filter(t => t.onTimeStatus === "في الوقت").length
  const delayed = trips.filter(t => t.onTimeStatus !== "في الوقت").length
  const attendanceRate = totalExpected > 0 ? Math.round((totalBoarded / totalExpected) * 100) : 0

  // ─── Route Auto-fill ───
  const handleRouteChange = (routeId: string) => {
    const route = routes.find(r => r.id === routeId)
    if (route) {
      setForm(prev => ({
        ...prev,
        routeId, routeName: route.routeName, academy: route.academy,
        driver: route.driver, vehicle: route.vehicle,
        studentsExpected: route.totalStudents, distanceKm: route.distanceKm,
      }))
    } else {
      setForm(prev => ({ ...prev, routeId }))
    }
  }

  // ─── Calculate on-time status ───
  const calcOnTimeStatus = (departure: string, routeId: string): string => {
    const route = routes.find(r => r.id === routeId)
    if (!route || !departure) return "في الوقت"
    const [sh, sm] = route.startTime.split(":").map(Number)
    const [dh, dm] = departure.split(":").map(Number)
    const diff = (dh * 60 + dm) - (sh * 60 + sm)
    if (diff <= 0) return "في الوقت"
    return `تأخير ${diff} دقائق`
  }

  // ─── Save (Add/Edit) ───
  const handleSave = () => {
    if (!form.routeId) { toast.error("يرجى اختيار المسار"); return }
    if (!form.departureTime) { toast.error("يرجى إدخال وقت الانطلاق"); return }

    const onTimeStatus = calcOnTimeStatus(form.departureTime, form.routeId)
    const odometerDist = form.odometerEnd > form.odometerStart ? form.odometerEnd - form.odometerStart : form.distanceKm
    const absent = form.studentsExpected - form.studentsBoarded

    const tripData: DailyTrip = {
      ...form,
      id: editingTrip?.id || generateId(),
      onTimeStatus,
      distanceKm: odometerDist,
      status: form.arrivalTime ? "مكتمل" : "جارٍ",
    }

    if (editingTrip) {
      setTrips(prev => prev.map(t => t.id === editingTrip.id ? tripData : t))
      toast.success("تم تحديث بيانات الرحلة بنجاح")
    } else {
      setTrips(prev => [tripData, ...prev])
      toast.success("تم تسجيل الرحلة بنجاح")
    }
    closeForm()
  }

  // ─── Delete ───
  const handleDelete = (id: string) => {
    setTrips(prev => prev.filter(t => t.id !== id))
    setShowDeleteConfirm(null)
    toast.success("تم حذف الرحلة بنجاح")
  }

  // ─── Open Edit ───
  const openEdit = (trip: DailyTrip) => {
    setEditingTrip(trip)
    setForm({ ...trip })
    setShowForm(true)
  }

  const closeForm = () => {
    setShowForm(false)
    setEditingTrip(null)
    setForm(emptyForm())
  }

  const resetFilters = () => {
    setSearch(""); setFilterStatus("all"); setFilterRoute("all")
    setFilterType("all"); setFilterPeriod("all"); setFilterDate("")
  }

  // ─── AI Analysis ───
  const runAIAnalysis = async () => {
    setAILoading(true)
    setShowAI(true)
    setAIResult("")
    try {
      const summaryData = {
        totalTrips: trips.length,
        completed,
        delayed,
        onTime,
        attendanceRate,
        totalBoarded,
        totalExpected,
        routes: trips.map(t => ({ route: t.routeName, driver: t.driver, students: `${t.studentsBoarded}/${t.studentsExpected}`, onTime: t.onTimeStatus, status: t.status })),
      }
      const resp = await fetch(`${import.meta.env.VITE_SUPABASE_URL}/functions/v1/academy-trips-ai`, {
        method: "POST",
        headers: {
          "Content-Type": "application/json",
          Authorization: `Bearer ${import.meta.env.VITE_SUPABASE_PUBLISHABLE_KEY}`,
        },
        body: JSON.stringify({ data: summaryData }),
      })
      if (!resp.ok || !resp.body) throw new Error("AI error")
      const reader = resp.body.getReader()
      const decoder = new TextDecoder()
      let text = ""
      let buffer = ""
      while (true) {
        const { done, value } = await reader.read()
        if (done) break
        buffer += decoder.decode(value, { stream: true })
        let nl: number
        while ((nl = buffer.indexOf("\n")) !== -1) {
          let line = buffer.slice(0, nl)
          buffer = buffer.slice(nl + 1)
          if (line.endsWith("\r")) line = line.slice(0, -1)
          if (!line.startsWith("data: ")) continue
          const json = line.slice(6).trim()
          if (json === "[DONE]") break
          try {
            const parsed = JSON.parse(json)
            const c = parsed.choices?.[0]?.delta?.content
            if (c) { text += c; setAIResult(text) }
          } catch { }
        }
      }
    } catch {
      setAIResult("⚠️ تعذر الوصول لخدمة التحليل الذكي. يرجى المحاولة لاحقاً.")
    }
    setAILoading(false)
  }

  // ─── Print ───
  const getTripPrintContent = (t: DailyTrip) => `
    <div class="info-grid">
      <div class="info-item"><div class="info-label">رقم الرحلة</div><div class="info-value">${t.id}</div></div>
      <div class="info-item"><div class="info-label">التاريخ</div><div class="info-value">${t.date}</div></div>
      <div class="info-item"><div class="info-label">المسار</div><div class="info-value">${t.routeName}</div></div>
      <div class="info-item"><div class="info-label">الأكاديمية</div><div class="info-value">${t.academy}</div></div>
      <div class="info-item"><div class="info-label">السائق</div><div class="info-value">${t.driver}</div></div>
      <div class="info-item"><div class="info-label">المركبة</div><div class="info-value">${t.vehicle}</div></div>
      <div class="info-item"><div class="info-label">نوع الرحلة</div><div class="info-value">${t.tripType} - ${t.period}</div></div>
      <div class="info-item"><div class="info-label">الحالة</div><div class="info-value">${t.status}</div></div>
    </div>
    <h2>بيانات التنفيذ</h2>
    <table><tr><th>البند</th><th>القيمة</th></tr>
      <tr><td>الطلاب الحاضرون / المتوقع</td><td>${t.studentsBoarded} / ${t.studentsExpected}</td></tr>
      <tr><td>وقت الانطلاق</td><td>${t.departureTime}</td></tr>
      <tr><td>وقت الوصول</td><td>${t.arrivalTime || "—"}</td></tr>
      <tr><td>الالتزام بالموعد</td><td>${t.onTimeStatus}</td></tr>
      <tr><td>المسافة</td><td>${t.distanceKm} كم</td></tr>
      <tr><td>العداد (بداية)</td><td>${t.odometerStart}</td></tr>
      <tr><td>العداد (نهاية)</td><td>${t.odometerEnd}</td></tr>
    </table>
    ${t.absentStudents.length > 0 ? `<h2>الطلاب الغائبون</h2><p>${t.absentStudents.join("، ")}</p>` : ""}
    ${t.notes ? `<h2>ملاحظات</h2><p>${t.notes}</p>` : ""}`

  const printAllTrips = () => {
    const rows = filtered.map((t, i) => `<tr><td>${i + 1}</td><td>${t.id}</td><td>${t.date}</td><td>${t.routeName}</td><td>${t.driver}</td><td>${t.studentsBoarded}/${t.studentsExpected}</td><td>${t.departureTime}</td><td>${t.arrivalTime}</td><td>${t.onTimeStatus}</td><td>${t.status}</td></tr>`).join("")
    const html = `<!DOCTYPE html><html dir="rtl"><head><meta charset="utf-8"><title>سجل الرحلات اليومية</title>
    <style>body{font-family:'Segoe UI',Tahoma,sans-serif;padding:30px;direction:rtl;font-size:12px}
    h1{color:#1a5632;text-align:center;font-size:18px;border-bottom:3px solid #d4af37;padding-bottom:8px}
    table{width:100%;border-collapse:collapse;margin:15px 0}th,td{border:1px solid #999;padding:5px 8px;text-align:right;font-size:11px}
    th{background:#e8f5e9;color:#1a5632;font-weight:bold}
    .summary{display:flex;gap:20px;margin:10px 0;font-size:12px}
    .summary span{background:#f0f4e8;padding:4px 12px;border-radius:6px}
    @media print{body{padding:10px}}</style></head><body>
    <div style="display:flex;justify-content:space-between;align-items:center"><span style="font-size:16px;font-weight:bold;color:#1a5632">جمعية أبناء الخيرية</span><span style="color:#666;font-size:11px">${new Date().toLocaleDateString("ar-SA")}</span></div>
    <h1>سجل الرحلات اليومية</h1>
    <div class="summary"><span>الإجمالي: ${filtered.length}</span><span>المكتمل: ${filtered.filter(t => t.status === "مكتمل").length}</span><span>الطلاب: ${filtered.reduce((s, t) => s + t.studentsBoarded, 0)}</span></div>
    <table><tr><th>م</th><th>الرقم</th><th>التاريخ</th><th>المسار</th><th>السائق</th><th>الطلاب</th><th>الانطلاق</th><th>الوصول</th><th>الالتزام</th><th>الحالة</th></tr>${rows}</table>
    <div style="margin-top:30px;display:flex;justify-content:space-around"><div>المُعد: ________</div><div>المُراجع: ________</div><div>التاريخ: __/__/____</div></div>
    </body></html>`
    const w = window.open("", "_blank")
    if (w) { w.document.write(html); w.document.close(); w.print() }
  }

  return (
    <Layout title="الرحلات اليومية">
      <div className="space-y-5" dir="rtl">
        {/* Stats */}
        <div className="grid grid-cols-2 md:grid-cols-4 gap-3">
          <StatCard title="رحلات اليوم" value={trips.length} icon={Bus} variant="primary" subtitle="إجمالي الرحلات" />
          <StatCard title="مكتملة" value={completed} icon={CheckCircle2} variant="green" subtitle={`من ${trips.length} رحلة`} />
          <StatCard title="نسبة الحضور" value={`${attendanceRate}%`} icon={Users} variant="blue" subtitle={`${totalBoarded} من ${totalExpected} طالب`} />
          <StatCard title="الالتزام بالمواعيد" value={onTime} icon={Clock} variant="amber" subtitle={delayed > 0 ? `${delayed} رحلة متأخرة` : "جميعها في الوقت"} />
        </div>

        {/* Filters */}
        <Card>
          <CardHeader className="pb-2">
            <div className="flex items-center justify-between">
              <CardTitle className="text-sm flex items-center gap-2"><Filter className="h-4 w-4 text-primary" /> فلاتر البحث</CardTitle>
              <Button variant="ghost" size="sm" onClick={resetFilters} className="text-xs gap-1"><RotateCcw className="h-3 w-3" /> إعادة ضبط</Button>
            </div>
          </CardHeader>
          <CardContent>
            <div className="grid grid-cols-2 md:grid-cols-6 gap-2">
              <div className="relative">
                <Search className="absolute right-3 top-2.5 h-4 w-4 text-muted-foreground" />
                <Input className="pr-9" placeholder="بحث بالاسم أو الرقم..." value={search} onChange={e => setSearch(e.target.value)} />
              </div>
              <Input type="date" value={filterDate} onChange={e => setFilterDate(e.target.value)} placeholder="التاريخ" />
              <Select value={filterRoute} onValueChange={setFilterRoute}>
                <SelectTrigger><SelectValue placeholder="المسار" /></SelectTrigger>
                <SelectContent>
                  <SelectItem value="all">جميع المسارات</SelectItem>
                  {routes.map(r => <SelectItem key={r.id} value={r.id}>{r.routeName}</SelectItem>)}
                </SelectContent>
              </Select>
              <Select value={filterType} onValueChange={setFilterType}>
                <SelectTrigger><SelectValue placeholder="النوع" /></SelectTrigger>
                <SelectContent>
                  <SelectItem value="all">الكل</SelectItem>
                  <SelectItem value="ذهاب">ذهاب</SelectItem>
                  <SelectItem value="إياب">إياب</SelectItem>
                </SelectContent>
              </Select>
              <Select value={filterPeriod} onValueChange={setFilterPeriod}>
                <SelectTrigger><SelectValue placeholder="الفترة" /></SelectTrigger>
                <SelectContent>
                  <SelectItem value="all">الكل</SelectItem>
                  <SelectItem value="صباحي">صباحي</SelectItem>
                  <SelectItem value="مسائي">مسائي</SelectItem>
                </SelectContent>
              </Select>
              <Select value={filterStatus} onValueChange={setFilterStatus}>
                <SelectTrigger><SelectValue placeholder="الحالة" /></SelectTrigger>
                <SelectContent>
                  <SelectItem value="all">الكل</SelectItem>
                  <SelectItem value="مكتمل">مكتمل</SelectItem>
                  <SelectItem value="جارٍ">جارٍ</SelectItem>
                </SelectContent>
              </Select>
            </div>
          </CardContent>
        </Card>

        {/* Data Table */}
        <Card>
          <CardHeader className="pb-3">
            <div className="flex flex-wrap items-center justify-between gap-3">
              <CardTitle className="text-base flex items-center gap-2"><Bus className="h-5 w-5 text-primary" /> سجل الرحلات اليومية <Badge variant="outline" className="text-xs">{filtered.length}</Badge></CardTitle>
              <div className="flex gap-2">
                <Button variant="outline" size="sm" onClick={runAIAnalysis} className="gap-1"><Sparkles className="h-3.5 w-3.5" /> تحليل ذكي</Button>
                <Button variant="outline" size="sm" onClick={printAllTrips} className="gap-1"><Printer className="h-3.5 w-3.5" /> طباعة</Button>
                <Button size="sm" onClick={() => { setEditingTrip(null); setForm(emptyForm()); setShowForm(true) }} className="gap-1"><Plus className="h-3.5 w-3.5" /> تسجيل رحلة</Button>
              </div>
            </div>
          </CardHeader>
          <CardContent>
            <Table>
              <TableHeader><TableRow>
                <TableHead>الرقم</TableHead><TableHead>التاريخ</TableHead><TableHead>المسار</TableHead><TableHead>الأكاديمية</TableHead>
                <TableHead>السائق</TableHead><TableHead>النوع</TableHead><TableHead>الطلاب</TableHead><TableHead>الانطلاق</TableHead><TableHead>الوصول</TableHead>
                <TableHead>الالتزام</TableHead><TableHead>الحالة</TableHead><TableHead>إجراءات</TableHead>
              </TableRow></TableHeader>
              <TableBody>
                {filtered.length === 0 ? (
                  <TableRow><TableCell colSpan={12} className="text-center py-8 text-muted-foreground">لا توجد رحلات تطابق معايير البحث</TableCell></TableRow>
                ) : filtered.map(t => (
                  <TableRow key={t.id}>
                    <TableCell className="font-mono text-xs">{t.id}</TableCell>
                    <TableCell className="font-mono text-xs">{t.date}</TableCell>
                    <TableCell className="font-medium">{t.routeName}</TableCell>
                    <TableCell>{t.academy}</TableCell>
                    <TableCell>{t.driver}</TableCell>
                    <TableCell><Badge variant="outline" className="text-[10px]">{t.tripType} - {t.period}</Badge></TableCell>
                    <TableCell>
                      <Badge variant="outline" className={t.studentsBoarded < t.studentsExpected ? "border-amber-300 text-amber-700" : ""}>
                        {t.studentsBoarded}/{t.studentsExpected}
                      </Badge>
                    </TableCell>
                    <TableCell className="font-mono text-xs">{t.departureTime}</TableCell>
                    <TableCell className="font-mono text-xs">{t.arrivalTime || "—"}</TableCell>
                    <TableCell><Badge className={statusColor(t.onTimeStatus)}>{t.onTimeStatus}</Badge></TableCell>
                    <TableCell><Badge className={statusColor(t.status)}>{t.status}</Badge></TableCell>
                    <TableCell>
                      <RowActionsMenu
                        onView={() => setSelectedTrip(t)}
                        onEdit={() => openEdit(t)}
                        onDelete={() => setShowDeleteConfirm(t.id)}
                        hide={["attachments"]}
                        printConfig={{ title: `سجل رحلة - ${t.routeName}`, formCode: "AC-02", getContentHTML: () => getTripPrintContent(t) }}
                      />
                    </TableCell>
                  </TableRow>
                ))}
              </TableBody>
            </Table>
          </CardContent>
        </Card>

        {/* ─── Trip Detail Sheet ─── */}
        <Sheet open={!!selectedTrip} onOpenChange={() => setSelectedTrip(null)}>
          <SheetContent side="left" className="w-[480px] sm:w-[540px] flex flex-col">
            <SheetHeader className="shrink-0"><SheetTitle className="text-right pt-4">تفاصيل الرحلة {selectedTrip?.id}</SheetTitle></SheetHeader>
            {selectedTrip && (
              <div className="flex-1 overflow-y-auto mt-4 space-y-3 px-1" dir="rtl">
                <div className="form-container">
                  <h3 className="section-title"><span className="section-number">1</span> بيانات الرحلة</h3>
                  {([["رقم الرحلة", selectedTrip.id], ["التاريخ", selectedTrip.date], ["المسار", selectedTrip.routeName], ["الأكاديمية", selectedTrip.academy], ["السائق", selectedTrip.driver], ["المركبة", selectedTrip.vehicle], ["النوع", `${selectedTrip.tripType} - ${selectedTrip.period}`]] as [string, string][]).map(([k, v]) => (
                    <div key={k} className="flex justify-between border-b border-border/50 pb-1.5"><span className="text-xs text-muted-foreground">{k}</span><span className="text-sm font-medium">{v}</span></div>
                  ))}
                </div>
                <div className="form-container gold">
                  <h3 className="section-title gold"><span className="section-number gold">2</span> التنفيذ والالتزام</h3>
                  {([["الطلاب (حاضر/متوقع)", `${selectedTrip.studentsBoarded} / ${selectedTrip.studentsExpected}`], ["وقت الانطلاق", selectedTrip.departureTime], ["وقت الوصول", selectedTrip.arrivalTime || "—"], ["المسافة", `${selectedTrip.distanceKm} كم`], ["العداد (بداية)", String(selectedTrip.odometerStart)], ["العداد (نهاية)", String(selectedTrip.odometerEnd)], ["الالتزام", selectedTrip.onTimeStatus]] as [string, string][]).map(([k, v]) => (
                    <div key={k} className="flex justify-between border-b border-border/50 pb-1.5"><span className="text-xs text-muted-foreground">{k}</span><span className="text-sm font-medium">{v}</span></div>
                  ))}
                </div>
                <div className="form-container">
                  <h3 className="section-title"><span className="section-number">3</span> المراجعة والحالة</h3>
                  <div className="flex justify-between border-b border-border/50 pb-1.5"><span className="text-xs text-muted-foreground">الحالة</span><Badge className={statusColor(selectedTrip.status)}>{selectedTrip.status}</Badge></div>
                  <div className="flex justify-between border-b border-border/50 pb-1.5"><span className="text-xs text-muted-foreground">حالة المراجعة</span><Badge className={statusColor(selectedTrip.reviewStatus)}>{selectedTrip.reviewStatus}</Badge></div>
                  {selectedTrip.reviewedBy && <div className="flex justify-between border-b border-border/50 pb-1.5"><span className="text-xs text-muted-foreground">المُراجع</span><span className="text-sm font-medium">{selectedTrip.reviewedBy}</span></div>}
                </div>
                {selectedTrip.absentStudents.length > 0 && (
                  <div className="summary-card"><p className="text-xs font-bold mb-1 flex items-center gap-1"><AlertTriangle className="h-3 w-3" /> الطلاب الغائبون ({selectedTrip.absentStudents.length})</p><p className="text-sm">{selectedTrip.absentStudents.join("، ")}</p></div>
                )}
                {selectedTrip.notes && (
                  <div className="summary-card"><p className="text-xs font-bold mb-1">📝 ملاحظات</p><p className="text-sm">{selectedTrip.notes}</p></div>
                )}
              </div>
            )}
          </SheetContent>
        </Sheet>

        {/* ─── Add/Edit Trip Dialog ─── */}
        <Dialog open={showForm} onOpenChange={closeForm}>
          <DialogContent className="max-w-2xl max-h-[90vh] flex flex-col" dir="rtl">
            <DialogHeader className="shrink-0">
              <DialogTitle className="dialog-header-brand"><Bus className="h-5 w-5" /> {editingTrip ? "تعديل الرحلة" : "تسجيل رحلة جديدة"}</DialogTitle>
            </DialogHeader>

            <Tabs defaultValue="basic" dir="rtl" className="flex-1 flex flex-col min-h-0">
              <TabsList className="grid grid-cols-2 w-full shrink-0">
                <TabsTrigger value="basic">بيانات الرحلة</TabsTrigger>
                <TabsTrigger value="execution">التنفيذ والملاحظات</TabsTrigger>
              </TabsList>

              <TabsContent value="basic" className="flex-1 min-h-0 mt-3 overflow-y-auto space-y-4 px-1">
                <div className="form-container">
                  <h3 className="section-title"><span className="section-number">1</span> المسار والتوقيت</h3>
                  <div className="grid grid-cols-2 gap-3">
                    <div>
                      <Label className="text-xs">المسار *</Label>
                      <Select value={form.routeId} onValueChange={handleRouteChange}>
                        <SelectTrigger><SelectValue placeholder="اختر المسار" /></SelectTrigger>
                        <SelectContent>{routes.map(r => <SelectItem key={r.id} value={r.id}>{r.routeName}</SelectItem>)}</SelectContent>
                      </Select>
                    </div>
                    <div><Label className="text-xs">التاريخ *</Label><Input type="date" value={form.date} onChange={e => setForm(p => ({ ...p, date: e.target.value }))} /></div>
                    <div>
                      <Label className="text-xs">نوع الرحلة</Label>
                      <Select value={form.tripType} onValueChange={v => setForm(p => ({ ...p, tripType: v }))}>
                        <SelectTrigger><SelectValue /></SelectTrigger>
                        <SelectContent><SelectItem value="ذهاب">ذهاب</SelectItem><SelectItem value="إياب">إياب</SelectItem></SelectContent>
                      </Select>
                    </div>
                    <div>
                      <Label className="text-xs">الفترة</Label>
                      <Select value={form.period} onValueChange={v => setForm(p => ({ ...p, period: v }))}>
                        <SelectTrigger><SelectValue /></SelectTrigger>
                        <SelectContent><SelectItem value="صباحي">صباحي</SelectItem><SelectItem value="مسائي">مسائي</SelectItem></SelectContent>
                      </Select>
                    </div>
                  </div>
                </div>
                {form.routeId && (
                  <div className="form-container gold">
                    <h3 className="section-title gold"><span className="section-number gold">2</span> بيانات تلقائية (من المسار)</h3>
                    <div className="grid grid-cols-2 gap-2 text-sm">
                      {([["الأكاديمية", form.academy], ["السائق", form.driver], ["المركبة", form.vehicle], ["الطلاب المتوقع", String(form.studentsExpected)], ["المسافة", `${form.distanceKm} كم`]] as [string, string][]).map(([k, v]) => (
                        <div key={k} className="flex justify-between border-b border-border/30 pb-1"><span className="text-xs text-muted-foreground">{k}</span><span className="font-medium text-xs">{v}</span></div>
                      ))}
                    </div>
                  </div>
                )}
              </TabsContent>

              <TabsContent value="execution" className="flex-1 min-h-0 mt-3 overflow-y-auto space-y-4 px-1">
                <div className="form-container">
                  <h3 className="section-title"><span className="section-number">3</span> بيانات التنفيذ</h3>
                  <div className="grid grid-cols-2 gap-3">
                    <div><Label className="text-xs">الطلاب الحاضرين</Label><Input type="number" value={form.studentsBoarded || ""} onChange={e => setForm(p => ({ ...p, studentsBoarded: Number(e.target.value) }))} /></div>
                    <div><Label className="text-xs">الطلاب المتوقع</Label><Input type="number" value={form.studentsExpected || ""} onChange={e => setForm(p => ({ ...p, studentsExpected: Number(e.target.value) }))} /></div>
                    <div><Label className="text-xs">وقت الانطلاق *</Label><Input type="time" value={form.departureTime} onChange={e => setForm(p => ({ ...p, departureTime: e.target.value }))} /></div>
                    <div><Label className="text-xs">وقت الوصول</Label><Input type="time" value={form.arrivalTime} onChange={e => setForm(p => ({ ...p, arrivalTime: e.target.value }))} /></div>
                    <div><Label className="text-xs">العداد (بداية)</Label><Input type="number" value={form.odometerStart || ""} onChange={e => setForm(p => ({ ...p, odometerStart: Number(e.target.value) }))} /></div>
                    <div><Label className="text-xs">العداد (نهاية)</Label><Input type="number" value={form.odometerEnd || ""} onChange={e => setForm(p => ({ ...p, odometerEnd: Number(e.target.value) }))} /></div>
                  </div>
                </div>
                <div className="form-container gold">
                  <h3 className="section-title gold"><span className="section-number gold">4</span> الحالة والملاحظات</h3>
                  <div className="grid grid-cols-2 gap-3">
                    <div>
                      <Label className="text-xs">حالة الرحلة</Label>
                      <Select value={form.status} onValueChange={v => setForm(p => ({ ...p, status: v }))}>
                        <SelectTrigger><SelectValue /></SelectTrigger>
                        <SelectContent><SelectItem value="جارٍ">جارٍ</SelectItem><SelectItem value="مكتمل">مكتمل</SelectItem></SelectContent>
                      </Select>
                    </div>
                    <div>
                      <Label className="text-xs">حالة المراجعة</Label>
                      <Select value={form.reviewStatus} onValueChange={v => setForm(p => ({ ...p, reviewStatus: v }))}>
                        <SelectTrigger><SelectValue /></SelectTrigger>
                        <SelectContent><SelectItem value="بانتظار المراجعة">بانتظار المراجعة</SelectItem><SelectItem value="تمت المراجعة">تمت المراجعة</SelectItem></SelectContent>
                      </Select>
                    </div>
                  </div>
                  <div className="mt-2"><Label className="text-xs">ملاحظات</Label><Textarea value={form.notes} onChange={e => setForm(p => ({ ...p, notes: e.target.value }))} placeholder="ملاحظات إضافية..." rows={3} /></div>
                </div>
              </TabsContent>
            </Tabs>

            <DialogFooter className="shrink-0 pt-3 border-t">
              <Button variant="outline" onClick={closeForm}>إلغاء</Button>
              <Button onClick={handleSave}>{editingTrip ? "تحديث الرحلة" : "حفظ الرحلة"}</Button>
            </DialogFooter>
          </DialogContent>
        </Dialog>

        {/* ─── Delete Confirm ─── */}
        <Dialog open={!!showDeleteConfirm} onOpenChange={() => setShowDeleteConfirm(null)}>
          <DialogContent className="max-w-sm" dir="rtl">
            <DialogHeader><DialogTitle className="text-right">تأكيد الحذف</DialogTitle></DialogHeader>
            <p className="text-sm text-muted-foreground">هل أنت متأكد من حذف هذه الرحلة؟ لا يمكن التراجع عن هذا الإجراء.</p>
            <DialogFooter>
              <Button variant="outline" onClick={() => setShowDeleteConfirm(null)}>إلغاء</Button>
              <Button variant="destructive" onClick={() => showDeleteConfirm && handleDelete(showDeleteConfirm)}>حذف</Button>
            </DialogFooter>
          </DialogContent>
        </Dialog>

        {/* ─── AI Analysis Sheet ─── */}
        <Sheet open={showAI} onOpenChange={setShowAI}>
          <SheetContent side="left" className="w-[500px] sm:w-[600px] flex flex-col">
            <SheetHeader className="shrink-0">
              <SheetTitle className="text-right pt-4 flex items-center gap-2"><Sparkles className="h-5 w-5 text-primary" /> التحليل الذكي للرحلات</SheetTitle>
            </SheetHeader>
            <div className="flex-1 overflow-y-auto mt-4 px-1" dir="rtl">
              {aiLoading && !aiResult && (
                <div className="flex flex-col items-center justify-center py-12 gap-3">
                  <div className="h-8 w-8 border-2 border-primary border-t-transparent rounded-full animate-spin" />
                  <p className="text-sm text-muted-foreground">جارٍ تحليل بيانات الرحلات...</p>
                </div>
              )}
              {aiResult && (
                <div className="prose prose-sm max-w-none text-right leading-relaxed whitespace-pre-wrap text-sm">
                  {aiResult}
                </div>
              )}
            </div>
          </SheetContent>
        </Sheet>
      </div>
    </Layout>
  )
}
