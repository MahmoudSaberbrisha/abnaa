import { useState, useMemo, useCallback } from "react"
import { Layout } from "@/components/Layout"
import { Card, CardContent, CardHeader, CardTitle } from "@/components/ui/card"
import { Button } from "@/components/ui/button"
import { Input } from "@/components/ui/input"
import { Label } from "@/components/ui/label"
import { Select, SelectContent, SelectItem, SelectTrigger, SelectValue } from "@/components/ui/select"
import { Badge } from "@/components/ui/badge"
import { Skeleton } from "@/components/ui/skeleton"
import { StatCard } from "@/components/StatCard"
import { VisitorDashboardCharts } from "@/components/visitors/VisitorDashboardCharts"
import { VisitorAIPanel } from "@/components/visitors/VisitorAIPanel"
import { useAllVisitors, useVisitEvaluations } from "@/hooks/useVisitorManagement"
import {
  Users, CalendarDays, Handshake, Heart, Percent, Building2, Star,
  Shield, Newspaper, TrendingUp, Filter, RefreshCw, Download, Clock,
  UserCheck, ArrowUpDown
} from "lucide-react"

const visitorTypes = ["متبرع", "شريك", "متطوع", "زائر تعريفي", "إعلام", "وفد رسمي", "مستفيد محتمل"]
const statuses = ["مسجل", "داخل المبنى", "غادر", "متوقع", "مجدولة"]

