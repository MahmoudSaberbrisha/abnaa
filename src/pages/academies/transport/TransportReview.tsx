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
import { Textarea } from "@/components/ui/textarea"
import { Label } from "@/components/ui/label"
import { ScrollArea } from "@/components/ui/scroll-area"
import { toast } from "@/components/ui/sonner"
import { StatCard } from "@/components/StatCard"
import { RowActionsMenu } from "@/components/RowActionsMenu"
import { AIResultSheet } from "@/components/events/AIResultSheet"
import { useAcademyRoutes } from "@/hooks/useAcademyRoutes"
import { useAcademyTrips } from "@/hooks/useAcademyTrips"
import { statusColor, type DailyTrip } from "@/utils/academyHelpers"
import {
  Search, CheckCircle2, Sparkles, ClipboardCheck, Clock, AlertTriangle, Eye,
  Star, RotateCcw, Printer, XCircle, ThumbsUp, ThumbsDown, Bus, Shield, Users,
  TrendingUp, FileCheck
} from "lucide-react"

const SUPABASE_URL = import.meta.env.VITE_SUPABASE_URL

// Review record type
type ReviewRecord = DailyTrip & {
  reviewRating: number // 1-5
  reviewNotes: string
  reviewDate: string
  safetyScore: number // 1-5
  punctualityScore: number // 1-5
  attendanceScore: number // 1-5
}

// Convert trips to review records
const initReviews = (trips: DailyTrip[]): ReviewRecord[] => trips.map(t => ({
  ...t,
  reviewRating: t.reviewStatus === "تمت المراجعة" ? 4 : 0,
  reviewNotes: t.reviewStatus === "تمت المراجعة" ? "رحلة منفذة بشكل جيد" : "",
  reviewDate: t.reviewStatus === "تمت المراجعة" ? t.date : "",
  safetyScore: t.reviewStatus === "تمت المراجعة" ? 5 : 0,
  punctualityScore: t.reviewStatus === "تمت المراجعة" ? (t.onTimeStatus === "في الوقت" ? 5 : 3) : 0,
  attendanceScore: t.reviewStatus === "تمت المراجعة" ? (t.absentStudents.length === 0 ? 5 : 3) : 0,
}))

