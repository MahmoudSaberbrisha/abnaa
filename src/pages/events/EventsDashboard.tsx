import { useMemo } from "react"
import { Layout } from "@/components/Layout"
import { Card, CardContent, CardHeader, CardTitle } from "@/components/ui/card"
import { Badge } from "@/components/ui/badge"
import { Button } from "@/components/ui/button"
import { Progress } from "@/components/ui/progress"
import { Skeleton } from "@/components/ui/skeleton"
import { useNavigate } from "react-router-dom"
import {
  useEventRequests, useEventPlans, useEventBookings,
  useEventOperations, useEventEvaluations, useEventPurchases
} from "@/hooks/useEventsData"
import { EventsDashboardCharts } from "@/components/events/EventsDashboardCharts"
import {
  CalendarDays, ClipboardList, FileText, Wrench, BarChart3,
  DollarSign, Users, CheckCircle2, Clock, TrendingUp,
  ArrowUpDown, Activity, ShoppingBag, ArrowLeft, Star, Lightbulb, Target} from "lucide-react"
import { cn } from "@/lib/utils"

export default function EventsDashboard() {
  const navigate = useNavigate()
  const { data: requests, isLoading: loadingReq } = useEventRequests()
  const { data: plans, isLoading: loadingPlans } = useEventPlans()
  const { data: bookings, isLoading: loadingBook } = useEventBookings()
  const { data: operations, isLoading: loadingOps } = useEventOperations()
  const { data: evaluations, isLoading: loadingEval } = useEventEvaluations()
  const { data: purchases, isLoading: loadingPur } = useEventPurchases()

  const isLoading = loadingReq || loadingPlans || loadingBook || loadingOps || loadingEval || loadingPur
  const today = new Date().toISOString().split("T")[0]

  const stats = useMemo(() => {
    const reqs = requests || []
    const plns = plans || []
    const ops = operations || []
    const evals = evaluations || []
    const purs = purchases || []

    const pending = reqs.filter(r => r.approval_status === "بانتظار").length
    const approved = reqs.filter(r => r.approval_status === "معتمد").length
    const upcoming = reqs.filter(r => r.event_date >= today && r.status === "مؤكد").length
    const totalBudget = reqs.reduce((s, r) => s + (r.estimated_budget || 0), 0)
    const totalActual = evals.reduce((s, e) => s + (e.total_actual_cost || 0), 0)
    const avgRating = evals.length
      ? (evals.reduce((s, e) => s + (e.overall_rating || 0), 0) / evals.length).toFixed(1)
      : "0"
    const activeOps = ops.filter(o => o.status === "قيد التنفيذ").length
    const completedOps = ops.filter(o => o.status === "مكتملة").length
    const totalAttendees = reqs.reduce((s, r) => s + (r.expected_attendees || 0), 0)
    const totalPurchaseSpent = purs.filter(p => p.status === "مصروف").reduce((s, p) => s + (p.amount || 0), 0)

    return {
      totalRequests: reqs.length, pending, approved, upcoming,
      totalPlans: plns.length,
      pendingPlans: plns.filter(p => p.approval_status === "بانتظار").length,
      activeOps, completedOps,
      totalEvals: evals.length,
      totalBudget, totalActual, avgRating, totalAttendees,
      totalPurchases: purs.length, totalPurchaseSpent,
    }
  }, [requests, plans, operations, evaluations, purchases, today])

  const funnel = useMemo(() => ({
    requests: stats.totalRequests,
    planned: stats.totalPlans,
    executed: stats.completedOps,
    purchased: stats.totalPurchases,
    evaluated: stats.totalEvals,
  }), [stats])

  const budgetVariance = stats.totalBudget > 0
    ? (((stats.totalBudget - stats.totalActual) / stats.totalBudget) * 100).toFixed(1)
    : "0"



  if (isLoading) {


    return (
      <Layout title="لوحة تحكم الفعاليات" subtitle="نظرة تنفيذية شاملة على دورة حياة الفعاليات">
        <div className="space-y-6">
          <div className="grid grid-cols-2 lg:grid-cols-4 gap-4">
            {[...Array(4)].map((_, i) => <Skeleton key={i} className="h-28 rounded-2xl" />)}
          </div>
          <Skeleton className="h-20 rounded-2xl" />
          <div className="grid grid-cols-1 lg:grid-cols-2 gap-4">
            {[...Array(2)].map((_, i) => <Skeleton key={i} className="h-64 rounded-2xl" />)}
          </div>
        </div>
      </Layout>
    )
  }

  return (
    <Layout title="لوحة تحكم الفعاليات" subtitle="نظرة تنفيذية شاملة على دورة حياة الفعاليات">
      <div className="space-y-6" dir="rtl">

        {/* Hero Header */}
        <div className="flex items-center justify-between gap-4 flex-wrap">
          <div className="flex items-center gap-4">
            <div className="flex items-center gap-2.5 px-5 py-3 rounded-2xl bg-gradient-to-l from-primary/12 to-primary/4 border border-primary/15">
              <Activity className="h-5 w-5 text-primary" />
              <div>
                <p className="text-[10px] text-muted-foreground leading-none mb-0.5">الفعاليات القادمة</p>
                <p className="text-xl font-black leading-tight text-primary">{stats.upcoming}</p>
              </div>
            </div>
            <div className="flex items-center gap-2.5 px-5 py-3 rounded-2xl bg-muted/40 border border-border/50">
              <Users className="h-5 w-5 text-muted-foreground" />
              <div>
                <p className="text-[10px] text-muted-foreground leading-none mb-0.5">إجمالي الحضور المتوقع</p>
                <p className="text-xl font-black leading-tight">{stats.totalAttendees.toLocaleString()}</p>
              </div>
            </div>
          </div>
          <Button onClick={() => navigate("/events/requests")} className="gap-2 rounded-xl h-10 px-5 bg-primary hover:bg-primary/90 text-primary-foreground">
            <ClipboardList className="h-4 w-4" />
            طلب فعالية جديدة
          </Button>
        </div>

        {/* Consolidated KPI Cards - 4 columns */}
        <div className="grid grid-cols-2 lg:grid-cols-4 gap-4">
          <KPICard
            icon={ClipboardList}
            iconBg="bg-info"
            title="الطلبات"
            value={stats.totalRequests}
            items={[
              { label: "معتمدة", value: stats.approved, color: "text-success" },
              { label: "بانتظار", value: stats.pending, color: "text-warning" },
            ]}
            onClick={() => navigate("/events/requests")}
          />
          <KPICard
            icon={FileText}
            iconBg="bg-primary"
            title="الخطط والعمليات"
            value={stats.totalPlans + stats.activeOps + stats.completedOps}
            items={[
              { label: "خطط", value: stats.totalPlans, color: "text-primary" },
              { label: "نشطة", value: stats.activeOps, color: "text-info" },
              { label: "مكتملة", value: stats.completedOps, color: "text-success" },
            ]}
            onClick={() => navigate("/events/planning")}
          />
          <KPICard
            icon={ShoppingBag}
            iconBg="bg-secondary"
            title="المشتريات"
            value={stats.totalPurchases}
            items={[
              { label: "مصروف", value: `${stats.totalPurchaseSpent.toLocaleString()} ر.س`, color: "text-secondary-dark" },
            ]}
            onClick={() => navigate("/events/procurement")}
          />
          <KPICard
            icon={Star}
            iconBg="bg-[hsl(260,50%,55%)]"
            title="التقييمات"
            value={stats.totalEvals}
            items={[
              { label: "متوسط التقييم", value: `${stats.avgRating}/5`, color: "text-primary" },
            ]}
            onClick={() => navigate("/events/evaluation")}
          />
        </div>

        {/* Budget + Funnel side by side */}
        <div className="grid grid-cols-1 lg:grid-cols-5 gap-4">
          {/* Budget Variance */}
          <Card className="lg:col-span-2 rounded-2xl border-border/50 shadow-sm">
            <CardContent className="p-5">
              <div className="flex items-center gap-3 mb-4">
                <div className="w-10 h-10 rounded-xl bg-gradient-to-br from-secondary/20 to-secondary/5 grid place-items-center">
                  <DollarSign className="h-5 w-5 text-secondary" />
                </div>
                <div>
                  <h3 className="text-sm font-bold">انحراف الميزانية</h3>
                  <span className={cn("text-xs font-bold", Number(budgetVariance) >= 0 ? "text-success" : "text-destructive")}>
                    {Number(budgetVariance) >= 0 ? "وفر" : "تجاوز"} {Math.abs(Number(budgetVariance))}%
                  </span>
                </div>
              </div>
              <Progress
                value={Math.min(100, stats.totalBudget > 0 ? (stats.totalActual / stats.totalBudget) * 100 : 0)}
                className="h-3 rounded-full bg-muted/40 mb-3"
              />
              <div className="flex items-center justify-between text-xs text-muted-foreground">
                <span>الفعلي: <strong className="text-foreground">{stats.totalActual.toLocaleString()} ر.س</strong></span>
                <span>التقديري: <strong className="text-foreground">{stats.totalBudget.toLocaleString()} ر.س</strong></span>
              </div>
            </CardContent>
          </Card>

          {/* Pipeline Funnel */}
          <Card className="lg:col-span-3 rounded-2xl border-border/50 shadow-sm">
            <CardContent className="p-5">
              <div className="flex items-center gap-2 mb-4">
                <ArrowUpDown className="h-4 w-4 text-primary" />
                <h3 className="text-sm font-bold">مسار دورة حياة الفعالية</h3>
              </div>
              <div className="flex items-center gap-1.5">
                {[
                  { label: "الطلبات", value: funnel.requests, color: "bg-info", url: "/events/requests" },
                  { label: "التخطيط", value: funnel.planned, color: "bg-primary", url: "/events/planning" },
                  { label: "التنفيذ", value: funnel.executed, color: "bg-success", url: "/events/operations" },
                  { label: "المشتريات", value: funnel.purchased, color: "bg-secondary", url: "/events/procurement" },
                  { label: "التقييم", value: funnel.evaluated, color: "bg-[hsl(260,50%,55%)]", url: "/events/evaluation" },
                ].map((step, i, arr) => (
                  <div key={step.label} className="flex items-center gap-1.5 flex-1 min-w-0">
                    <button
                      onClick={() => navigate(step.url)}
                      className={cn(
                        "w-full rounded-xl py-2.5 text-center transition-all hover:opacity-80 hover:scale-[1.02]",
                        step.color, "text-white"
                      )}
                    >
                      <p className="text-lg font-black leading-none mb-0.5">{step.value}</p>
                      <p className="text-[10px] opacity-90">{step.label}</p>
                    </button>
                    {i < arr.length - 1 && (
                      <ArrowLeft className="h-3.5 w-3.5 text-muted-foreground/30 shrink-0" />
                    )}
                  </div>
                ))}
              </div>
            </CardContent>
          </Card>
        </div>

        {/* Quick Nav Links */}
        <div className="grid grid-cols-5 gap-3">
          {[
            { label: "طلبات الفعاليات", icon: ClipboardList, url: "/events/requests", count: stats.totalRequests, color: "text-info" },
            { label: "التخطيط والاعتماد", icon: FileText, url: "/events/planning", count: stats.totalPlans, color: "text-primary" },
            { label: "التجهيز الميداني", icon: Wrench, url: "/events/operations", count: stats.activeOps, color: "text-success" },
            { label: "مشتريات الفعاليات", icon: ShoppingBag, url: "/events/procurement", count: stats.totalPurchases, color: "text-secondary" },
            { label: "التقييم والإقفال", icon: BarChart3, url: "/events/evaluation", count: stats.totalEvals, color: "text-[hsl(260,50%,55%)]" },
          ].map(link => (
            <button
              key={link.url}
              onClick={() => navigate(link.url)}
              className="group flex items-center gap-3 p-3.5 rounded-xl border border-border/50 bg-card hover:shadow-md hover:border-primary/20 transition-all text-right"
            >
              <div className={cn("w-9 h-9 rounded-lg bg-muted/50 grid place-items-center shrink-0 group-hover:bg-primary/10 transition-colors", link.color)}>
                <link.icon className="h-4 w-4" />
              </div>
              <div className="min-w-0 flex-1">
                <p className="text-xs font-semibold truncate">{link.label}</p>
                {link.count > 0 && (
                  <p className="text-lg font-black text-foreground leading-tight">{link.count}</p>
                )}
              </div>
            </button>
          ))}
        </div>

        {/* Charts */}
        <EventsDashboardCharts
          requests={requests || []}
          plans={plans || []}
          bookings={bookings || []}
          operations={operations || []}
          evaluations={evaluations || []}
        />


      </div>
      </Layout>
  )
}