export default function VisitorDashboard() {
  const { data: visitors, isLoading, refetch } = useAllVisitors()
  const { data: evaluations } = useVisitEvaluations()

  // Filters
  const [dateFrom, setDateFrom] = useState("")
  const [dateTo, setDateTo] = useState("")
  const [typeFilter, setTypeFilter] = useState("all")
  const [statusFilter, setStatusFilter] = useState("all")

  // Filtered visitors
  const filtered = useMemo(() => {
    if (!visitors) return []
    let data = [...visitors]
    if (dateFrom) data = data.filter(v => v.visit_date >= dateFrom)
    if (dateTo) data = data.filter(v => v.visit_date <= dateTo)
    if (typeFilter !== "all") data = data.filter(v => v.visitor_type === typeFilter)
    if (statusFilter !== "all") data = data.filter(v => v.status === statusFilter)
    return data
  }, [visitors, dateFrom, dateTo, typeFilter, statusFilter])

  // Stats
  const stats = useMemo(() => {
    const today = new Date().toISOString().split("T")[0]
    const thisMonth = today.substring(0, 7)
    const all = filtered
    const closed = all.filter(v => v.status === "غادر")
    const converted = closed.filter(v => v.wants_donation || v.wants_partnership || v.wants_volunteer)
    const conversionRate = closed.length > 0 ? ((converted.length / closed.length) * 100).toFixed(0) : "0"
    const avgRating = evaluations?.length
      ? (evaluations.reduce((s, e) => s + (e.overall_rating || 0), 0) / evaluations.length).toFixed(1)
      : "0"

    // Type distribution for AI
    const typeMap: Record<string, number> = {}
    all.forEach(v => { typeMap[v.visitor_type] = (typeMap[v.visitor_type] || 0) + 1 })
    const typeDistribution = Object.entries(typeMap).map(([k, v]) => `${k}: ${v}`).join("، ")

    // Result distribution for AI
    const resultMap: Record<string, number> = { تبرع: 0, شراكة: 0, تطوع: 0 }
    all.forEach(v => {
      if (v.wants_donation) resultMap["تبرع"]++
      if (v.wants_partnership) resultMap["شراكة"]++
      if (v.wants_volunteer) resultMap["تطوع"]++
    })
    const resultDistribution = Object.entries(resultMap).map(([k, v]) => `${k}: ${v}`).join("، ")

    return {
      total: all.length,
      today: all.filter(v => v.visit_date === today).length,
      thisMonth: all.filter(v => v.visit_date?.startsWith(thisMonth)).length,
      inside: all.filter(v => v.status === "داخل المبنى").length,
      donors: all.filter(v => v.visitor_type === "متبرع" || v.wants_donation).length,
      partners: all.filter(v => v.visitor_type === "شريك" || v.wants_partnership).length,
      delegations: all.filter(v => v.visitor_type === "وفد رسمي").length,
      media: all.filter(v => v.visitor_type === "إعلام").length,
      vips: all.filter(v => v.is_vip).length,
      volunteers: all.filter(v => v.wants_volunteer).length,
      conversionRate,
      avgRating,
      closedVisits: closed.length,
      conversions: converted.length,
      typeDistribution,
      resultDistribution,
    }
  }, [filtered, evaluations])

  // Conversion funnel
  const funnel = useMemo(() => {
    const registered = filtered.filter(v => v.status !== "متوقع").length
    const entered = filtered.filter(v => v.status === "داخل المبنى" || v.status === "غادر").length
    const closed = filtered.filter(v => v.status === "غادر").length
    const converted = filtered.filter(v => v.wants_donation || v.wants_partnership || v.wants_volunteer).length
    return { registered, entered, closed, converted }
  }, [filtered])

  const resetFilters = () => {
    setDateFrom("")
    setDateTo("")
    setTypeFilter("all")
    setStatusFilter("all")
  }

  const hasFilters = dateFrom || dateTo || typeFilter !== "all" || statusFilter !== "all"

  // CSV Export
  const handleExport = useCallback(() => {
    if (!filtered.length) return
    const headers = ["رقم الزائر", "الاسم", "النوع", "الجهة", "التاريخ", "السبب", "النتيجة", "الحالة"]
    const rows = filtered.map(v => [v.visitor_number, v.name, v.visitor_type, v.organization || "", v.visit_date, v.purpose, v.visit_result || "", v.status])
    const csvContent = "\uFEFF" + [headers.join(","), ...rows.map(r => r.join(","))].join("\n")
    const blob = new Blob([csvContent], { type: "text/csv;charset=utf-8;" })
    const url = URL.createObjectURL(blob)
    const a = document.createElement("a")
    a.href = url; a.download = `لوحة_تحكم_الزوار_${new Date().toISOString().split("T")[0]}.csv`; a.click()
    URL.revokeObjectURL(url)
  }, [filtered])

  if (isLoading) {
    return (
      <Layout title="لوحة تحكم الزوار" subtitle="نظرة عامة شاملة على إدارة الزوار والعلاقات">
        <div className="space-y-6">
          <div className="grid grid-cols-2 sm:grid-cols-3 lg:grid-cols-5 gap-4">
            {[...Array(10)].map((_, i) => <Skeleton key={i} className="h-32 rounded-xl" />)}
          </div>
          <div className="grid grid-cols-1 lg:grid-cols-3 gap-4">
            {[1, 2, 3].map(i => <Skeleton key={i} className="h-72 rounded-xl" />)}
          </div>
        </div>
      </Layout>
    )
  }

  return (
    <Layout title="لوحة تحكم الزوار" subtitle="نظرة عامة شاملة على إدارة الزوار والعلاقات">
      <div className="space-y-6">
        {/* ===== Filter Bar ===== */}
        <Card>
          <CardContent className="p-4">
            <div className="flex flex-col sm:flex-row gap-3 items-start sm:items-end justify-between">
              <div className="flex items-end gap-3 flex-wrap">
                <div>
                  <Label className="text-xs text-muted-foreground mb-1 block">من تاريخ</Label>
                  <Input type="date" value={dateFrom} onChange={e => setDateFrom(e.target.value)} className="w-36 h-9 text-sm" />
                </div>
                <div>
                  <Label className="text-xs text-muted-foreground mb-1 block">إلى تاريخ</Label>
                  <Input type="date" value={dateTo} onChange={e => setDateTo(e.target.value)} className="w-36 h-9 text-sm" />
                </div>
                <div>
                  <Label className="text-xs text-muted-foreground mb-1 block">نوع الزائر</Label>
                  <Select value={typeFilter} onValueChange={setTypeFilter}>
                    <SelectTrigger className="w-32 h-9 text-sm"><SelectValue /></SelectTrigger>
                    <SelectContent>
                      <SelectItem value="all">الكل</SelectItem>
                      {visitorTypes.map(t => <SelectItem key={t} value={t}>{t}</SelectItem>)}
                    </SelectContent>
                  </Select>
                </div>
                <div>
                  <Label className="text-xs text-muted-foreground mb-1 block">الحالة</Label>
                  <Select value={statusFilter} onValueChange={setStatusFilter}>
                    <SelectTrigger className="w-28 h-9 text-sm"><SelectValue /></SelectTrigger>
                    <SelectContent>
                      <SelectItem value="all">الكل</SelectItem>
                      {statuses.map(s => <SelectItem key={s} value={s}>{s}</SelectItem>)}
                    </SelectContent>
                  </Select>
                </div>
                {hasFilters && (
                  <Button variant="ghost" size="sm" onClick={resetFilters} className="text-xs h-9">
                    <RefreshCw className="h-3 w-3 me-1" /> مسح الفلاتر
                  </Button>
                )}
              </div>
              <div className="flex gap-2">
                <Button variant="outline" size="sm" onClick={() => refetch()} className="h-9">
                  <RefreshCw className="h-3.5 w-3.5 me-1" /> تحديث
                </Button>
                <Button variant="outline" size="sm" onClick={handleExport} disabled={!filtered.length} className="h-9">
                  <Download className="h-3.5 w-3.5 me-1" /> تصدير
                </Button>
              </div>
            </div>
            {hasFilters && (
              <div className="mt-2 flex items-center gap-2">
                <Filter className="h-3.5 w-3.5 text-muted-foreground" />
                <span className="text-xs text-muted-foreground">نتائج الفلترة: {filtered.length} زيارة</span>
              </div>
            )}
          </CardContent>
        </Card>

        {/* ===== KPIs Row 1: Primary ===== */}
        <div className="grid grid-cols-2 sm:grid-cols-3 lg:grid-cols-5 gap-4">
          <StatCard title="زوار اليوم" value={stats.today} icon={CalendarDays} variant="blue"
            subStats={[{ label: "داخل المبنى", value: stats.inside }]} />
          <StatCard title="زيارات الشهر" value={stats.thisMonth} icon={Users} variant="green"
            subStats={[{ label: "إجمالي", value: stats.total }]} />
          <StatCard title="شركاء محتملين" value={stats.partners} icon={Handshake} variant="yellow" />
          <StatCard title="متبرعين محتملين" value={stats.donors} icon={Heart} variant="peach" />
          <StatCard title="معدل التحويل" value={`${stats.conversionRate}%`} icon={Percent} variant="green"
            subStats={[{ label: "تحويل", value: stats.conversions }, { label: "مغلقة", value: stats.closedVisits }]} />
        </div>

        {/* ===== KPIs Row 2: Secondary ===== */}
        <div className="grid grid-cols-2 sm:grid-cols-3 lg:grid-cols-5 gap-4">
          <StatCard title="الوفود الرسمية" value={stats.delegations} icon={Shield} variant="blue" />
          <StatCard title="الإعلام" value={stats.media} icon={Newspaper} variant="yellow" />
          <StatCard title="زوار VIP" value={stats.vips} icon={Star} variant="peach" />
          <StatCard title="المتطوعين" value={stats.volunteers} icon={UserCheck} variant="green" />
          <StatCard title="متوسط التقييم" value={`${stats.avgRating}/5`} icon={TrendingUp} variant="blue" />
        </div>

        {/* ===== Conversion Funnel ===== */}
        <Card>
          <CardHeader className="pb-2">
            <CardTitle className="text-sm font-semibold flex items-center gap-2">
              <ArrowUpDown className="h-4 w-4 text-primary" />
              قمع التحويل
            </CardTitle>
          </CardHeader>
          <CardContent>
            <div className="flex items-center gap-2 overflow-x-auto pb-2">
              <FunnelStep label="مسجلين" value={funnel.registered} color="bg-blue-500" />
              <FunnelArrow />
              <FunnelStep label="دخلوا المبنى" value={funnel.entered} color="bg-amber-500" />
              <FunnelArrow />
              <FunnelStep label="أنهوا الزيارة" value={funnel.closed} color="bg-emerald-500" />
              <FunnelArrow />
              <FunnelStep label="تحويل ناجح" value={funnel.converted} color="bg-primary" />
            </div>
          </CardContent>
        </Card>

        {/* ===== Charts ===== */}
        <VisitorDashboardCharts
          visitors={visitors || []}
          dateRange={{ from: dateFrom, to: dateTo }}
          visitorTypeFilter={typeFilter}
          statusFilter={statusFilter}
        />

        {/* ===== AI Panel ===== */}
        <VisitorAIPanel stats={{
          totalVisits: stats.total,
          thisMonth: stats.thisMonth,
          today: stats.today,
          inside: stats.inside,
          donors: stats.donors,
          partners: stats.partners,
          delegations: stats.delegations,
          vips: stats.vips,
          conversionRate: stats.conversionRate,
          avgRating: stats.avgRating,
          typeDistribution: stats.typeDistribution,
          resultDistribution: stats.resultDistribution,
        }} />
      </div>
    </Layout>
  )
}

function FunnelStep({ label, value, color }: { label: string; value: number; color: string }) {
  return (
    <div className="flex-1 min-w-[100px]">
      <div className="text-center">
        <div className={`${color} text-white rounded-xl py-3 px-2 mb-1.5 font-bold text-lg`}>
          {value}
        </div>
        <p className="text-xs text-muted-foreground">{label}</p>
      </div>
    </div>
  )
}

function FunnelArrow() {
  return (
    <div className="text-muted-foreground/40 text-xl shrink-0">←</div>
  )
}