export default function TransportReview() {
  const { routes: dbRoutes } = useAcademyRoutes()
  const { trips: dbTrips, updateTrip } = useAcademyTrips()

  const initialRoutes = dbRoutes.map(r => ({
    id: r.id, routeName: r.route_name, academy: r.academy,
  }))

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

  const [reviews, setReviews] = useState<ReviewRecord[]>(initReviews(mappedTrips))

  // Filters
  const [search, setSearch] = useState("")
  const [filterDate, setFilterDate] = useState("")
  const [filterRoute, setFilterRoute] = useState("all")
  const [filterReviewStatus, setFilterReviewStatus] = useState("all")
  const [filterOnTime, setFilterOnTime] = useState("all")
  const [filterPeriod, setFilterPeriod] = useState("all")

  // Detail sheet
  const [selectedTrip, setSelectedTrip] = useState<ReviewRecord | null>(null)

  // Review dialog
  const [reviewDialog, setReviewDialog] = useState(false)
  const [reviewTarget, setReviewTarget] = useState<ReviewRecord | null>(null)
  const [reviewForm, setReviewForm] = useState({
    rating: 4, safetyScore: 5, punctualityScore: 4, attendanceScore: 4, notes: "",
  })

  // AI
  const [aiLoading, setAiLoading] = useState(false)
  const [aiResult, setAiResult] = useState("")
  const [showAiSheet, setShowAiSheet] = useState(false)

  const resetFilters = () => {
    setSearch(""); setFilterDate(""); setFilterRoute("all")
    setFilterReviewStatus("all"); setFilterOnTime("all"); setFilterPeriod("all")
  }

  const filtered = useMemo(() => reviews.filter(t => {
    if (filterDate && t.date !== filterDate) return false
    if (filterRoute !== "all" && t.routeId !== filterRoute) return false
    if (filterReviewStatus !== "all" && t.reviewStatus !== filterReviewStatus) return false
    if (filterOnTime !== "all") {
      if (filterOnTime === "ontime" && t.onTimeStatus !== "في الوقت") return false
      if (filterOnTime === "late" && t.onTimeStatus === "في الوقت") return false
    }
    if (filterPeriod !== "all" && t.period !== filterPeriod) return false
    if (search && !t.routeName.includes(search) && !t.driver.includes(search) && !t.id.includes(search) && !t.academy.includes(search)) return false
    return true
  }), [reviews, filterDate, filterRoute, filterReviewStatus, filterOnTime, filterPeriod, search])

  // Stats
  const reviewed = filtered.filter(t => t.reviewStatus === "تمت المراجعة").length
  const pending = filtered.filter(t => t.reviewStatus === "بانتظار المراجعة").length
  const withAbsent = filtered.filter(t => t.absentStudents.length > 0).length
  const lateTrips = filtered.filter(t => t.onTimeStatus !== "في الوقت").length
  const avgRating = reviewed > 0
    ? (filtered.filter(t => t.reviewRating > 0).reduce((s, t) => s + t.reviewRating, 0) / reviewed).toFixed(1)
    : "0"
  const totalStudents = filtered.reduce((s, t) => s + t.studentsBoarded, 0)

  // Open review dialog
  const openReviewDialog = (t: ReviewRecord) => {
    setReviewTarget(t)
    setReviewForm({
      rating: t.reviewRating || 4,
      safetyScore: t.safetyScore || 5,
      punctualityScore: t.punctualityScore || 4,
      attendanceScore: t.attendanceScore || 4,
      notes: t.reviewNotes || "",
    })
    setReviewDialog(true)
  }

  // Submit review
  const handleSubmitReview = () => {
    if (!reviewTarget) return
    const now = new Date().toISOString().slice(0, 10)
    // Persist to DB
    updateTrip.mutate({ id: reviewTarget.id, review_status: "تمت المراجعة", reviewed_by: "المراجع الحالي", notes: reviewForm.notes } as any)
    setReviews(prev => prev.map(t => t.id === reviewTarget.id ? {
      ...t,
      reviewStatus: "تمت المراجعة",
      reviewedBy: "المراجع الحالي",
      reviewRating: reviewForm.rating,
      safetyScore: reviewForm.safetyScore,
      punctualityScore: reviewForm.punctualityScore,
      attendanceScore: reviewForm.attendanceScore,
      reviewNotes: reviewForm.notes,
      reviewDate: now,
    } : t))
    setReviewDialog(false)
    setReviewTarget(null)
    toast.success(`تمت مراجعة واعتماد الرحلة ${reviewTarget.id} بنجاح`)
  }

  // Reject review
  const handleRejectReview = () => {
    if (!reviewTarget) return
    updateTrip.mutate({ id: reviewTarget.id, review_status: "مرفوضة", reviewed_by: "المراجع الحالي" } as any)
    setReviews(prev => prev.map(t => t.id === reviewTarget.id ? {
      ...t,
      reviewStatus: "مرفوضة",
      reviewedBy: "المراجع الحالي",
      reviewNotes: reviewForm.notes || "تحتاج إعادة مراجعة",
      reviewDate: new Date().toISOString().slice(0, 10),
    } : t))
    setReviewDialog(false)
    setReviewTarget(null)
    toast.error(`تم رفض الرحلة ${reviewTarget.id}`)
  }

  // Reset review
  const handleResetReview = (t: ReviewRecord) => {
    setReviews(prev => prev.map(r => r.id === t.id ? {
      ...r, reviewStatus: "بانتظار المراجعة", reviewedBy: "", reviewRating: 0,
      safetyScore: 0, punctualityScore: 0, attendanceScore: 0, reviewNotes: "", reviewDate: "",
    } : r))
    toast.info(`تم إعادة حالة المراجعة للرحلة ${t.id}`)
  }

  // AI Analysis (streaming)
  const handleAIAnalysis = async () => {
    setAiLoading(true); setShowAiSheet(true); setAiResult("")
    try {
      const resp = await fetch(`${SUPABASE_URL}/functions/v1/academy-review-ai`, {
        method: "POST",
        headers: { "Content-Type": "application/json", Authorization: `Bearer ${import.meta.env.VITE_SUPABASE_PUBLISHABLE_KEY}` },
        body: JSON.stringify({ data: filtered }),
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

  // Batch approve all pending
  const handleApproveAll = () => {
    const now = new Date().toISOString().slice(0, 10)
    const pendingIds = new Set(filtered.filter(t => t.reviewStatus === "بانتظار المراجعة").map(t => t.id))
    if (pendingIds.size === 0) { toast.info("لا توجد رحلات بانتظار المراجعة"); return }
    setReviews(prev => prev.map(t => pendingIds.has(t.id) ? {
      ...t, reviewStatus: "تمت المراجعة", reviewedBy: "المراجع الحالي",
      reviewRating: 4, safetyScore: 5, punctualityScore: t.onTimeStatus === "في الوقت" ? 5 : 3,
      attendanceScore: t.absentStudents.length === 0 ? 5 : 3,
      reviewNotes: "اعتماد جماعي", reviewDate: now,
    } : t))
    toast.success(`تم اعتماد ${pendingIds.size} رحلة دفعة واحدة`)
  }

  // Print
  const handlePrintAll = () => {
    const rows = filtered.map((t, i) =>
      `<tr><td>${i + 1}</td><td>${t.id}</td><td>${t.routeName}</td><td>${t.driver}</td>
       <td>${t.studentsBoarded}/${t.studentsExpected}</td><td>${t.onTimeStatus}</td>
       <td>${t.reviewStatus}</td><td>${renderStarsText(t.reviewRating)}</td><td>${t.reviewedBy || "-"}</td></tr>`
    ).join("")
    const html = `<!DOCTYPE html><html dir="rtl"><head><meta charset="utf-8"><title>تقرير مراجعة الرحلات</title>
    <style>body{font-family:'Segoe UI',Tahoma,sans-serif;padding:30px;direction:rtl;font-size:13px}
    h1{color:#1a5632;text-align:center;font-size:18px;border-bottom:3px solid #d4af37;padding-bottom:10px}
    table{width:100%;border-collapse:collapse;margin:15px 0}th,td{border:1px solid #999;padding:6px 10px;text-align:right}
    th{background:#e8f5e9;font-weight:bold;color:#1a5632}
    .summary{display:grid;grid-template-columns:repeat(3,1fr);gap:10px;margin:15px 0}
    .summary-item{background:#f0f7f4;border:1px solid #c8e6c9;border-radius:8px;padding:10px;text-align:center}
    .summary-item .num{font-size:24px;font-weight:bold;color:#1a5632}.summary-item .label{font-size:11px;color:#666}
    @media print{body{padding:15px}}</style></head><body>
    <div style="display:flex;justify-content:space-between;margin-bottom:10px"><span style="font-size:16px;font-weight:bold;color:#1a5632">جمعية أبناء الخيرية</span><span style="color:#666;font-size:12px">النموذج: AC-RV | التاريخ: ${new Date().toLocaleDateString("ar-SA")}</span></div>
    <h1>تقرير مراجعة وتقييم الرحلات اليومية</h1>
    <div class="summary">
      <div class="summary-item"><div class="num">${filtered.length}</div><div class="label">إجمالي الرحلات</div></div>
      <div class="summary-item"><div class="num">${reviewed}</div><div class="label">تمت مراجعتها</div></div>
      <div class="summary-item"><div class="num">${pending}</div><div class="label">بانتظار المراجعة</div></div>
      <div class="summary-item"><div class="num">${avgRating}</div><div class="label">متوسط التقييم</div></div>
      <div class="summary-item"><div class="num">${totalStudents}</div><div class="label">إجمالي الطلاب</div></div>
      <div class="summary-item"><div class="num">${lateTrips}</div><div class="label">رحلات متأخرة</div></div>
    </div>
    <table><tr><th>م</th><th>الرقم</th><th>المسار</th><th>السائق</th><th>الطلاب</th><th>الالتزام</th><th>المراجعة</th><th>التقييم</th><th>المراجع</th></tr>${rows}</table>
    <div style="margin-top:30px;display:grid;grid-template-columns:1fr 1fr;gap:20px">
      <div><strong>المراجع:</strong> ________________</div>
      <div><strong>المدير:</strong> ________________</div>
    </div></body></html>`
    const w = window.open("", "_blank")
    if (w) { w.document.write(html); w.document.close(); w.print() }
  }

  const renderStarsText = (r: number) => r > 0 ? "★".repeat(r) + "☆".repeat(5 - r) : "-"

  // Star rating component
  const StarRating = ({ value, onChange, size = "md" }: { value: number; onChange?: (v: number) => void; size?: "sm" | "md" }) => (
    <div className="flex gap-0.5">
      {[1, 2, 3, 4, 5].map(i => (
        <Star
          key={i}
          className={`${size === "sm" ? "h-3.5 w-3.5" : "h-5 w-5"} ${i <= value ? "text-amber-500 fill-amber-500" : "text-muted-foreground/30"} ${onChange ? "cursor-pointer hover:scale-110 transition-transform" : ""}`}
          onClick={() => onChange?.(i)}
        />
      ))}
    </div>
  )

  const getTripPrintContent = (t: ReviewRecord) => `
    <div style="display:grid;grid-template-columns:1fr 1fr;gap:8px;margin:10px 0">
      <div style="border:1px solid #ddd;padding:8px;border-radius:6px"><div style="font-size:11px;color:#666">رقم الرحلة</div><div style="font-weight:bold;color:#1a5632">${t.id}</div></div>
      <div style="border:1px solid #ddd;padding:8px;border-radius:6px"><div style="font-size:11px;color:#666">التاريخ</div><div style="font-weight:bold;color:#1a5632">${t.date}</div></div>
      <div style="border:1px solid #ddd;padding:8px;border-radius:6px"><div style="font-size:11px;color:#666">المسار</div><div style="font-weight:bold;color:#1a5632">${t.routeName}</div></div>
      <div style="border:1px solid #ddd;padding:8px;border-radius:6px"><div style="font-size:11px;color:#666">السائق</div><div style="font-weight:bold;color:#1a5632">${t.driver}</div></div>
    </div>
    <h3 style="color:#1a5632;font-size:14px;margin-top:15px">بيانات التنفيذ</h3>
    <table><tr><th>الطلاب</th><td>${t.studentsBoarded}/${t.studentsExpected}</td><th>الالتزام</th><td>${t.onTimeStatus}</td></tr>
    <tr><th>الانطلاق</th><td>${t.departureTime}</td><th>الوصول</th><td>${t.arrivalTime}</td></tr>
    <tr><th>المسافة</th><td>${t.distanceKm} كم</td><th>الفترة</th><td>${t.period}</td></tr></table>
    <h3 style="color:#1a5632;font-size:14px;margin-top:15px">نتيجة المراجعة</h3>
    <table><tr><th>الحالة</th><td>${t.reviewStatus}</td><th>التقييم</th><td>${renderStarsText(t.reviewRating)}</td></tr>
    <tr><th>السلامة</th><td>${renderStarsText(t.safetyScore)}</td><th>الالتزام</th><td>${renderStarsText(t.punctualityScore)}</td></tr>
    <tr><th>الحضور</th><td>${renderStarsText(t.attendanceScore)}</td><th>المراجع</th><td>${t.reviewedBy || "-"}</td></tr>
    <tr><th>ملاحظات</th><td colspan="3">${t.reviewNotes || "-"}</td></tr></table>`

  return (
    <Layout title="مراجعة وتقييم الرحلات اليومية">
      <div className="space-y-5" dir="rtl">
        {/* Stats */}
        <div className="grid grid-cols-2 md:grid-cols-6 gap-3">
          <StatCard title="إجمالي الرحلات" value={filtered.length} icon={ClipboardCheck} variant="primary" subtitle="المعروضة" unit="رحلة" />
          <StatCard title="تمت مراجعتها" value={reviewed} icon={CheckCircle2} variant="green" subtitle="معتمدة" />
          <StatCard title="بانتظار المراجعة" value={pending} icon={Clock} variant="amber" subtitle="تحتاج مراجعة" />
          <StatCard title="متوسط التقييم" value={avgRating} icon={Star} variant="blue" subtitle="من 5 نجوم" />
          <StatCard title="رحلات متأخرة" value={lateTrips} icon={AlertTriangle} variant="amber" subtitle="تأخير في المواعيد" />
          <StatCard title="إجمالي الطلاب" value={totalStudents} icon={Users} variant="primary" subtitle="تم نقلهم" unit="طالب" />
        </div>

        <Card>
          <CardHeader className="pb-3">
            <div className="flex flex-wrap items-center justify-between gap-3">
              <CardTitle className="text-base flex items-center gap-2">
                <FileCheck className="h-5 w-5 text-primary" /> مراجعة وتقييم الرحلات ({filtered.length})
              </CardTitle>
              <div className="flex gap-2">
                <Button size="sm" variant="outline" onClick={handlePrintAll} className="gap-1"><Printer className="h-3.5 w-3.5" /> طباعة التقرير</Button>
                <Button size="sm" variant="outline" onClick={handleApproveAll} className="gap-1"><ThumbsUp className="h-3.5 w-3.5" /> اعتماد الكل</Button>
                <Button size="sm" variant="outline" onClick={handleAIAnalysis} className="gap-1"><Sparkles className="h-3.5 w-3.5" /> تحليل ذكي</Button>
              </div>
            </div>
          </CardHeader>
          <CardContent className="space-y-4">
            {/* Filters */}
            <div className="flex flex-wrap items-center gap-2">
              <div className="relative">
                <Search className="absolute right-3 top-2.5 h-4 w-4 text-muted-foreground" />
                <Input className="pr-9 w-52" placeholder="بحث بالمسار أو السائق..." value={search} onChange={e => setSearch(e.target.value)} />
              </div>
              <Input type="date" className="w-40" value={filterDate} onChange={e => setFilterDate(e.target.value)} />
              <Select value={filterRoute} onValueChange={setFilterRoute}>
                <SelectTrigger className="w-40"><SelectValue placeholder="المسار" /></SelectTrigger>
                <SelectContent>
                  <SelectItem value="all">جميع المسارات</SelectItem>
                  {initialRoutes.map(r => <SelectItem key={r.id} value={r.id}>{r.routeName}</SelectItem>)}
                </SelectContent>
              </Select>
              <Select value={filterReviewStatus} onValueChange={setFilterReviewStatus}>
                <SelectTrigger className="w-40"><SelectValue placeholder="حالة المراجعة" /></SelectTrigger>
                <SelectContent>
                  <SelectItem value="all">الكل</SelectItem>
                  <SelectItem value="تمت المراجعة">تمت المراجعة</SelectItem>
                  <SelectItem value="بانتظار المراجعة">بانتظار المراجعة</SelectItem>
                  <SelectItem value="مرفوضة">مرفوضة</SelectItem>
                </SelectContent>
              </Select>
              <Select value={filterOnTime} onValueChange={setFilterOnTime}>
                <SelectTrigger className="w-36"><SelectValue placeholder="الالتزام" /></SelectTrigger>
                <SelectContent>
                  <SelectItem value="all">الكل</SelectItem>
                  <SelectItem value="ontime">في الوقت</SelectItem>
                  <SelectItem value="late">متأخرة</SelectItem>
                </SelectContent>
              </Select>
              <Select value={filterPeriod} onValueChange={setFilterPeriod}>
                <SelectTrigger className="w-32"><SelectValue placeholder="الفترة" /></SelectTrigger>
                <SelectContent>
                  <SelectItem value="all">الكل</SelectItem>
                  <SelectItem value="صباحي">صباحي</SelectItem>
                  <SelectItem value="مسائي">مسائي</SelectItem>
                </SelectContent>
              </Select>
              <Button size="sm" variant="ghost" onClick={resetFilters} className="gap-1"><RotateCcw className="h-3.5 w-3.5" /> إعادة ضبط</Button>
            </div>

            {/* Table */}
            <Table>
              <TableHeader><TableRow>
                <TableHead>م</TableHead><TableHead>الرقم</TableHead><TableHead>المسار</TableHead>
                <TableHead>السائق</TableHead><TableHead>الطلاب</TableHead><TableHead>الغياب</TableHead>
                <TableHead>الالتزام</TableHead><TableHead>التقييم</TableHead><TableHead>حالة المراجعة</TableHead>
                <TableHead>المراجع</TableHead><TableHead>إجراءات</TableHead>
              </TableRow></TableHeader>
              <TableBody>
                {filtered.map((t, i) => (
                  <TableRow key={t.id} className={t.reviewStatus === "بانتظار المراجعة" ? "bg-amber-50/50" : t.reviewStatus === "مرفوضة" ? "bg-destructive/5" : ""}>
                    <TableCell className="font-mono text-xs">{i + 1}</TableCell>
                    <TableCell className="font-mono text-xs">{t.id}</TableCell>
                    <TableCell className="font-medium">{t.routeName}</TableCell>
                    <TableCell className="text-sm">{t.driver}</TableCell>
                    <TableCell>
                      <span className="font-semibold">{t.studentsBoarded}</span>
                      <span className="text-muted-foreground text-xs">/{t.studentsExpected}</span>
                    </TableCell>
                    <TableCell>
                      {t.absentStudents.length > 0
                        ? <Badge className="bg-amber-100 text-amber-700 text-xs">{t.absentStudents.length} غائب</Badge>
                        : <Badge className="bg-emerald-100 text-emerald-700 text-xs">لا غياب</Badge>}
                    </TableCell>
                    <TableCell><Badge className={statusColor(t.onTimeStatus)}>{t.onTimeStatus}</Badge></TableCell>
                    <TableCell><StarRating value={t.reviewRating} size="sm" /></TableCell>
                    <TableCell><Badge className={statusColor(t.reviewStatus)}>{t.reviewStatus}</Badge></TableCell>
                    <TableCell className="text-xs">{t.reviewedBy || "-"}</TableCell>
                    <TableCell>
                      <RowActionsMenu
                        onView={() => setSelectedTrip(t)}
                        onEdit={() => openReviewDialog(t)}
                        hide={["delete", "attachments"]}
                        printConfig={{ title: `مراجعة - ${t.routeName}`, formCode: "AC-RV", getContentHTML: () => getTripPrintContent(t) }}
                        extraActions={[
                          ...(t.reviewStatus === "بانتظار المراجعة" ? [
                            { label: "اعتماد المراجعة", icon: <CheckCircle2 className="h-3.5 w-3.5" />, onClick: () => openReviewDialog(t) },
                          ] : []),
                          ...(t.reviewStatus === "تمت المراجعة" ? [
                            { label: "إعادة المراجعة", icon: <RotateCcw className="h-3.5 w-3.5" />, onClick: () => handleResetReview(t) },
                          ] : []),
                        ]}
                      />
                    </TableCell>
                  </TableRow>
                ))}
                {filtered.length === 0 && <TableRow><TableCell colSpan={11} className="text-center py-8 text-muted-foreground">لا توجد رحلات مطابقة للفلاتر</TableCell></TableRow>}
              </TableBody>
            </Table>
          </CardContent>
        </Card>

        {/* Review Dialog */}
        <Dialog open={reviewDialog} onOpenChange={setReviewDialog}>
          <DialogContent className="max-w-lg" dir="rtl">
            <DialogHeader>
              <div className="dialog-header-brand">
                <FileCheck className="h-5 w-5" />
                <DialogTitle>مراجعة وتقييم الرحلة {reviewTarget?.id}</DialogTitle>
              </div>
              <p className="text-xs text-muted-foreground">النموذج: AC-RV | {reviewTarget?.routeName} — {reviewTarget?.date}</p>
            </DialogHeader>

            {reviewTarget && (
              <div className="space-y-4 mt-2">
                {/* Trip summary */}
                <div className="form-container">
                  <h3 className="section-title"><span className="section-number">1</span> ملخص الرحلة</h3>
                  <div className="grid grid-cols-2 gap-3">
                    <div className="border rounded-lg p-3">
                      <p className="text-xs text-muted-foreground">المسار</p>
                      <p className="font-semibold text-sm">{reviewTarget.routeName}</p>
                    </div>
                    <div className="border rounded-lg p-3">
                      <p className="text-xs text-muted-foreground">السائق</p>
                      <p className="font-semibold text-sm">{reviewTarget.driver}</p>
                    </div>
                    <div className="border rounded-lg p-3">
                      <p className="text-xs text-muted-foreground">الطلاب</p>
                      <p className="font-semibold text-sm">{reviewTarget.studentsBoarded}/{reviewTarget.studentsExpected}</p>
                    </div>
                    <div className="border rounded-lg p-3">
                      <p className="text-xs text-muted-foreground">الالتزام</p>
                      <Badge className={statusColor(reviewTarget.onTimeStatus)}>{reviewTarget.onTimeStatus}</Badge>
                    </div>
                  </div>
                  {reviewTarget.absentStudents.length > 0 && (
                    <div className="mt-2 p-2 bg-amber-50 rounded-lg border border-amber-200">
                      <p className="text-xs font-semibold text-amber-700 mb-1">⚠️ الطلاب الغائبون:</p>
                      <p className="text-sm text-amber-800">{reviewTarget.absentStudents.join("، ")}</p>
                    </div>
                  )}
                </div>

                {/* Rating */}
                <div className="form-container gold">
                  <h3 className="section-title gold"><span className="section-number gold">2</span> التقييم</h3>
                  <div className="space-y-3">
                    <div className="flex items-center justify-between">
                      <Label className="text-sm flex items-center gap-1.5"><Star className="h-4 w-4 text-amber-500" /> التقييم العام</Label>
                      <StarRating value={reviewForm.rating} onChange={v => setReviewForm(p => ({ ...p, rating: v }))} />
                    </div>
                    <div className="flex items-center justify-between">
                      <Label className="text-sm flex items-center gap-1.5"><Shield className="h-4 w-4 text-emerald-600" /> السلامة</Label>
                      <StarRating value={reviewForm.safetyScore} onChange={v => setReviewForm(p => ({ ...p, safetyScore: v }))} />
                    </div>
                    <div className="flex items-center justify-between">
                      <Label className="text-sm flex items-center gap-1.5"><Clock className="h-4 w-4 text-blue-600" /> الالتزام بالمواعيد</Label>
                      <StarRating value={reviewForm.punctualityScore} onChange={v => setReviewForm(p => ({ ...p, punctualityScore: v }))} />
                    </div>
                    <div className="flex items-center justify-between">
                      <Label className="text-sm flex items-center gap-1.5"><Users className="h-4 w-4 text-purple-600" /> الحضور</Label>
                      <StarRating value={reviewForm.attendanceScore} onChange={v => setReviewForm(p => ({ ...p, attendanceScore: v }))} />
                    </div>
                  </div>
                </div>

                {/* Notes */}
                <div>
                  <Label className="text-sm">ملاحظات المراجعة</Label>
                  <Textarea className="mt-1" rows={3} placeholder="أضف ملاحظاتك حول الرحلة..."
                    value={reviewForm.notes} onChange={e => setReviewForm(p => ({ ...p, notes: e.target.value }))} />
                </div>
              </div>
            )}

            <DialogFooter className="gap-2 sm:gap-0">
              <Button variant="destructive" onClick={handleRejectReview} className="gap-1">
                <ThumbsDown className="h-4 w-4" /> رفض
              </Button>
              <Button onClick={handleSubmitReview} className="gap-1">
                <ThumbsUp className="h-4 w-4" /> اعتماد المراجعة
              </Button>
            </DialogFooter>
          </DialogContent>
        </Dialog>

        {/* Detail Sheet */}
        <Sheet open={!!selectedTrip} onOpenChange={() => setSelectedTrip(null)}>
          <SheetContent side="left" className="w-full sm:max-w-lg overflow-y-auto" dir="rtl">
            {selectedTrip && (
              <>
                <SheetHeader>
                  <SheetTitle className="flex items-center gap-2"><Eye className="h-5 w-5 text-primary" /> تفاصيل مراجعة الرحلة {selectedTrip.id}</SheetTitle>
                </SheetHeader>
                <div className="space-y-5 mt-4">
                  {/* Trip Info */}
                  <div>
                    <h3 className="section-title"><span className="section-number">1</span> بيانات الرحلة</h3>
                    <div className="grid grid-cols-2 gap-3 mt-2">
                      {[
                        ["المسار", selectedTrip.routeName], ["الأكاديمية", selectedTrip.academy],
                        ["السائق", selectedTrip.driver], ["المركبة", selectedTrip.vehicle],
                        ["التاريخ", selectedTrip.date], ["الفترة", selectedTrip.period],
                        ["نوع الرحلة", selectedTrip.tripType], ["الحالة", selectedTrip.status],
                      ].map(([k, v]) => (
                        <div key={k} className="border rounded-lg p-3">
                          <p className="text-xs text-muted-foreground">{k}</p>
                          <p className="font-semibold text-sm">{v}</p>
                        </div>
                      ))}
                    </div>
                  </div>

                  {/* Execution */}
                  <div>
                    <h3 className="section-title"><span className="section-number">2</span> بيانات التنفيذ</h3>
                    <div className="grid grid-cols-2 gap-3 mt-2">
                      <div className="border rounded-lg p-3"><p className="text-xs text-muted-foreground">الانطلاق</p><p className="font-mono text-sm">{selectedTrip.departureTime}</p></div>
                      <div className="border rounded-lg p-3"><p className="text-xs text-muted-foreground">الوصول</p><p className="font-mono text-sm">{selectedTrip.arrivalTime}</p></div>
                      <div className="border rounded-lg p-3"><p className="text-xs text-muted-foreground">الطلاب</p><p className="font-semibold text-sm">{selectedTrip.studentsBoarded}/{selectedTrip.studentsExpected}</p></div>
                      <div className="border rounded-lg p-3"><p className="text-xs text-muted-foreground">المسافة</p><p className="font-semibold text-sm">{selectedTrip.distanceKm} كم</p></div>
                      <div className="border rounded-lg p-3"><p className="text-xs text-muted-foreground">العداد (بداية)</p><p className="font-mono text-sm">{selectedTrip.odometerStart}</p></div>
                      <div className="border rounded-lg p-3"><p className="text-xs text-muted-foreground">العداد (نهاية)</p><p className="font-mono text-sm">{selectedTrip.odometerEnd}</p></div>
                    </div>
                    <div className="flex items-center gap-2 mt-2">
                      <span className="text-xs text-muted-foreground">الالتزام:</span>
                      <Badge className={statusColor(selectedTrip.onTimeStatus)}>{selectedTrip.onTimeStatus}</Badge>
                    </div>
                  </div>

                  {/* Absent */}
                  {selectedTrip.absentStudents.length > 0 && (
                    <div className="p-3 bg-amber-50 rounded-lg border border-amber-200">
                      <p className="text-xs font-semibold text-amber-700 mb-1 flex items-center gap-1"><AlertTriangle className="h-3.5 w-3.5" /> الطلاب الغائبون ({selectedTrip.absentStudents.length})</p>
                      <p className="text-sm text-amber-800">{selectedTrip.absentStudents.join("، ")}</p>
                    </div>
                  )}

                  {/* Review Result */}
                  <div>
                    <h3 className="section-title"><span className="section-number">3</span> نتيجة المراجعة</h3>
                    <div className="grid grid-cols-2 gap-3 mt-2">
                      <div className="border rounded-lg p-3">
                        <p className="text-xs text-muted-foreground">حالة المراجعة</p>
                        <Badge className={statusColor(selectedTrip.reviewStatus)}>{selectedTrip.reviewStatus}</Badge>
                      </div>
                      <div className="border rounded-lg p-3">
                        <p className="text-xs text-muted-foreground">المراجع</p>
                        <p className="text-sm">{selectedTrip.reviewedBy || "-"}</p>
                      </div>
                    </div>
                    {selectedTrip.reviewRating > 0 && (
                      <div className="mt-3 space-y-2 p-3 bg-muted/50 rounded-lg">
                        <div className="flex items-center justify-between">
                          <span className="text-xs text-muted-foreground">التقييم العام</span>
                          <StarRating value={selectedTrip.reviewRating} size="sm" />
                        </div>
                        <div className="flex items-center justify-between">
                          <span className="text-xs text-muted-foreground">السلامة</span>
                          <StarRating value={selectedTrip.safetyScore} size="sm" />
                        </div>
                        <div className="flex items-center justify-between">
                          <span className="text-xs text-muted-foreground">الالتزام بالمواعيد</span>
                          <StarRating value={selectedTrip.punctualityScore} size="sm" />
                        </div>
                        <div className="flex items-center justify-between">
                          <span className="text-xs text-muted-foreground">الحضور</span>
                          <StarRating value={selectedTrip.attendanceScore} size="sm" />
                        </div>
                      </div>
                    )}
                    {selectedTrip.reviewNotes && (
                      <div className="mt-2 p-2 border rounded-lg">
                        <p className="text-xs text-muted-foreground mb-1">ملاحظات المراجعة</p>
                        <p className="text-sm">{selectedTrip.reviewNotes}</p>
                      </div>
                    )}
                  </div>

                  {/* Notes */}
                  {selectedTrip.notes && (
                    <div className="p-3 bg-muted/30 rounded-lg border">
                      <p className="text-xs text-muted-foreground mb-1">ملاحظات الرحلة</p>
                      <p className="text-sm">{selectedTrip.notes}</p>
                    </div>
                  )}

                  {/* Action button */}
                  {selectedTrip.reviewStatus === "بانتظار المراجعة" && (
                    <Button className="w-full gap-1" onClick={() => { setSelectedTrip(null); openReviewDialog(selectedTrip) }}>
                      <CheckCircle2 className="h-4 w-4" /> مراجعة واعتماد الرحلة
                    </Button>
                  )}
                </div>
              </>
            )}
          </SheetContent>
        </Sheet>

        <AIResultSheet open={showAiSheet} onOpenChange={setShowAiSheet} title="تحليل وتقييم الرحلات" subtitle="تحليل ذكي لأداء الرحلات ومؤشرات الجودة" result={aiResult} loading={aiLoading} loadingContext="جاري تحليل بيانات الرحلات..." />
      </div>
    </Layout>
  )
}