/* ── Compact KPI Card ── */
function KPICard({
  icon: Icon, iconBg, title, value, items, onClick,
}: {
  icon: React.ElementType
  iconBg: string
  title: string
  value: number | string
  items: { label: string; value: string | number; color?: string }[]
  onClick?: () => void
}) {
  return (
    <Card
      className="rounded-2xl border-border/50 shadow-sm cursor-pointer hover:shadow-md hover:-translate-y-0.5 transition-all duration-200 group"
      onClick={onClick}
    >
      <CardContent className="p-4">
        <div className="flex items-start justify-between mb-3">
          <div className={cn("w-10 h-10 rounded-xl grid place-items-center text-white shadow-sm", iconBg)}>
            <Icon className="h-5 w-5" />
          </div>
          <p className="text-2xl font-black text-foreground leading-none">{typeof value === 'number' ? value.toLocaleString() : value}</p>
        </div>
        <h3 className="text-xs font-bold text-foreground mb-2">{title}</h3>
        <div className="flex flex-wrap gap-x-3 gap-y-1">
          {items.map((item, i) => (
            <div key={i} className="flex items-center gap-1 text-[11px]">
              <span className={cn("font-bold", item.color || "text-foreground")}>{item.value}</span>
              <span className="text-muted-foreground">{item.label}</span>
            </div>
          ))}
        </div>
      </CardContent>
    </Card>
  )
}
