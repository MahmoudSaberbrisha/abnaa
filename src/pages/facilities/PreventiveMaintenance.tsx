import { FormTabs, FormTabItem } from "@/components/ui/form-tabs"
import { useState, useMemo, useCallback, useEffect } from "react"
import { Layout } from "@/components/Layout"
import { Card, CardContent, CardHeader, CardTitle } from "@/components/ui/card"
import { Badge } from "@/components/ui/badge"
import { Progress } from "@/components/ui/progress"
import { Checkbox } from "@/components/ui/checkbox"
import { Button } from "@/components/ui/button"
import { Input } from "@/components/ui/input"
import { Label } from "@/components/ui/label"
import { Tabs, TabsContent, TabsList, TabsTrigger } from "@/components/ui/tabs"
import { Table, TableBody, TableCell, TableHead, TableHeader, TableRow } from "@/components/ui/table"
import { Dialog, DialogContent, DialogHeader, DialogTitle } from "@/components/ui/dialog"
import { BarChart, Bar, XAxis, YAxis, CartesianGrid, Tooltip, Legend, ResponsiveContainer, LineChart, Line, PieChart, Pie, Cell, RadarChart, Radar, PolarGrid, PolarAngleAxis, PolarRadiusAxis, ComposedChart, Area } from "recharts"
import { Select, SelectContent, SelectItem, SelectTrigger, SelectValue } from "@/components/ui/select"
import { Textarea } from "@/components/ui/textarea"
import { 
  ShieldCheck, CalendarDays, CheckCircle2, AlertTriangle, Clock, 
  Search, Filter, Plus, ListChecks, History, Wrench, Shield,
  Timer, FileText, ChevronLeft, ChevronRight, AlertCircle,
  ClipboardCheck, Users, Package, Zap, CalendarIcon, LayoutGrid,
  ArrowDown, UserCheck, Building, Archive, Stamp, Trash2,
  BarChart3, TrendingUp, TrendingDown, Download, Printer, Edit, Copy,
  Bell, BellRing, Settings, X
} from "lucide-react"
import { Popover, PopoverContent, PopoverTrigger } from "@/components/ui/popover"
import { Switch } from "@/components/ui/switch"
import { Slider } from "@/components/ui/slider"
import { StatCard } from "@/components/StatCard"
import { PMPlan, PMApproval, PMWorkflowStep, formatDate, formatDateTime } from "@/utils/facilitiesHelpers"
import { usePreventiveMaintenance, useFacilities } from "@/hooks/useFacilitiesData"
import { toast } from "@/components/ui/sonner"
import { cn } from "@/lib/utils"
import { motion } from "framer-motion"
import { PrintShareButtons, buildInfoGridHTML, buildChecklistHTML, buildApprovalsHTML, buildWorkflowHTML, buildSignaturesHTML, buildTableHTML } from "@/components/PrintFormView"
import { ConfirmDialog } from "@/components/ConfirmDialog"

const categoryColors: Record<string, string> = {
  "تكييف وتبريد": "bg-info/15 text-info border-info/30",
  "كهرباء": "bg-warning/15 text-warning border-warning/30",
  "سباكة": "bg-primary/15 text-primary border-primary/30",
  "مصاعد": "bg-secondary/15 text-secondary border-secondary/30",
  "سلامة وإطفاء": "bg-destructive/15 text-destructive border-destructive/30",
  "مولدات": "bg-accent/15 text-accent-foreground border-accent/30",
  "نظافة عامة": "bg-success/15 text-success border-success/30",
  "أنظمة ذكية": "bg-info/15 text-info border-info/30",
  "هيكل المبنى": "bg-muted text-muted-foreground border-muted",
}

const priorityConfig: Record<string, { color: string; icon: typeof AlertTriangle }> = {
  "حرج": { color: "bg-destructive text-destructive-foreground", icon: AlertCircle },
  "مهم": { color: "bg-warning text-warning-foreground", icon: AlertTriangle },
  "عادي": { color: "bg-success text-success-foreground", icon: CheckCircle2 },
}

const frequencyOrder = ["يومي", "أسبوعي", "شهري", "ربع سنوي", "نصف سنوي", "سنوي"]

const resultColor = (r: string) => {
  if (r === "مكتمل") return "bg-success text-success-foreground"
  if (r === "جزئي") return "bg-warning text-warning-foreground"
  return "bg-destructive text-destructive-foreground"
}

const arabicMonths = ["يناير", "فبراير", "مارس", "أبريل", "مايو", "يونيو", "يوليو", "أغسطس", "سبتمبر", "أكتوبر", "نوفمبر", "ديسمبر"]
const arabicDays = ["الأحد", "الإثنين", "الثلاثاء", "الأربعاء", "الخميس", "الجمعة", "السبت"]

// facilityNames will be derived from live data inside the component

// F-08 Workflow Steps
const pmWorkflowSteps: { step: PMWorkflowStep; label: string; responsible: string; icon: typeof UserCheck; color: string }[] = [
  { step: "إعداد", label: "إعداد", responsible: "المنشئ", icon: FileText, color: "bg-success text-success-foreground" },
  { step: "مراجعة", label: "مراجعة", responsible: "مالك المبنى", icon: Search, color: "bg-success text-success-foreground" },
  { step: "اعتماد", label: "اعتماد", responsible: "مشرف الوحدة", icon: Stamp, color: "bg-success text-success-foreground" },
  { step: "تنفيذ", label: "تنفيذ", responsible: "التنفيذ", icon: Wrench, color: "bg-warning text-warning-foreground" },
  { step: "إقفال", label: "إقفال", responsible: "الأرشفة", icon: Archive, color: "bg-info text-info-foreground" },
]

function PMFlowTimeline({ currentStep }: { currentStep?: PMWorkflowStep }) {
  const currentIdx = currentStep ? pmWorkflowSteps.findIndex(s => s.step === currentStep) : -1





  return (
    <div className="space-y-3">
      <h4 className="font-bold text-sm grid grid-flow-col auto-cols-max items-center gap-2">
        <Zap className="h-4 w-4 text-warning" /> خريطة التدفق — نموذج F-08
      </h4>
      <div className="w-full overflow-x-auto">
        <div className="grid grid-flow-col auto-cols-max items-center justify-center gap-0 min-w-fit mx-auto">
          {pmWorkflowSteps.map((s, i) => {
            const Icon = s.icon
            const isPast = i < currentIdx
            const isCurrent = i === currentIdx
            return (
              <div key={s.step} className="grid grid-flow-col auto-cols-max items-center">
                <div className="grid justify-items-center gap-1 min-w-[90px]">
                  <div className={cn(
                    "grid grid-flow-col auto-cols-max items-center gap-1.5 px-3 py-1.5 rounded-lg text-[11px] font-bold whitespace-nowrap transition-all",
                    isPast && "bg-success/80 text-success-foreground",
                    isCurrent && "bg-primary text-primary-foreground shadow-md",
                    !isPast && !isCurrent && "bg-muted text-muted-foreground",
                  )}>
                    {isPast ? <CheckCircle2 className="h-3.5 w-3.5" /> : <Icon className="h-3.5 w-3.5" />}
                    {s.label}
                  </div>
                  <span className="text-[10px] text-muted-foreground text-center leading-tight">{s.responsible}</span>
                </div>
                {i < pmWorkflowSteps.length - 1 && (
                  <div className={cn("w-6 h-[2px] mx-1 shrink-0", isPast ? "bg-success" : "bg-muted-foreground/20")} />
                )}
              </div>
            )
          })}
        </div>
      </div>
    </div>
  )
}

function PMApprovalsTable({ approvals, onApprove }: { approvals?: PMApproval[]; onApprove?: (stage: string) => void }) {
  if (!approvals || approvals.length === 0) return <p className="text-sm text-muted-foreground text-center py-4">لا توجد اعتمادات مسجلة</p>

  return (
    <div className="space-y-3">
      <h4 className="font-bold text-sm grid grid-flow-col auto-cols-max items-center gap-2">
        <Stamp className="h-4 w-4 text-primary" /> الاعتمادات والتواقيع
      </h4>
      <Table>
        <TableHeader>
          <TableRow>
            <TableHead className="text-right">المرحلة</TableHead>
            <TableHead className="text-right">الاسم/الصفة</TableHead>
            <TableHead className="text-right">التوقيع</TableHead>
            <TableHead className="text-right">التاريخ</TableHead>
            <TableHead className="text-right">الحالة</TableHead>
          </TableRow>
        </TableHeader>
        <TableBody>
          {approvals.map((a, i) => (
            <TableRow key={i}>
              <TableCell className="font-medium">{a.stage}</TableCell>
              <TableCell>
                {a.name ? (
                  <div>
                    <p className="text-sm">{a.name}</p>
                    {a.role && <p className="text-[10px] text-muted-foreground">{a.role}</p>}
                  </div>
                ) : <span className="text-muted-foreground text-xs">—</span>}
              </TableCell>
              <TableCell>
                {a.status === "معتمد" ? (
                  <span className="text-success text-xs">✓ موقّع</span>
                ) : (
                  onApprove ? (
                    <Button size="sm" variant="outline" className="h-6 text-[10px]" onClick={() => onApprove(a.stage)}>اعتماد</Button>
                  ) : <span className="text-muted-foreground text-xs">—</span>
                )}
              </TableCell>
              <TableCell className="text-sm">{a.date || "—"}</TableCell>
              <TableCell>
                <Badge className={cn(
                  "text-[10px]",
                  a.status === "معتمد" ? "bg-success text-success-foreground" : a.status === "مرفوض" ? "bg-destructive text-destructive-foreground" : "bg-muted text-muted-foreground"
                )}>{a.status}</Badge>
              </TableCell>
            </TableRow>
          ))}
        </TableBody>
      </Table>
    </div>
  )
}

function MonthlyCalendarView({ plans, calendarMonth, setCalendarMonth, onSelectPlan, categoryColors, priorityConfig }: {
  plans: PMPlan[]
  calendarMonth: { year: number; month: number }
  setCalendarMonth: React.Dispatch<React.SetStateAction<{ year: number; month: number }>>
  onSelectPlan: (pm: PMPlan) => void
  categoryColors: Record<string, string>
  priorityConfig: Record<string, { color: string; icon: typeof AlertTriangle }>
}) {
  const { year, month } = calendarMonth
  const firstDay = new Date(year, month, 1)
  const lastDay = new Date(year, month + 1, 0)
  const startDayOfWeek = firstDay.getDay()
  const daysInMonth = lastDay.getDate()
  const today = new Date()
  const isToday = (d: number) => today.getFullYear() === year && today.getMonth() === month && today.getDate() === d

  const weeks: (number | null)[][] = []
  let currentDay = 1
  for (let w = 0; w < 6; w++) {
    const week: (number | null)[] = []
    for (let d = 0; d < 7; d++) {
      if (w === 0 && d < startDayOfWeek) { week.push(null) }
      else if (currentDay > daysInMonth) { week.push(null) }
      else { week.push(currentDay++) }
    }
    weeks.push(week)
    if (currentDay > daysInMonth) break
  }

  const plansByDay = useMemo(() => {
    const map: Record<number, PMPlan[]> = {}
    plans.forEach(p => {
      const due = new Date(p.nextDue)
      if (due.getFullYear() === year && due.getMonth() === month) {
        const day = due.getDate()
        if (!map[day]) map[day] = []
        map[day].push(p)
      }
      if (p.lastExecuted) {
        const last = new Date(p.lastExecuted)
        if (last.getFullYear() === year && last.getMonth() === month) {
          const day = last.getDate()
          if (!map[day]) map[day] = []
          if (!map[day].find(x => x.id === p.id)) map[day].push(p)
        }
      }
    })
    return map
  }, [plans, year, month])

  const prevMonth = () => setCalendarMonth(prev => prev.month === 0 ? { year: prev.year - 1, month: 11 } : { ...prev, month: prev.month - 1 })
  const nextMonth = () => setCalendarMonth(prev => prev.month === 11 ? { year: prev.year + 1, month: 0 } : { ...prev, month: prev.month + 1 })
  const goToday = () => { const n = new Date(); setCalendarMonth({ year: n.getFullYear(), month: n.getMonth() }) }

  const totalScheduled = Object.values(plansByDay).reduce((s, arr) => s + arr.length, 0)

  return (
    <Card className="shadow-elegant">
      <CardHeader className="pb-3">
        <div className="grid grid-cols-[1fr_auto] items-center">
          <div className="grid grid-flow-col auto-cols-max items-center gap-2">
            <Button variant="outline" size="sm" onClick={goToday}>اليوم</Button>
            <Badge variant="outline" className="text-xs">{totalScheduled} موعد في هذا الشهر</Badge>
          </div>
          <div className="grid grid-flow-col auto-cols-max items-center gap-3">
            <Button variant="ghost" size="icon" onClick={nextMonth}><ChevronRight className="h-4 w-4" /></Button>
            <h3 className="font-bold text-lg min-w-[140px] text-center">{arabicMonths[month]} {year}</h3>
            <Button variant="ghost" size="icon" onClick={prevMonth}><ChevronLeft className="h-4 w-4" /></Button>
          </div>
        </div>
      </CardHeader>
      <CardContent>
        <div className="grid grid-cols-7 gap-1 mb-2">
          {arabicDays.map(d => (
            <div key={d} className="text-center text-xs font-bold text-muted-foreground py-2">{d}</div>
          ))}
        </div>
        <div className="grid grid-cols-7 gap-1">
          {weeks.flat().map((day, idx) => {
            const dayPlans = day ? (plansByDay[day] || []) : []
            return (
              <div
                key={idx}
                className={cn(
                  "min-h-[100px] border rounded-lg p-1.5 transition-colors",
                  day ? "bg-card hover:bg-muted/30" : "bg-muted/10",
                  isToday(day || 0) && "border-primary border-2 bg-primary/5"
                )}
              >
                {day && (
                  <>
                    <div className={cn("text-xs font-bold mb-1 text-left", isToday(day) ? "text-primary" : "text-muted-foreground")}>
                      {day}
                    </div>
                    <div className="space-y-0.5 overflow-hidden max-h-[76px]">
                      {dayPlans.slice(0, 3).map(pm => {
                        const isDue = new Date(pm.nextDue).getDate() === day && new Date(pm.nextDue).getMonth() === month
                        return (
                          <div
                            key={pm.id}
                            onClick={() => onSelectPlan(pm)}
                            className={cn(
                              "text-[10px] leading-tight px-1.5 py-1 rounded cursor-pointer truncate font-medium transition-colors",
                              pm.status === "متأخر"
                                ? "bg-destructive/15 text-destructive hover:bg-destructive/25"
                                : isDue
                                  ? "bg-primary/10 text-primary hover:bg-primary/20"
                                  : "bg-success/10 text-success hover:bg-success/20"
                            )}
                            title={pm.title}
                          >
                            {pm.status === "متأخر" ? "⚠ " : isDue ? "📅 " : "✓ "}{pm.title}
                          </div>
                        )
                      })}
                      {dayPlans.length > 3 && (
                        <div className="text-[9px] text-muted-foreground text-center">+{dayPlans.length - 3} أخرى</div>
                      )}
                    </div>
                  </>
                )}
              </div>
            )
          })}
        </div>
        <div className="grid grid-flow-col auto-cols-max items-center justify-center gap-4 mt-4 text-xs text-muted-foreground">
          <div className="grid grid-flow-col auto-cols-max items-center gap-1"><div className="w-3 h-3 rounded bg-primary/15 border border-primary/30" /> موعد قادم</div>
          <div className="grid grid-flow-col auto-cols-max items-center gap-1"><div className="w-3 h-3 rounded bg-success/15 border border-success/30" /> تم التنفيذ</div>
          <div className="grid grid-flow-col auto-cols-max items-center gap-1"><div className="w-3 h-3 rounded bg-destructive/15 border border-destructive/30" /> متأخر</div>
        </div>
      </CardContent>
    </Card>
  )
}

function WeeklyCalendarView({ plans, onSelectPlan }: { plans: PMPlan[]; onSelectPlan: (pm: PMPlan) => void }) {
  const [weekStart, setWeekStart] = useState(() => {
    const now = new Date()
    const day = now.getDay()
    const start = new Date(now)
    start.setDate(now.getDate() - day)
    start.setHours(0, 0, 0, 0)
    return start
  })

  const days = Array.from({ length: 7 }, (_, i) => {
    const d = new Date(weekStart)
    d.setDate(weekStart.getDate() + i)
    return d
  })

  const today = new Date()
  const isToday = (d: Date) => d.toDateString() === today.toDateString()

  const plansByDay = useMemo(() => {
    const map: Record<string, PMPlan[]> = {}
    days.forEach(d => {
      const key = d.toDateString()
      map[key] = plans.filter(p => {
        const due = new Date(p.nextDue)
        if (due.toDateString() === key) return true
        if (p.lastExecuted && new Date(p.lastExecuted).toDateString() === key) return true
        return false
      })
    })
    return map
  }, [plans, weekStart])

  const prevWeek = () => setWeekStart(prev => { const d = new Date(prev); d.setDate(d.getDate() - 7); return d })
  const nextWeek = () => setWeekStart(prev => { const d = new Date(prev); d.setDate(d.getDate() + 7); return d })
  const goToday = () => {
    const now = new Date()
    const day = now.getDay()
    const start = new Date(now)
    start.setDate(now.getDate() - day)
    start.setHours(0, 0, 0, 0)
    setWeekStart(start)
  }

  const weekEnd = new Date(weekStart)
  weekEnd.setDate(weekStart.getDate() + 6)
  const totalScheduled = Object.values(plansByDay).reduce((s, arr) => s + arr.length, 0)

  return (
    <Card className="shadow-elegant">
      <CardHeader className="pb-3">
        <div className="grid grid-cols-[1fr_auto] items-center">
          <div className="grid grid-flow-col auto-cols-max items-center gap-2">
            <Button variant="outline" size="sm" onClick={goToday}>اليوم</Button>
            <Badge variant="outline" className="text-xs">{totalScheduled} موعد هذا الأسبوع</Badge>
          </div>
          <div className="grid grid-flow-col auto-cols-max items-center gap-3">
            <Button variant="ghost" size="icon" onClick={nextWeek}><ChevronRight className="h-4 w-4" /></Button>
            <h3 className="font-bold text-sm min-w-[200px] text-center">
              {weekStart.getDate()} {arabicMonths[weekStart.getMonth()]} — {weekEnd.getDate()} {arabicMonths[weekEnd.getMonth()]} {weekEnd.getFullYear()}
            </h3>
            <Button variant="ghost" size="icon" onClick={prevWeek}><ChevronLeft className="h-4 w-4" /></Button>
          </div>
        </div>
      </CardHeader>
      <CardContent>
        <div className="grid grid-cols-7 gap-2">
          {days.map((d, idx) => {
            const key = d.toDateString()
            const dayPlans = plansByDay[key] || []
            return (
              <div key={idx} className={cn(
                "border rounded-xl p-3 min-h-[300px] transition-colors",
                isToday(d) ? "border-primary border-2 bg-primary/5" : "bg-card hover:bg-muted/30"
              )}>
                <div className="text-center mb-3">
                  <p className="text-xs text-muted-foreground">{arabicDays[d.getDay()]}</p>
                  <p className={cn("text-lg font-bold", isToday(d) ? "text-primary" : "")}>{d.getDate()}</p>
                  <p className="text-[10px] text-muted-foreground">{arabicMonths[d.getMonth()]}</p>
                </div>
                <div className="space-y-1.5">
                  {dayPlans.map(pm => {
                    const isDue = new Date(pm.nextDue).toDateString() === key
                    return (
                      <div
                        key={pm.id}
                        onClick={() => onSelectPlan(pm)}
                        className={cn(
                          "text-xs p-2 rounded-lg cursor-pointer transition-colors",
                          pm.status === "متأخر"
                            ? "bg-destructive/10 text-destructive hover:bg-destructive/20 border border-destructive/20"
                            : isDue
                              ? "bg-primary/10 text-primary hover:bg-primary/20 border border-primary/20"
                              : "bg-success/10 text-success hover:bg-success/20 border border-success/20"
                        )}
                      >
                        <p className="font-medium truncate">{pm.title}</p>
                        <p className="text-[10px] mt-0.5 opacity-75">{pm.facility}</p>
                        <Badge variant="outline" className="text-[9px] mt-1 h-4">{pm.frequency}</Badge>
                      </div>
                    )
                  })}
                  {dayPlans.length === 0 && (
                    <p className="text-[10px] text-muted-foreground text-center pt-4">—</p>
                  )}
                </div>
              </div>
            )
          })}
        </div>
      </CardContent>
    </Card>
  )
}

function QuarterlyCalendarView({ plans, onSelectPlan }: { plans: PMPlan[]; onSelectPlan: (pm: PMPlan) => void }) {
  const [year, setYear] = useState(new Date().getFullYear())
  const currentQuarter = Math.floor(new Date().getMonth() / 3)
  const [quarter, setQuarter] = useState(currentQuarter)

  const quarterMonths = [quarter * 3, quarter * 3 + 1, quarter * 3 + 2]
  const quarterLabels = ["الربع الأول (يناير - مارس)", "الربع الثاني (أبريل - يونيو)", "الربع الثالث (يوليو - سبتمبر)", "الربع الرابع (أكتوبر - ديسمبر)"]

  const plansByMonth = useMemo(() => {
    const map: Record<number, PMPlan[]> = {}
    quarterMonths.forEach(m => {
      map[m] = plans.filter(p => {
        const due = new Date(p.nextDue)
        return due.getFullYear() === year && due.getMonth() === m
      })
    })
    return map
  }, [plans, year, quarter])

  const prevQuarter = () => {
    if (quarter === 0) { setYear(y => y - 1); setQuarter(3) }
    else setQuarter(q => q - 1)
  }
  const nextQuarter = () => {
    if (quarter === 3) { setYear(y => y + 1); setQuarter(0) }
    else setQuarter(q => q + 1)
  }

  const totalScheduled = Object.values(plansByMonth).reduce((s, arr) => s + arr.length, 0)

  return (
    <Card className="shadow-elegant">
      <CardHeader className="pb-3">
        <div className="grid grid-cols-[1fr_auto] items-center">
          <div className="grid grid-flow-col auto-cols-max items-center gap-2">
            <Badge variant="outline" className="text-xs">{totalScheduled} خطة في هذا الربع</Badge>
          </div>
          <div className="grid grid-flow-col auto-cols-max items-center gap-3">
            <Button variant="ghost" size="icon" onClick={nextQuarter}><ChevronRight className="h-4 w-4" /></Button>
            <h3 className="font-bold text-sm min-w-[220px] text-center">{quarterLabels[quarter]} — {year}</h3>
            <Button variant="ghost" size="icon" onClick={prevQuarter}><ChevronLeft className="h-4 w-4" /></Button>
          </div>
        </div>
      </CardHeader>
      <CardContent>
        <div className="grid grid-cols-1 md:grid-cols-3 gap-4">
          {quarterMonths.map(m => {
            const monthPlans = plansByMonth[m] || []
            const isCurrentMonth = new Date().getFullYear() === year && new Date().getMonth() === m
            return (
              <div key={m} className={cn("border rounded-xl p-4", isCurrentMonth && "border-primary border-2 bg-primary/5")}>
                <h4 className={cn("font-bold text-center mb-3", isCurrentMonth && "text-primary")}>
                  {arabicMonths[m]}
                </h4>
                {monthPlans.length > 0 ? (
                  <div className="space-y-2">
                    {monthPlans.map(pm => {
                      const pConfig = priorityConfig[pm.priority]
                      return (
                        <div
                          key={pm.id}
                          onClick={() => onSelectPlan(pm)}
                          className={cn(
                            "p-3 rounded-lg cursor-pointer transition-colors border",
                            pm.status === "متأخر"
                              ? "bg-destructive/5 border-destructive/20 hover:bg-destructive/10"
                              : "bg-card hover:bg-muted/50 border-border"
                          )}
                        >
                          <div className="grid grid-cols-[1fr_auto] items-center mb-1">
                            <Badge className={cn(pConfig.color, "text-[10px] h-5")}>{pm.priority}</Badge>
                            <span className="text-[10px] text-muted-foreground font-mono">{pm.id}</span>
                          </div>
                          <p className="text-xs font-medium truncate">{pm.title}</p>
                          <div className="grid grid-cols-[1fr_auto] items-center mt-1.5 text-[10px] text-muted-foreground">
                            <span>{pm.facility}</span>
                            <span>{new Date(pm.nextDue).getDate()} {arabicMonths[m]}</span>
                          </div>
                          <Badge variant="outline" className={cn("text-[9px] mt-1.5", categoryColors[pm.category])}>{pm.category}</Badge>
                        </div>
                      )
                    })}
                  </div>
                ) : (
                  <p className="text-xs text-muted-foreground text-center py-8">لا توجد خطط</p>
                )}
                <div className="mt-3 pt-2 border-t text-center">
                  <Badge variant="secondary" className="text-[10px]">{monthPlans.length} خطة</Badge>
                </div>
              </div>
            )
          })}
        </div>
      </CardContent>
    </Card>
  )
}

function YearlyCalendarView({ plans, onSelectPlan }: { plans: PMPlan[]; onSelectPlan: (pm: PMPlan) => void }) {
  const [year, setYear] = useState(new Date().getFullYear())

  const plansByMonth = useMemo(() => {
    const map: Record<number, PMPlan[]> = {}
    for (let m = 0; m < 12; m++) {
      map[m] = plans.filter(p => {
        const due = new Date(p.nextDue)
        return due.getFullYear() === year && due.getMonth() === m
      })
    }
    return map
  }, [plans, year])

  const totalScheduled = Object.values(plansByMonth).reduce((s, arr) => s + arr.length, 0)
  const maxPlans = Math.max(...Object.values(plansByMonth).map(arr => arr.length), 1)

  return (
    <Card className="shadow-elegant">
      <CardHeader className="pb-3">
        <div className="grid grid-cols-[1fr_auto] items-center">
          <Badge variant="outline" className="text-xs">{totalScheduled} خطة في {year}</Badge>
          <div className="grid grid-flow-col auto-cols-max items-center gap-3">
            <Button variant="ghost" size="icon" onClick={() => setYear(y => y + 1)}><ChevronRight className="h-4 w-4" /></Button>
            <h3 className="font-bold text-lg min-w-[80px] text-center">{year}</h3>
            <Button variant="ghost" size="icon" onClick={() => setYear(y => y - 1)}><ChevronLeft className="h-4 w-4" /></Button>
          </div>
        </div>
      </CardHeader>
      <CardContent>
        <div className="grid grid-cols-2 sm:grid-cols-3 md:grid-cols-4 lg:grid-cols-6 gap-3">
          {Array.from({ length: 12 }, (_, m) => {
            const monthPlans = plansByMonth[m] || []
            const isCurrentMonth = new Date().getFullYear() === year && new Date().getMonth() === m
            const overdue = monthPlans.filter(p => p.status === "متأخر").length
            const critical = monthPlans.filter(p => p.priority === "حرج").length
            const barHeight = monthPlans.length > 0 ? Math.max(20, (monthPlans.length / maxPlans) * 100) : 0

            return (
              <div key={m} className={cn(
                "border rounded-xl p-3 transition-colors hover:bg-muted/30 cursor-pointer",
                isCurrentMonth && "border-primary border-2 bg-primary/5"
              )}>
                <h5 className={cn("font-bold text-sm text-center mb-2", isCurrentMonth && "text-primary")}>
                  {arabicMonths[m]}
                </h5>
                <div className="grid justify-center mb-2">
                  <div className="w-8 bg-muted rounded-t-sm" style={{ height: '60px', position: 'relative' }}>
                    <div
                      className={cn(
                        "absolute bottom-0 w-full rounded-t-sm transition-all",
                        overdue > 0 ? "bg-destructive/70" : "bg-primary/60"
                      )}
                      style={{ height: `${barHeight}%` }}
                    />
                  </div>
                </div>
                <div className="text-center">
                  <p className="text-2xl font-bold">{monthPlans.length}</p>
                  <p className="text-[10px] text-muted-foreground">خطة</p>
                </div>
                {(overdue > 0 || critical > 0) && (
                  <div className="grid grid-flow-col auto-cols-max justify-center gap-1 mt-2">
                    {overdue > 0 && <Badge variant="destructive" className="text-[9px] h-4">{overdue} متأخر</Badge>}
                    {critical > 0 && <Badge className="bg-warning text-warning-foreground text-[9px] h-4">{critical} حرج</Badge>}
                  </div>
                )}
                <div className="mt-2 space-y-1">
                  {monthPlans.slice(0, 2).map(pm => (
                    <div
                      key={pm.id}
                      onClick={(e) => { e.stopPropagation(); onSelectPlan(pm) }}
                      className="text-[9px] bg-muted/50 rounded px-1.5 py-1 truncate hover:bg-muted cursor-pointer"
                      title={pm.title}
                    >
                      {pm.title}
                    </div>
                  ))}
                  {monthPlans.length > 2 && (
                    <p className="text-[9px] text-muted-foreground text-center">+{monthPlans.length - 2} أخرى</p>
                  )}
                </div>
              </div>
            )
          })}
        </div>
        <div className="grid grid-cols-2 md:grid-cols-4 gap-3 mt-4 pt-4 border-t">
          <div className="text-center p-3 bg-muted/30 rounded-xl">
            <p className="text-2xl font-bold text-primary">{totalScheduled}</p>
            <p className="text-xs text-muted-foreground">إجمالي الخطط</p>
          </div>
          <div className="text-center p-3 bg-muted/30 rounded-xl">
            <p className="text-2xl font-bold text-destructive">{plans.filter(p => p.status === "متأخر" && new Date(p.nextDue).getFullYear() === year).length}</p>
            <p className="text-xs text-muted-foreground">متأخرة</p>
          </div>
          <div className="text-center p-3 bg-muted/30 rounded-xl">
            <p className="text-2xl font-bold text-warning">{plans.filter(p => p.priority === "حرج" && new Date(p.nextDue).getFullYear() === year).length}</p>
            <p className="text-xs text-muted-foreground">حرجة</p>
          </div>
          <div className="text-center p-3 bg-muted/30 rounded-xl">
            <p className="text-2xl font-bold text-success">
              {Math.round(plans.filter(p => new Date(p.nextDue).getFullYear() === year).reduce((s, p) => s + p.compliance, 0) / Math.max(totalScheduled, 1))}%
            </p>
            <p className="text-xs text-muted-foreground">متوسط الالتزام</p>
          </div>
        </div>
      </CardContent>
    </Card>
  )
}

// ============ Helper: Export CSV ============
function exportCSV(plans: PMPlan[]) {
  const headers = ["الرقم", "رقم النموذج", "العنوان", "المرفق", "التصنيف", "الأولوية", "التكرار", "الحالة", "نسبة الالتزام", "الموعد القادم", "آخر تنفيذ", "المسؤول"]
  const rows = plans.map(p => [
    p.id, p.formNumber || "", p.title, p.facility, p.category, p.priority, p.frequency,
    p.status, `${p.compliance}%`, p.nextDue.split("T")[0], p.lastExecuted?.split("T")[0] || "", p.assignedTo
  ])
  const bom = "\uFEFF"
  const csv = bom + [headers.join(","), ...rows.map(r => r.map(v => `"${v}"`).join(","))].join("\n")
  const blob = new Blob([csv], { type: "text/csv;charset=utf-8;" })
  const url = URL.createObjectURL(blob)
  const a = document.createElement("a")
  a.href = url
  a.download = `تقرير_الصيانة_الوقائية_${new Date().toISOString().split("T")[0]}.csv`
  a.click()
  URL.revokeObjectURL(url)
  toast.success("تم تصدير التقرير بنجاح")
}

// ============ Notification Settings ============
interface PMNotificationSettings {
  enabled: boolean
  alertDays: number[] // days before due date to alert
  showOnLoad: boolean
  criticalOnly: boolean
}

const defaultNotifSettings: PMNotificationSettings = {
  enabled: true,
  alertDays: [1, 3, 7, 14],
  showOnLoad: true,
  criticalOnly: false,
}

const NOTIF_STORAGE_KEY = "pm-notification-settings"

function loadNotifSettings(): PMNotificationSettings {
  try {
    const stored = localStorage.getItem(NOTIF_STORAGE_KEY)
    if (stored) return { ...defaultNotifSettings, ...JSON.parse(stored) }
  } catch {}
  return defaultNotifSettings
}

function saveNotifSettings(s: PMNotificationSettings) {
  localStorage.setItem(NOTIF_STORAGE_KEY, JSON.stringify(s))
}

interface PMAlert {
  id: string
  planId: string
  planTitle: string
  facility: string
  priority: string
  daysRemaining: number
  dueDate: string
  severity: "critical" | "warning" | "info"
  message: string
}

function generatePMAlerts(plans: PMPlan[], settings: PMNotificationSettings): PMAlert[] {
  if (!settings.enabled) return []
  const now = new Date()
  now.setHours(0, 0, 0, 0)
  const alerts: PMAlert[] = []
  const maxAlertDays = Math.max(...settings.alertDays)

  plans.forEach(p => {
    if (p.status === "معلق") return
    if (settings.criticalOnly && p.priority !== "حرج") return

    const due = new Date(p.nextDue)
    due.setHours(0, 0, 0, 0)
    const days = Math.ceil((due.getTime() - now.getTime()) / (1000 * 60 * 60 * 24))

    if (days < 0) {
      // Overdue
      alerts.push({
        id: `overdue-${p.id}`,
        planId: p.id, planTitle: p.title, facility: p.facility,
        priority: p.priority, daysRemaining: days, dueDate: p.nextDue,
        severity: "critical",
        message: `متأخرة ${Math.abs(days)} يوم عن الموعد المحدد`
      })
    } else if (days <= maxAlertDays) {
      // Find the matching alert threshold
      const matchedThreshold = settings.alertDays.sort((a, b) => a - b).find(d => days <= d)
      if (matchedThreshold !== undefined) {
        const severity: PMAlert["severity"] = days <= 1 ? "critical" : days <= 3 ? "warning" : "info"
        alerts.push({
          id: `upcoming-${p.id}`,
          planId: p.id, planTitle: p.title, facility: p.facility,
          priority: p.priority, daysRemaining: days, dueDate: p.nextDue,
          severity,
          message: days === 0 ? "مستحقة اليوم" : `مستحقة خلال ${days} يوم`
        })
      }
    }
  })

  // Sort: critical first, then by days remaining
  const severityOrder = { critical: 0, warning: 1, info: 2 }
  return alerts.sort((a, b) => severityOrder[a.severity] - severityOrder[b.severity] || a.daysRemaining - b.daysRemaining)
}

const alertDayOptions = [
  { value: 1, label: "١ يوم" },
  { value: 3, label: "٣ أيام" },
  { value: 7, label: "أسبوع" },
  { value: 14, label: "أسبوعين" },
  { value: 30, label: "شهر" },
  { value: 60, label: "شهرين" },
]

function PMNotificationPanel({ plans, onSelectPlan }: { plans: PMPlan[]; onSelectPlan: (p: PMPlan) => void }) {
  const [settings, setSettings] = useState<PMNotificationSettings>(loadNotifSettings)
  const [showSettings, setShowSettings] = useState(false)
  const [dismissed, setDismissed] = useState<Set<string>>(new Set())

  const alerts = useMemo(() => generatePMAlerts(plans, settings), [plans, settings])
  const visibleAlerts = useMemo(() => alerts.filter(a => !dismissed.has(a.id)), [alerts, dismissed])
  const criticalCount = visibleAlerts.filter(a => a.severity === "critical").length
  const totalCount = visibleAlerts.length

  // Auto-show toast on first load for critical alerts
  useEffect(() => {
    if (!settings.showOnLoad || !settings.enabled) return
    const criticals = alerts.filter(a => a.severity === "critical")
    if (criticals.length > 0) {
      const timer = setTimeout(() => {
        if (criticals.length === 1) {
          toast.warning(`⚠️ ${criticals[0].planTitle}`, { description: criticals[0].message })
        } else {
          toast.warning(`⚠️ ${criticals.length} تنبيهات صيانة حرجة`, { description: "افتح لوحة الإشعارات لمراجعة التفاصيل" })
        }
      }, 1500)
      return () => clearTimeout(timer)
    }
  }, []) // eslint-disable-line react-hooks/exhaustive-deps

  const updateSettings = (partial: Partial<PMNotificationSettings>) => {
    const updated = { ...settings, ...partial }
    setSettings(updated)
    saveNotifSettings(updated)
  }

  const toggleAlertDay = (day: number) => {
    const newDays = settings.alertDays.includes(day)
      ? settings.alertDays.filter(d => d !== day)
      : [...settings.alertDays, day].sort((a, b) => a - b)
    updateSettings({ alertDays: newDays })
  }

  const severityIcon = (s: PMAlert["severity"]) => {
    if (s === "critical") return <AlertCircle className="h-4 w-4 text-destructive shrink-0" />
    if (s === "warning") return <AlertTriangle className="h-4 w-4 text-warning shrink-0" />
    return <Clock className="h-4 w-4 text-info shrink-0" />
  }

  const severityBg = (s: PMAlert["severity"]) => {
    if (s === "critical") return "bg-destructive/5 border-destructive/20"
    if (s === "warning") return "bg-warning/5 border-warning/20"
    return "bg-info/5 border-info/20"
  }

  return (
    <Popover>
      <PopoverTrigger asChild>
        <Button variant="outline" size="icon" className="relative">
          {totalCount > 0 ? (
            <BellRing className={cn("h-4 w-4", criticalCount > 0 ? "text-destructive" : "text-warning")} />
          ) : (
            <Bell className="h-4 w-4" />
          )}
          {totalCount > 0 && (
            <span className={cn(
              "absolute -top-1 -right-1 min-w-[18px] h-[18px] rounded-full text-[10px] font-bold flex items-center justify-center px-1",
              criticalCount > 0 ? "bg-destructive text-destructive-foreground" : "bg-warning text-warning-foreground"
            )}>
              {totalCount}
            </span>
          )}
        </Button>
      </PopoverTrigger>
      <PopoverContent className="w-[380px] p-0" align="end" dir="rtl">
        <div className="p-3 border-b flex items-center justify-between">
          <div className="flex items-center gap-2">
            <Button variant="ghost" size="icon" className="h-7 w-7" onClick={() => setShowSettings(!showSettings)}>
              <Settings className="h-3.5 w-3.5" />
            </Button>
            {totalCount > 0 && (
              <Button variant="ghost" size="sm" className="h-7 text-[10px] text-muted-foreground" onClick={() => setDismissed(new Set(alerts.map(a => a.id)))}>
                تجاهل الكل
              </Button>
            )}
          </div>
          <div className="flex items-center gap-2">
            <h4 className="font-bold text-sm">تنبيهات الصيانة</h4>
            <BellRing className="h-4 w-4 text-primary" />
          </div>
        </div>

        {/* إعدادات التنبيهات */}
        {showSettings && (
          <div className="p-3 border-b bg-muted/30 space-y-3">
            <div className="flex items-center justify-between">
              <Switch checked={settings.enabled} onCheckedChange={(v) => updateSettings({ enabled: v })} />
              <span className="text-sm font-medium">تفعيل التنبيهات</span>
            </div>
            <div className="flex items-center justify-between">
              <Switch checked={settings.showOnLoad} onCheckedChange={(v) => updateSettings({ showOnLoad: v })} />
              <span className="text-sm font-medium">إظهار تنبيه عند فتح الصفحة</span>
            </div>
            <div className="flex items-center justify-between">
              <Switch checked={settings.criticalOnly} onCheckedChange={(v) => updateSettings({ criticalOnly: v })} />
              <span className="text-sm font-medium">الحرجة فقط</span>
            </div>
            <div className="space-y-1.5">
              <span className="text-xs font-medium text-muted-foreground">التنبيه قبل الموعد بـ:</span>
              <div className="flex flex-wrap gap-1.5">
                {alertDayOptions.map(opt => (
                  <Badge
                    key={opt.value}
                    variant={settings.alertDays.includes(opt.value) ? "default" : "outline"}
                    className={cn("text-xs cursor-pointer transition-colors", settings.alertDays.includes(opt.value) && "bg-primary text-primary-foreground")}
                    onClick={() => toggleAlertDay(opt.value)}
                  >
                    {opt.label}
                  </Badge>
                ))}
              </div>
            </div>
          </div>
        )}

        {/* قائمة التنبيهات */}
        <div className="max-h-[350px] overflow-y-auto">
          {!settings.enabled ? (
            <div className="p-6 text-center text-muted-foreground">
              <Bell className="h-8 w-8 mx-auto mb-2 opacity-30" />
              <p className="text-sm">التنبيهات معطّلة</p>
            </div>
          ) : visibleAlerts.length === 0 ? (
            <div className="p-6 text-center text-muted-foreground">
              <CheckCircle2 className="h-8 w-8 mx-auto mb-2 text-success opacity-50" />
              <p className="text-sm font-medium">لا توجد تنبيهات حالياً</p>
              <p className="text-xs mt-1">جميع خطط الصيانة في مواعيدها</p>
            </div>
          ) : (
            <div className="divide-y">
              {visibleAlerts.map(alert => {
                const plan = plans.find(p => p.id === alert.planId)
                return (
                  <div
                    key={alert.id}
                    className={cn("p-3 hover:bg-muted/50 transition-colors cursor-pointer", severityBg(alert.severity))}
                    onClick={() => plan && onSelectPlan(plan)}
                  >
                    <div className="flex items-start gap-2">
                      {severityIcon(alert.severity)}
                      <div className="flex-1 min-w-0">
                        <p className="text-sm font-medium truncate">{alert.planTitle}</p>
                        <p className="text-xs text-muted-foreground mt-0.5">{alert.message}</p>
                        <div className="flex items-center gap-2 mt-1.5">
                          <Badge variant="outline" className="text-[9px] h-4">{alert.facility}</Badge>
                          <Badge variant="outline" className={cn("text-[9px] h-4", priorityConfig[alert.priority]?.color)}>{alert.priority}</Badge>
                          <span className="text-[10px] text-muted-foreground">{alert.dueDate.split("T")[0]}</span>
                        </div>
                      </div>
                      <Button variant="ghost" size="icon" className="h-5 w-5 shrink-0" onClick={(e) => { e.stopPropagation(); setDismissed(prev => new Set([...prev, alert.id])) }}>
                        <X className="h-3 w-3 text-muted-foreground" />
                      </Button>
                    </div>
                  </div>
                )
              })}
            </div>
          )}
        </div>

        {/* ملخص */}
        {settings.enabled && visibleAlerts.length > 0 && (
          <div className="p-2 border-t bg-muted/20 flex items-center justify-around text-[10px]">
            <span className="text-destructive font-bold">{visibleAlerts.filter(a => a.severity === "critical").length} حرج</span>
            <span className="text-warning font-bold">{visibleAlerts.filter(a => a.severity === "warning").length} تحذير</span>
            <span className="text-info font-bold">{visibleAlerts.filter(a => a.severity === "info").length} معلومة</span>
          </div>
        )}
      </PopoverContent>
    </Popover>
  )
}

export default function PreventiveMaintenance() {
  const pmQuery = usePreventiveMaintenance()
  const facilitiesQuery = useFacilities()
  const pmData = pmQuery.data || []
  // Map DB records to PMPlan shape
  const dbPlans: PMPlan[] = pmData.map((p: any) => ({
    id: p.form_number || p.id?.slice(0, 8),
    formNumber: p.form_number,
    title: p.title,
    description: p.description || "",
    asset: p.asset || "",
    facility: p.facility || "",
    location: p.location,
    category: p.category || "عام",
    priority: p.priority || "عادي",
    frequency: p.frequency || "شهري",
    period: p.period,
    maintenanceType: p.maintenance_type,
    estimatedDuration: p.estimated_duration || 60,
    checklist: (p.checklist as any[]) || [],
    lastExecuted: p.last_executed,
    nextDue: p.next_due || new Date().toISOString(),
    assignedTo: p.assigned_to || "",
    responsiblePerson: p.responsible_person,
    status: p.status || "نشط",
    compliance: p.compliance || 0,
    completionPercentage: p.completion_percentage,
    executionLog: (p.execution_log as any[]) || [],
    safetyRequirements: (p.safety_requirements as string[]) || [],
    toolsRequired: (p.tools_required as string[]) || [],
    spareParts: (p.spare_parts as string[]) || [],
    expectedParts: p.expected_parts as string[],
    notes: p.notes,
    approvals: (p.approvals as any[]) || [],
    workflowStep: p.workflow_step,
    createdAt: p.created_at,
  }))
  const [plans, setPlans] = useState<PMPlan[]>([])
  
  // Sync DB data to local state
  useEffect(() => {
    if (dbPlans.length > 0) setPlans(dbPlans)
  }, [pmData])
  
  const facilityNames = [...new Set(plans.map(p => p.facility).filter(Boolean))]
  const [selectedPM, setSelectedPM] = useState<PMPlan | null>(null)
  const [detailTab, setDetailTab] = useState("checklist")
  const [search, setSearch] = useState("")
  const [filterStatus, setFilterStatus] = useState("all")
  const [filterCategory, setFilterCategory] = useState("all")
  const [filterPriority, setFilterPriority] = useState("all")
  const [filterFacility, setFilterFacility] = useState("all")
  const [filterFrequency, setFilterFrequency] = useState("all")
  const [viewMode, setViewMode] = useState<"cards" | "weekly" | "monthly" | "quarterly" | "yearly" | "reports">("cards")
  const [showNewPlan, setShowNewPlan] = useState(false)
  const [editingPlan, setEditingPlan] = useState<PMPlan | null>(null)
  const [deletingPlanId, setDeletingPlanId] = useState<string | null>(null)
  const [calendarMonth, setCalendarMonth] = useState(() => {
    const now = new Date()
    return { year: now.getFullYear(), month: now.getMonth() }
  })

  const filtered = useMemo(() => plans.filter(p => {
    const matchSearch = !search || p.title.includes(search) || p.id.includes(search) || p.facility.includes(search)
    const matchStatus = filterStatus === "all" || p.status === filterStatus
    const matchCategory = filterCategory === "all" || p.category === filterCategory
    const matchPriority = filterPriority === "all" || p.priority === filterPriority
    const matchFacility = filterFacility === "all" || p.facility === filterFacility
    const matchFrequency = filterFrequency === "all" || p.frequency === filterFrequency
    return matchSearch && matchStatus && matchCategory && matchPriority && matchFacility && matchFrequency
  }), [plans, search, filterStatus, filterCategory, filterPriority, filterFacility, filterFrequency])

  const stats = useMemo(() => ({
    total: filtered.length,
    active: filtered.filter(p => p.status === "نشط").length,
    overdue: filtered.filter(p => p.status === "متأخر").length,
    suspended: filtered.filter(p => p.status === "معلق").length,
    avgCompliance: filtered.length > 0 ? Math.round(filtered.reduce((s, p) => s + p.compliance, 0) / filtered.length) : 0,
    critical: filtered.filter(p => p.priority === "حرج").length,
    totalChecklist: filtered.reduce((s, p) => s + p.checklist.length, 0),
    completedChecklist: filtered.reduce((s, p) => s + p.checklist.filter(c => c.completed).length, 0),
  }), [filtered])

  const getDaysUntilDue = (dueDate: string) => {
    const now = new Date()
    const due = new Date(dueDate)
    return Math.ceil((due.getTime() - now.getTime()) / (1000 * 60 * 60 * 24))
  }

  const getDueStatus = (dueDate: string) => {
    const days = getDaysUntilDue(dueDate)
    if (days < 0) return { label: `متأخر ${Math.abs(days)} يوم`, color: "text-destructive", urgent: true }
    if (days === 0) return { label: "اليوم", color: "text-warning", urgent: true }
    if (days <= 3) return { label: `خلال ${days} أيام`, color: "text-warning", urgent: true }
    if (days <= 7) return { label: `خلال ${days} أيام`, color: "text-info", urgent: false }
    return { label: `خلال ${days} يوم`, color: "text-muted-foreground", urgent: false }
  }

  const handleToggleCheckItem = (planId: string, itemIndex: number) => {
    setPlans(prev => prev.map(p => {
      if (p.id !== planId) return p
      const updated = { ...p, checklist: p.checklist.map((c, i) => 
        i === itemIndex ? { ...c, completed: !c.completed, completedBy: !c.completed ? "المستخدم الحالي" : undefined, completedAt: !c.completed ? new Date().toISOString() : undefined } : c
      )}
      return updated
    }))
    if (selectedPM?.id === planId) {
      setSelectedPM(prev => prev ? { ...prev, checklist: prev.checklist.map((c, i) => 
        i === itemIndex ? { ...c, completed: !c.completed, completedBy: !c.completed ? "المستخدم الحالي" : undefined, completedAt: !c.completed ? new Date().toISOString() : undefined } : c
      )} : null)
    }
  }

  const handleDeletePlan = (planId: string) => {
    setPlans(prev => prev.filter(p => p.id !== planId))
    setDeletingPlanId(null)
    toast.success("تم حذف الخطة بنجاح")
  }

  const handleEditPlan = (updatedPlan: PMPlan) => {
    setPlans(prev => prev.map(p => p.id === updatedPlan.id ? updatedPlan : p))
    setEditingPlan(null)
    toast.success("تم تحديث الخطة بنجاح")
  }

  const activeFilterCount = [filterStatus, filterCategory, filterPriority, filterFacility, filterFrequency].filter(f => f !== "all").length

  return (
    <Layout title="الصيانة الوقائية" subtitle="خطط وجداول الصيانة الوقائية وقوائم التحقق">
      <div className="space-y-6">
        {/* الإحصائيات */}
        <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-4">
          <StatCard title="إجمالي الخطط" value={stats.total} icon={ShieldCheck} variant="blue"
            subStats={[
              { label: "نشطة", value: stats.active },
              { label: "حرجة", value: stats.critical },
            ]} />
          <StatCard title="خطط متأخرة" value={stats.overdue} icon={AlertTriangle} variant="yellow"
            trend={stats.overdue > 0 ? { value: "تتطلب متابعة فورية", isPositive: false } : undefined} />
          <StatCard title="نسبة الالتزام" value={`${stats.avgCompliance}%`} icon={CheckCircle2} variant="green"
            trend={{ value: stats.avgCompliance >= 90 ? "ممتاز" : stats.avgCompliance >= 75 ? "جيد" : "يحتاج تحسين", isPositive: stats.avgCompliance >= 85 }} />
          <StatCard title="بنود التحقق" value={`${stats.completedChecklist}/${stats.totalChecklist}`} icon={ListChecks} variant="peach"
            subStats={[
              { label: "مكتملة", value: stats.completedChecklist },
              { label: "متبقية", value: stats.totalChecklist - stats.completedChecklist },
            ]} />
        </div>

        {/* تنبيهات الخطط المتأخرة */}
        {stats.overdue > 0 && (
          <Card className="border-destructive/50 bg-destructive/5">
            <CardContent className="p-4">
              <div className="grid grid-flow-col auto-cols-max items-center gap-2 mb-2">
                <AlertTriangle className="h-5 w-5 text-destructive" />
                <h3 className="font-bold text-sm text-destructive">خطط صيانة متأخرة ({stats.overdue})</h3>
              </div>
              <div className="space-y-1">
                {filtered.filter(p => p.status === "متأخر").map(p => (
                  <div key={p.id} className="grid grid-cols-[auto_1fr] items-center gap-3 text-xs px-3 py-2 rounded-lg bg-destructive/10 cursor-pointer hover:bg-destructive/15 transition-colors"
                    onClick={() => { setSelectedPM(p); setDetailTab("checklist") }}>
                    <Badge variant="outline" className="border-destructive text-destructive text-[10px]">
                      متأخر {Math.abs(getDaysUntilDue(p.nextDue))} يوم
                    </Badge>
                    <span className="font-medium">{p.title} — {p.facility}</span>
                  </div>
                ))}
              </div>
            </CardContent>
          </Card>
        )}

        {/* شريط الأدوات */}
        <Card className="shadow-elegant">
          <CardContent className="p-4">
            <div className="grid grid-cols-[1fr_auto_auto_auto] gap-3 items-center" dir="rtl">
              <div className="grid grid-cols-[1fr_auto_auto_auto_auto_auto] gap-3 items-center">
                <div className="relative min-w-[200px]">
                  <Search className="absolute right-3 top-1/2 -translate-y-1/2 h-4 w-4 text-muted-foreground" />
                  <Input placeholder="بحث بالاسم أو الرقم أو المرفق..." value={search} onChange={e => setSearch(e.target.value)} className="pr-9" />
                </div>
                <Select value={filterFacility} onValueChange={setFilterFacility}>
                  <SelectTrigger className="w-[150px]"><SelectValue placeholder="المرفق" /></SelectTrigger>
                  <SelectContent>
                    <SelectItem value="all">كل المرافق</SelectItem>
                    {facilityNames.map(f => <SelectItem key={f} value={f}>{f}</SelectItem>)}
                  </SelectContent>
                </Select>
                <Select value={filterStatus} onValueChange={setFilterStatus}>
                  <SelectTrigger className="w-[120px]"><SelectValue placeholder="الحالة" /></SelectTrigger>
                  <SelectContent>
                    <SelectItem value="all">كل الحالات</SelectItem>
                    <SelectItem value="نشط">نشط</SelectItem>
                    <SelectItem value="متأخر">متأخر</SelectItem>
                    <SelectItem value="معلق">معلق</SelectItem>
                  </SelectContent>
                </Select>
                <Select value={filterCategory} onValueChange={setFilterCategory}>
                  <SelectTrigger className="w-[140px]"><SelectValue placeholder="التصنيف" /></SelectTrigger>
                  <SelectContent>
                    <SelectItem value="all">كل التصنيفات</SelectItem>
                    {Object.keys(categoryColors).map(c => <SelectItem key={c} value={c}>{c}</SelectItem>)}
                  </SelectContent>
                </Select>
                <Select value={filterPriority} onValueChange={setFilterPriority}>
                  <SelectTrigger className="w-[120px]"><SelectValue placeholder="الأولوية" /></SelectTrigger>
                  <SelectContent>
                    <SelectItem value="all">كل الأولويات</SelectItem>
                    <SelectItem value="حرج">حرج</SelectItem>
                    <SelectItem value="مهم">مهم</SelectItem>
                    <SelectItem value="عادي">عادي</SelectItem>
                  </SelectContent>
                </Select>
                <Select value={filterFrequency} onValueChange={setFilterFrequency}>
                  <SelectTrigger className="w-[130px]"><SelectValue placeholder="التكرار" /></SelectTrigger>
                  <SelectContent>
                    <SelectItem value="all">كل التكرارات</SelectItem>
                    {frequencyOrder.map(f => <SelectItem key={f} value={f}>{f}</SelectItem>)}
                  </SelectContent>
                </Select>
                {activeFilterCount > 0 && (
                  <Button variant="ghost" size="sm" className="text-xs text-destructive" onClick={() => {
                    setFilterStatus("all"); setFilterCategory("all"); setFilterPriority("all"); setFilterFacility("all"); setFilterFrequency("all"); setSearch("")
                  }}>
                    مسح الفلاتر ({activeFilterCount})
                  </Button>
                )}
              </div>
              <PMNotificationPanel plans={plans} onSelectPlan={(pm) => { setSelectedPM(pm); setDetailTab("checklist") }} />
              <Button className="btn-primary" onClick={() => setShowNewPlan(true)}>
                <Plus className="h-4 w-4 ml-1" /> خطة جديدة
              </Button>
              <div className="grid grid-flow-col auto-cols-max border rounded-lg overflow-hidden">
                <Button variant={viewMode === "cards" ? "default" : "ghost"} size="sm" className="rounded-none text-xs" onClick={() => setViewMode("cards")}>
                  <LayoutGrid className="h-4 w-4 ml-1" /> بطاقات
                </Button>
                <Button variant={viewMode === "weekly" ? "default" : "ghost"} size="sm" className="rounded-none text-xs" onClick={() => setViewMode("weekly")}>
                  أسبوعي
                </Button>
                <Button variant={viewMode === "monthly" ? "default" : "ghost"} size="sm" className="rounded-none text-xs" onClick={() => setViewMode("monthly")}>
                  شهري
                </Button>
                <Button variant={viewMode === "quarterly" ? "default" : "ghost"} size="sm" className="rounded-none text-xs" onClick={() => setViewMode("quarterly")}>
                  ربع سنوي
                </Button>
                <Button variant={viewMode === "yearly" ? "default" : "ghost"} size="sm" className="rounded-none text-xs" onClick={() => setViewMode("yearly")}>
                  سنوي
                </Button>
                <Button variant={viewMode === "reports" ? "default" : "ghost"} size="sm" className="rounded-none text-xs" onClick={() => setViewMode("reports")}>
                  <BarChart3 className="h-3.5 w-3.5 ml-1" /> تقارير
                </Button>
              </div>
            </div>
          </CardContent>
        </Card>

        {/* عرض التقويم الشهري */}
        {viewMode === "monthly" && <MonthlyCalendarView plans={filtered} calendarMonth={calendarMonth} setCalendarMonth={setCalendarMonth} onSelectPlan={(pm) => { setSelectedPM(pm); setDetailTab("checklist") }} categoryColors={categoryColors} priorityConfig={priorityConfig} />}

        {/* عرض أسبوعي */}
        {viewMode === "weekly" && <WeeklyCalendarView plans={filtered} onSelectPlan={(pm) => { setSelectedPM(pm); setDetailTab("checklist") }} />}

        {/* عرض ربع سنوي */}
        {viewMode === "quarterly" && <QuarterlyCalendarView plans={filtered} onSelectPlan={(pm) => { setSelectedPM(pm); setDetailTab("checklist") }} />}

        {/* عرض سنوي */}
        {viewMode === "yearly" && <YearlyCalendarView plans={filtered} onSelectPlan={(pm) => { setSelectedPM(pm); setDetailTab("checklist") }} />}

        {/* تقارير الأداء — تستخدم filtered */}
        {viewMode === "reports" && (() => {
          const reportPlans = filtered
          const COLORS = ["hsl(142, 71%, 45%)", "hsl(33, 90%, 58%)", "hsl(0, 84%, 60%)", "hsl(210, 79%, 56%)", "hsl(262, 52%, 47%)", "hsl(48, 96%, 53%)", "hsl(168, 76%, 42%)", "hsl(330, 65%, 50%)", "hsl(15, 75%, 55%)"]
          
          const byCategory = Object.keys(categoryColors).map(cat => {
            const catPlans = reportPlans.filter(p => p.category === cat)
            if (catPlans.length === 0) return null
            const completed = catPlans.filter(p => p.status === "نشط" && p.compliance >= 90).length
            const overdue = catPlans.filter(p => p.status === "متأخر").length
            const avgCompliance = Math.round(catPlans.reduce((s, p) => s + p.compliance, 0) / catPlans.length)
            const avgDuration = Math.round(catPlans.reduce((s, p) => {
              const logs = p.executionLog || []
              return s + (logs.length > 0 ? logs.reduce((ls, l) => ls + l.duration, 0) / logs.length : p.estimatedDuration)
            }, 0) / catPlans.length)
            return { name: cat, total: catPlans.length, completed, overdue, avgCompliance, avgDuration }
          }).filter(Boolean) as { name: string; total: number; completed: number; overdue: number; avgCompliance: number; avgDuration: number }[]

          const byFrequency = frequencyOrder.map(f => {
            const fPlans = reportPlans.filter(p => p.frequency === f)
            return { name: f, total: fPlans.length, avgCompliance: fPlans.length > 0 ? Math.round(fPlans.reduce((s, p) => s + p.compliance, 0) / fPlans.length) : 0 }
          }).filter(d => d.total > 0)

          const byStatus = [
            { name: "نشط", value: reportPlans.filter(p => p.status === "نشط").length, color: "hsl(142, 71%, 45%)" },
            { name: "متأخر", value: reportPlans.filter(p => p.status === "متأخر").length, color: "hsl(0, 84%, 60%)" },
            { name: "معلق", value: reportPlans.filter(p => p.status === "معلق").length, color: "hsl(210, 11%, 60%)" },
          ].filter(d => d.value > 0)

          const radarData = byCategory.map(c => ({ subject: c.name, compliance: c.avgCompliance, fullMark: 100 }))

          const totalAvgDuration = reportPlans.length > 0 ? Math.round(reportPlans.reduce((s, p) => {
            const logs = p.executionLog || []
            return s + (logs.length > 0 ? logs.reduce((ls, l) => ls + l.duration, 0) / logs.length : p.estimatedDuration)
          }, 0) / reportPlans.length) : 0

          const mttrMinutes = totalAvgDuration
          const mttrDisplay = mttrMinutes >= 60 ? `${(mttrMinutes / 60).toFixed(1)} ساعة` : `${mttrMinutes} دقيقة`

          const rpAvgCompliance = reportPlans.length > 0 ? Math.round(reportPlans.reduce((s, p) => s + p.compliance, 0) / reportPlans.length) : 0
          const rpCompletedChecklist = reportPlans.reduce((s, p) => s + p.checklist.filter(c => c.completed).length, 0)
          const rpTotalChecklist = reportPlans.reduce((s, p) => s + p.checklist.length, 0)

          // بيانات مقارنة المرافق
          const byFacility = facilityNames.map(fac => {
            const facPlans = reportPlans.filter(p => p.facility === fac)
            if (facPlans.length === 0) return null
            return {
              name: fac,
              total: facPlans.length,
              overdue: facPlans.filter(p => p.status === "متأخر").length,
              avgCompliance: Math.round(facPlans.reduce((s, p) => s + p.compliance, 0) / facPlans.length),
              checklistDone: facPlans.reduce((s, p) => s + p.checklist.filter(c => c.completed).length, 0),
              checklistTotal: facPlans.reduce((s, p) => s + p.checklist.length, 0),
            }
          }).filter(Boolean) as { name: string; total: number; overdue: number; avgCompliance: number; checklistDone: number; checklistTotal: number }[]

          return (
            <div className="space-y-6">
              {/* Active filters indicator */}
              {activeFilterCount > 0 && (
                <Card className="border-primary/30 bg-primary/5">
                  <CardContent className="p-3 grid grid-flow-col auto-cols-max items-center gap-2 text-sm">
                    <Filter className="h-4 w-4 text-primary" />
                    <span className="text-primary font-medium">التقارير مُصفّاة حسب {activeFilterCount} فلتر</span>
                    <span className="text-muted-foreground">— يتم عرض {reportPlans.length} خطة من أصل {plans.length}</span>
                  </CardContent>
                </Card>
              )}

              <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-5 gap-4">
                <Card className="shadow-elegant border-primary/20">
                  <CardContent className="p-4 text-center">
                    <BarChart3 className="h-6 w-6 text-primary mx-auto mb-2" />
                    <p className="text-2xl font-bold text-primary">{rpAvgCompliance}%</p>
                    <p className="text-xs text-muted-foreground">نسبة الالتزام الإجمالية</p>
                    <Progress value={rpAvgCompliance} className="h-1.5 mt-2" />
                  </CardContent>
                </Card>
                <Card className="shadow-elegant border-success/20">
                  <CardContent className="p-4 text-center">
                    <CheckCircle2 className="h-6 w-6 text-success mx-auto mb-2" />
                    <p className="text-2xl font-bold text-success">{reportPlans.filter(p => p.compliance >= 90).length}</p>
                    <p className="text-xs text-muted-foreground">خطط مكتملة (≥90%)</p>
                  </CardContent>
                </Card>
                <Card className="shadow-elegant border-destructive/20">
                  <CardContent className="p-4 text-center">
                    <AlertTriangle className="h-6 w-6 text-destructive mx-auto mb-2" />
                    <p className="text-2xl font-bold text-destructive">{reportPlans.filter(p => p.status === "متأخر").length}</p>
                    <p className="text-xs text-muted-foreground">خطط متأخرة</p>
                  </CardContent>
                </Card>
                <Card className="shadow-elegant border-warning/20">
                  <CardContent className="p-4 text-center">
                    <Timer className="h-6 w-6 text-warning mx-auto mb-2" />
                    <p className="text-2xl font-bold text-warning">{mttrDisplay}</p>
                    <p className="text-xs text-muted-foreground">متوسط وقت التنفيذ</p>
                  </CardContent>
                </Card>
                <Card className="shadow-elegant border-info/20">
                  <CardContent className="p-4 text-center">
                    <ListChecks className="h-6 w-6 text-info mx-auto mb-2" />
                    <p className="text-2xl font-bold text-info">{rpTotalChecklist > 0 ? Math.round((rpCompletedChecklist / rpTotalChecklist) * 100) : 0}%</p>
                    <p className="text-xs text-muted-foreground">إنجاز قوائم التحقق</p>
                  </CardContent>
                </Card>
              </div>

              <div className="grid grid-cols-1 lg:grid-cols-2 gap-6">
                {/* نسبة الالتزام حسب التصنيف */}
                <Card className="shadow-elegant">
                  <CardHeader className="pb-2">
                    <CardTitle className="text-base grid grid-flow-col auto-cols-max items-center gap-2">
                      <BarChart3 className="h-5 w-5 text-primary" /> نسبة الالتزام حسب التصنيف
                    </CardTitle>
                  </CardHeader>
                  <CardContent>
                    <div className="h-[300px]">
                      <ResponsiveContainer width="100%" height="100%">
                        <BarChart data={byCategory} layout="vertical">
                          <CartesianGrid strokeDasharray="3 3" />
                          <XAxis type="number" domain={[0, 100]} tick={{ fontSize: 11 }} />
                          <YAxis dataKey="name" type="category" width={90} tick={{ fontSize: 11 }} />
                          <Tooltip formatter={(val: number) => [`${val}%`, "الالتزام"]} />
                          <Bar dataKey="avgCompliance" name="نسبة الالتزام %" fill="hsl(142, 71%, 45%)" radius={[0, 4, 4, 0]} />
                        </BarChart>
                      </ResponsiveContainer>
                    </div>
                  </CardContent>
                </Card>

                {/* توزيع الحالة (Donut) */}
                <Card className="shadow-elegant">
                  <CardHeader className="pb-2">
                    <CardTitle className="text-base grid grid-flow-col auto-cols-max items-center gap-2">
                      <ShieldCheck className="h-5 w-5 text-primary" /> توزيع حالة الخطط
                    </CardTitle>
                  </CardHeader>
                  <CardContent>
                    <div className="h-[300px] grid items-center justify-center">
                      <ResponsiveContainer width="100%" height="100%">
                        <PieChart>
                          <Pie data={byStatus} cx="50%" cy="50%" innerRadius={60} outerRadius={100} paddingAngle={4} dataKey="value" label={({ name, value }) => `${name}: ${value}`}>
                            {byStatus.map((entry, i) => <Cell key={i} fill={entry.color} />)}
                          </Pie>
                          <Tooltip />
                          <Legend />
                        </PieChart>
                      </ResponsiveContainer>
                    </div>
                  </CardContent>
                </Card>

                {/* عدد الخطط حسب التصنيف (مكتملة/متأخرة) */}
                <Card className="shadow-elegant">
                  <CardHeader className="pb-2">
                    <CardTitle className="text-base grid grid-flow-col auto-cols-max items-center gap-2">
                      <TrendingUp className="h-5 w-5 text-success" /> الخطط المكتملة والمتأخرة حسب التصنيف
                    </CardTitle>
                  </CardHeader>
                  <CardContent>
                    <div className="h-[300px]">
                      <ResponsiveContainer width="100%" height="100%">
                        <BarChart data={byCategory}>
                          <CartesianGrid strokeDasharray="3 3" />
                          <XAxis dataKey="name" tick={{ fontSize: 10 }} />
                          <YAxis tick={{ fontSize: 11 }} />
                          <Tooltip />
                          <Legend />
                          <Bar dataKey="completed" name="مكتملة" fill="hsl(142, 71%, 45%)" radius={[4, 4, 0, 0]} />
                          <Bar dataKey="overdue" name="متأخرة" fill="hsl(0, 84%, 60%)" radius={[4, 4, 0, 0]} />
                        </BarChart>
                      </ResponsiveContainer>
                    </div>
                  </CardContent>
                </Card>

                {/* رادار الالتزام حسب التصنيف */}
                <Card className="shadow-elegant">
                  <CardHeader className="pb-2">
                    <CardTitle className="text-base grid grid-flow-col auto-cols-max items-center gap-2">
                      <Shield className="h-5 w-5 text-primary" /> رادار الالتزام حسب التصنيف
                    </CardTitle>
                  </CardHeader>
                  <CardContent>
                    <div className="h-[300px]">
                      <ResponsiveContainer width="100%" height="100%">
                        <RadarChart data={radarData}>
                          <PolarGrid />
                          <PolarAngleAxis dataKey="subject" tick={{ fontSize: 10 }} />
                          <PolarRadiusAxis domain={[0, 100]} tick={{ fontSize: 9 }} />
                          <Radar name="الالتزام %" dataKey="compliance" stroke="hsl(142, 71%, 45%)" fill="hsl(142, 71%, 45%)" fillOpacity={0.3} />
                          <Tooltip />
                        </RadarChart>
                      </ResponsiveContainer>
                    </div>
                  </CardContent>
                </Card>

                {/* متوسط وقت التنفيذ حسب التصنيف */}
                <Card className="shadow-elegant">
                  <CardHeader className="pb-2">
                    <CardTitle className="text-base grid grid-flow-col auto-cols-max items-center gap-2">
                      <Timer className="h-5 w-5 text-warning" /> متوسط وقت التنفيذ (دقيقة) حسب التصنيف
                    </CardTitle>
                  </CardHeader>
                  <CardContent>
                    <div className="h-[300px]">
                      <ResponsiveContainer width="100%" height="100%">
                        <BarChart data={byCategory} layout="vertical">
                          <CartesianGrid strokeDasharray="3 3" />
                          <XAxis type="number" tick={{ fontSize: 11 }} />
                          <YAxis dataKey="name" type="category" width={90} tick={{ fontSize: 11 }} />
                          <Tooltip formatter={(val: number) => [`${val} دقيقة`, "متوسط الوقت"]} />
                          <Bar dataKey="avgDuration" name="متوسط الوقت" fill="hsl(33, 90%, 58%)" radius={[0, 4, 4, 0]} />
                        </BarChart>
                      </ResponsiveContainer>
                    </div>
                  </CardContent>
                </Card>

                {/* الالتزام حسب التكرار */}
                <Card className="shadow-elegant">
                  <CardHeader className="pb-2">
                    <CardTitle className="text-base grid grid-flow-col auto-cols-max items-center gap-2">
                      <Clock className="h-5 w-5 text-info" /> نسبة الالتزام حسب دورية التكرار
                    </CardTitle>
                  </CardHeader>
                  <CardContent>
                    <div className="h-[300px]">
                      <ResponsiveContainer width="100%" height="100%">
                        <BarChart data={byFrequency}>
                          <CartesianGrid strokeDasharray="3 3" />
                          <XAxis dataKey="name" tick={{ fontSize: 11 }} />
                          <YAxis domain={[0, 100]} tick={{ fontSize: 11 }} />
                          <Tooltip formatter={(val: number) => [`${val}%`, "الالتزام"]} />
                          <Legend />
                          <Bar dataKey="total" name="عدد الخطط" fill="hsl(210, 79%, 56%)" radius={[4, 4, 0, 0]} />
                          <Bar dataKey="avgCompliance" name="الالتزام %" fill="hsl(142, 71%, 45%)" radius={[4, 4, 0, 0]} />
                        </BarChart>
                      </ResponsiveContainer>
                    </div>
                  </CardContent>
                </Card>

                {/* NEW: مقارنة أداء المرافق */}
                {byFacility.length > 1 && (
                  <Card className="shadow-elegant lg:col-span-2">
                    <CardHeader className="pb-2">
                      <CardTitle className="text-base grid grid-flow-col auto-cols-max items-center gap-2">
                        <Building className="h-5 w-5 text-primary" /> مقارنة أداء المرافق
                      </CardTitle>
                    </CardHeader>
                    <CardContent>
                      <div className="h-[300px]">
                        <ResponsiveContainer width="100%" height="100%">
                          <ComposedChart data={byFacility}>
                            <CartesianGrid strokeDasharray="3 3" />
                            <XAxis dataKey="name" tick={{ fontSize: 11 }} />
                            <YAxis yAxisId="left" tick={{ fontSize: 11 }} />
                            <YAxis yAxisId="right" orientation="left" domain={[0, 100]} tick={{ fontSize: 11 }} />
                            <Tooltip />
                            <Legend />
                            <Bar yAxisId="left" dataKey="total" name="إجمالي الخطط" fill="hsl(210, 79%, 56%)" radius={[4, 4, 0, 0]} />
                            <Bar yAxisId="left" dataKey="overdue" name="متأخرة" fill="hsl(0, 84%, 60%)" radius={[4, 4, 0, 0]} />
                            <Line yAxisId="right" type="monotone" dataKey="avgCompliance" name="الالتزام %" stroke="hsl(142, 71%, 45%)" strokeWidth={3} dot={{ r: 5 }} />
                          </ComposedChart>
                        </ResponsiveContainer>
                      </div>
                    </CardContent>
                  </Card>
                )}
              </div>

              {/* جدول تفصيلي */}
              <Card className="shadow-elegant">
                <CardHeader>
                  <div className="grid grid-cols-[1fr_auto] items-center">
                    <Button variant="outline" size="sm" onClick={() => exportCSV(reportPlans)}>
                      <Download className="h-4 w-4 ml-1" /> تصدير التقرير CSV
                    </Button>
                    <CardTitle className="text-base grid grid-flow-col auto-cols-max items-center gap-2">
                      <FileText className="h-5 w-5 text-primary" /> تقرير الأداء التفصيلي حسب التصنيف
                    </CardTitle>
                  </div>
                </CardHeader>
                <CardContent>
                  <Table>
                    <TableHeader>
                      <TableRow>
                        <TableHead className="text-right">التصنيف</TableHead>
                        <TableHead className="text-right">إجمالي الخطط</TableHead>
                        <TableHead className="text-right">مكتملة</TableHead>
                        <TableHead className="text-right">متأخرة</TableHead>
                        <TableHead className="text-right">نسبة الالتزام</TableHead>
                        <TableHead className="text-right">متوسط الوقت</TableHead>
                        <TableHead className="text-right">الأداء</TableHead>
                      </TableRow>
                    </TableHeader>
                    <TableBody>
                      {byCategory.map(cat => (
                        <TableRow key={cat.name}>
                          <TableCell>
                            <Badge variant="outline" className={cn("text-xs", categoryColors[cat.name])}>{cat.name}</Badge>
                          </TableCell>
                          <TableCell className="font-bold">{cat.total}</TableCell>
                          <TableCell className="text-success font-medium">{cat.completed}</TableCell>
                          <TableCell className="text-destructive font-medium">{cat.overdue}</TableCell>
                          <TableCell>
                            <div className="grid grid-flow-col auto-cols-max items-center gap-2">
                              <Progress value={cat.avgCompliance} className="h-2 w-16" />
                              <span className="text-sm font-bold">{cat.avgCompliance}%</span>
                            </div>
                          </TableCell>
                          <TableCell className="text-sm">{cat.avgDuration} دقيقة</TableCell>
                          <TableCell>
                            <Badge className={cn(
                              "text-[10px]",
                              cat.avgCompliance >= 90 ? "bg-success text-success-foreground" :
                              cat.avgCompliance >= 75 ? "bg-warning text-warning-foreground" :
                              "bg-destructive text-destructive-foreground"
                            )}>
                              {cat.avgCompliance >= 90 ? "ممتاز" : cat.avgCompliance >= 75 ? "جيد" : "ضعيف"}
                            </Badge>
                          </TableCell>
                        </TableRow>
                      ))}
                    </TableBody>
                  </Table>
                </CardContent>
              </Card>
            </div>
          )
        })()}

        {/* بطاقات الخطط */}
        {viewMode === "cards" && (
        <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-4">
          {filtered.map((pm, i) => {
            const dueStatus = getDueStatus(pm.nextDue)
            const completedCount = pm.checklist.filter(c => c.completed).length
            const pConfig = priorityConfig[pm.priority]
            return (
              <motion.div key={pm.id} initial={{ opacity: 0, y: 15 }} animate={{ opacity: 1, y: 0 }} transition={{ delay: i * 0.04 }}>
                <Card 
                  className={cn(
                    "shadow-elegant cursor-pointer hover:shadow-strong transition-all group",
                    pm.status === "متأخر" && "border-destructive/40"
                  )} 
                  onClick={() => { setSelectedPM(pm); setDetailTab("checklist") }}
                >
                  <CardHeader className="pb-2">
                    <div className="grid grid-cols-[1fr_auto] items-center">
                      <div className="grid grid-flow-col auto-cols-max gap-1.5">
                        <Badge className={pConfig.color}>{pm.priority}</Badge>
                        <Badge variant={pm.status === "متأخر" ? "destructive" : pm.status === "نشط" ? "default" : "secondary"}>
                          {pm.status}
                        </Badge>
                        {pm.workflowStep && (
                          <Badge variant="outline" className="text-[9px] border-primary/30 text-primary">{pm.workflowStep}</Badge>
                        )}
                      </div>
                      <div className="grid grid-flow-col auto-cols-max items-center gap-1">
                        {/* أزرار تعديل وحذف */}
                        <Button variant="ghost" size="icon" className="h-6 w-6 opacity-0 group-hover:opacity-100 transition-opacity" onClick={(e) => { e.stopPropagation(); setEditingPlan(pm) }}>
                          <Edit className="h-3 w-3 text-primary" />
                        </Button>
                        <Button variant="ghost" size="icon" className="h-6 w-6 opacity-0 group-hover:opacity-100 transition-opacity" onClick={(e) => { e.stopPropagation(); setDeletingPlanId(pm.id) }}>
                          <Trash2 className="h-3 w-3 text-destructive" />
                        </Button>
                        <div className="text-left">
                          <span className="font-mono text-xs text-primary block">{pm.id}</span>
                          {pm.formNumber && <span className="font-mono text-[9px] text-muted-foreground">{pm.formNumber}</span>}
                        </div>
                      </div>
                    </div>
                  </CardHeader>
                  <CardContent className="space-y-3">
                    <h3 className="font-bold text-sm leading-relaxed">{pm.title}</h3>
                    
                    <div className="grid grid-flow-col auto-cols-max gap-1.5">
                      <Badge variant="outline" className={cn("text-[10px]", categoryColors[pm.category])}>{pm.category}</Badge>
                      <Badge variant="outline" className="text-[10px]">
                        <Clock className="h-2.5 w-2.5 ml-0.5" /> {pm.frequency}
                      </Badge>
                      <Badge variant="outline" className="text-[10px]">
                        <Timer className="h-2.5 w-2.5 ml-0.5" /> {pm.estimatedDuration} دقيقة
                      </Badge>
                    </div>

                    <div className="text-xs text-muted-foreground space-y-1">
                      <p className="grid grid-cols-[1fr_auto] items-center">
                        <span>{pm.facility}</span>
                        <span className="text-muted-foreground">المرفق</span>
                      </p>
                      <p className="grid grid-cols-[1fr_auto] items-center">
                        <span>{pm.assignedTo}</span>
                        <span className="text-muted-foreground">المسؤول</span>
                      </p>
                      <p className="grid grid-cols-[1fr_auto] items-center">
                        <span className={cn("font-medium", dueStatus.color)}>{dueStatus.label}</span>
                        <span className="text-muted-foreground">الموعد القادم</span>
                      </p>
                    </div>

                    <div>
                      <div className="grid grid-cols-[1fr_auto] items-center text-xs mb-1">
                        <span className="font-medium">{pm.compliance}%</span>
                        <span className="text-muted-foreground">نسبة الالتزام</span>
                      </div>
                      <Progress value={pm.compliance} className="h-2" />
                    </div>

                    <div className="grid grid-cols-[1fr_auto] items-center text-xs pt-1 border-t">
                      <div className="grid grid-flow-col auto-cols-max items-center gap-1">
                        <div className={cn("w-2 h-2 rounded-full", completedCount === pm.checklist.length ? "bg-success" : "bg-warning")} />
                        <span>{completedCount}/{pm.checklist.length} بند</span>
                      </div>
                      <span className="text-muted-foreground grid grid-flow-col auto-cols-max items-center gap-1">
                        <ListChecks className="h-3 w-3" /> قائمة التحقق
                      </span>
                    </div>
                  </CardContent>
                </Card>
              </motion.div>
            )
          })}
          {filtered.length === 0 && (
            <div className="col-span-3 text-center py-12 text-muted-foreground">لا توجد خطط مطابقة للبحث</div>
          )}
        </div>
        )}

        {/* نافذة تفاصيل الخطة */}
        <Dialog open={!!selectedPM} onOpenChange={() => setSelectedPM(null)}>
          <DialogContent className="max-w-3xl max-h-[90vh] overflow-y-auto" dir="rtl">
            {selectedPM && (() => {
              const dueStatus = getDueStatus(selectedPM.nextDue)
              const completedCount = selectedPM.checklist.filter(c => c.completed).length
              const pConfig = priorityConfig[selectedPM.priority]
              return (
                <>
                  <DialogHeader>
                    <DialogTitle className="grid grid-flow-col auto-cols-max items-center gap-2">
                      <ShieldCheck className="h-5 w-5 text-primary" />
                      <span>{selectedPM.title}</span>
                      <Badge className={pConfig.color}>{selectedPM.priority}</Badge>
                      <Badge variant={selectedPM.status === "متأخر" ? "destructive" : "default"}>{selectedPM.status}</Badge>
                      {selectedPM.formNumber && (
                        <Badge variant="outline" className="font-mono text-[10px] border-primary/30 text-primary">{selectedPM.formNumber}</Badge>
                      )}
                    </DialogTitle>
                  </DialogHeader>

                  {/* بيانات النموذج F-08 */}
                  <Card className="border-primary/20 bg-primary/5">
                    <CardContent className="p-4">
                      <div className="grid grid-flow-col auto-cols-max items-center gap-2 mb-3">
                        <FileText className="h-4 w-4 text-primary" />
                        <h4 className="font-bold text-sm text-primary">بيانات النموذج (F-08) — خطة/سجل صيانة وقائية</h4>
                      </div>
                      <div className="grid grid-cols-2 md:grid-cols-4 gap-3 text-sm">
                        <div className="space-y-0.5">
                          <p className="text-muted-foreground text-[10px]">١. الفترة</p>
                          <p className="font-medium text-xs">{selectedPM.period || selectedPM.frequency}</p>
                        </div>
                        <div className="space-y-0.5">
                          <p className="text-muted-foreground text-[10px]">٢. الموقع</p>
                          <p className="font-medium text-xs">{selectedPM.location || selectedPM.facility}</p>
                        </div>
                        <div className="space-y-0.5">
                          <p className="text-muted-foreground text-[10px]">٣. الأصول/المعدات</p>
                          <p className="font-medium text-xs">{selectedPM.asset}</p>
                        </div>
                        <div className="space-y-0.5">
                          <p className="text-muted-foreground text-[10px]">٤. نوع/شكل الصيانة</p>
                          <p className="font-medium text-xs">{selectedPM.maintenanceType || "صيانة وقائية"}</p>
                        </div>
                        <div className="space-y-0.5">
                          <p className="text-muted-foreground text-[10px]">٥. مسؤول التنفيذ</p>
                          <p className="font-medium text-xs">{selectedPM.responsiblePerson || selectedPM.assignedTo}</p>
                        </div>
                        <div className="space-y-0.5">
                          <p className="text-muted-foreground text-[10px]">٦. قطع متوقعة</p>
                          <p className="font-medium text-xs">{selectedPM.expectedParts?.join("، ") || selectedPM.spareParts.join("، ") || "—"}</p>
                        </div>
                        <div className="space-y-0.5">
                          <p className="text-muted-foreground text-[10px]">٧. نسبة الإنجاز</p>
                          <div className="grid grid-flow-col auto-cols-max items-center gap-1.5">
                            <Progress value={selectedPM.completionPercentage ?? (completedCount / selectedPM.checklist.length) * 100} className="h-2 flex-1" />
                            <span className="font-bold text-xs">{selectedPM.completionPercentage ?? Math.round((completedCount / selectedPM.checklist.length) * 100)}%</span>
                          </div>
                        </div>
                        <div className="space-y-0.5">
                          <p className="text-muted-foreground text-[10px]">٨. ملاحظات</p>
                          <p className="font-medium text-xs truncate">{selectedPM.notes || "—"}</p>
                        </div>
                      </div>
                    </CardContent>
                  </Card>

                  {/* ملخص سريع */}
                  <div className="grid grid-cols-2 md:grid-cols-4 gap-3 text-sm">
                    <div className="p-3 rounded-xl bg-muted/30 text-center">
                      <p className="text-muted-foreground text-xs">الرقم</p>
                      <p className="font-bold font-mono text-primary">{selectedPM.id}</p>
                    </div>
                    <div className="p-3 rounded-xl bg-muted/30 text-center">
                      <p className="text-muted-foreground text-xs">التكرار</p>
                      <p className="font-bold">{selectedPM.frequency}</p>
                    </div>
                    <div className="p-3 rounded-xl bg-muted/30 text-center">
                      <p className="text-muted-foreground text-xs">المدة المتوقعة</p>
                      <p className="font-bold">{selectedPM.estimatedDuration} دقيقة</p>
                    </div>
                    <div className="p-3 rounded-xl bg-muted/30 text-center">
                      <p className="text-muted-foreground text-xs">الموعد القادم</p>
                      <p className={cn("font-bold", dueStatus.color)}>{dueStatus.label}</p>
                    </div>
                  </div>

                  {/* وصف الخطة */}
                  <p className="text-sm text-muted-foreground bg-muted/30 p-3 rounded-lg">{selectedPM.description}</p>

                  {/* معلومات إضافية */}
                  <div className="grid grid-cols-2 md:grid-cols-3 gap-3 text-sm">
                    <div className="space-y-0.5">
                      <p className="text-muted-foreground text-xs">المرفق</p>
                      <p className="font-medium">{selectedPM.facility}</p>
                    </div>
                    <div className="space-y-0.5">
                      <p className="text-muted-foreground text-xs">الأصل / النظام</p>
                      <p className="font-medium">{selectedPM.asset}</p>
                    </div>
                    <div className="space-y-0.5">
                      <p className="text-muted-foreground text-xs">المسؤول</p>
                      <p className="font-medium">{selectedPM.assignedTo}</p>
                    </div>
                    <div className="space-y-0.5">
                      <p className="text-muted-foreground text-xs">التصنيف</p>
                      <Badge variant="outline" className={cn("text-xs", categoryColors[selectedPM.category])}>{selectedPM.category}</Badge>
                    </div>
                    <div className="space-y-0.5">
                      <p className="text-muted-foreground text-xs">آخر تنفيذ</p>
                      <p className="font-medium">{formatDate(selectedPM.lastExecuted || "")}</p>
                    </div>
                    <div className="space-y-0.5">
                      <p className="text-muted-foreground text-xs">نسبة الالتزام</p>
                      <div className="grid grid-flow-col auto-cols-max items-center gap-2">
                        <Progress value={selectedPM.compliance} className="h-2 flex-1" />
                        <span className="font-bold text-xs">{selectedPM.compliance}%</span>
                      </div>
                    </div>
                  </div>

                  {/* التبويبات */}
                  <Tabs value={detailTab} onValueChange={setDetailTab} dir="rtl">
                    <TabsList className="w-full justify-start gap-1 bg-muted/50 p-1 rounded-xl grid grid-flow-col auto-cols-max">
                      <TabsTrigger value="checklist" className="data-[state=active]:bg-primary data-[state=active]:text-primary-foreground rounded-lg px-3 text-xs">
                        <ClipboardCheck className="h-3 w-3 ml-1" /> قائمة التحقق ({completedCount}/{selectedPM.checklist.length})
                      </TabsTrigger>
                      <TabsTrigger value="workflow" className="data-[state=active]:bg-primary data-[state=active]:text-primary-foreground rounded-lg px-3 text-xs">
                        <Zap className="h-3 w-3 ml-1" /> سير العمل
                      </TabsTrigger>
                      <TabsTrigger value="approvals" className="data-[state=active]:bg-primary data-[state=active]:text-primary-foreground rounded-lg px-3 text-xs">
                        <Stamp className="h-3 w-3 ml-1" /> الاعتمادات
                      </TabsTrigger>
                      <TabsTrigger value="history" className="data-[state=active]:bg-primary data-[state=active]:text-primary-foreground rounded-lg px-3 text-xs">
                        <History className="h-3 w-3 ml-1" /> سجل التنفيذ ({selectedPM.executionLog.length})
                      </TabsTrigger>
                      <TabsTrigger value="requirements" className="data-[state=active]:bg-primary data-[state=active]:text-primary-foreground rounded-lg px-3 text-xs">
                        <Shield className="h-3 w-3 ml-1" /> المتطلبات
                      </TabsTrigger>
                    </TabsList>

                    {/* قائمة التحقق */}
                    <TabsContent value="checklist" className="space-y-3">
                      <div className="grid grid-cols-[1fr_auto] items-center">
                        <Badge variant="outline" className="text-xs">
                          {completedCount === selectedPM.checklist.length ? "✓ مكتمل بالكامل" : `${completedCount} من ${selectedPM.checklist.length} بند`}
                        </Badge>
                        <h4 className="font-bold text-sm">بنود الفحص والتحقق</h4>
                      </div>
                      <div className="space-y-2 border rounded-xl p-4">
                        {selectedPM.checklist.map((item, i) => (
                          <div key={i} className={cn(
                            "grid grid-cols-[auto_1fr_auto] items-start gap-3 p-2.5 rounded-lg transition-colors",
                            item.completed ? "bg-success/5" : "hover:bg-muted/50"
                          )}>
                            <Checkbox 
                              checked={item.completed} 
                              onCheckedChange={() => handleToggleCheckItem(selectedPM.id, i)} 
                            />
                            <div className="min-w-0">
                              <span className={cn("text-sm", item.completed && "line-through text-muted-foreground")}>
                                {item.item}
                              </span>
                              {item.completed && item.completedBy && (
                                <p className="text-[10px] text-muted-foreground mt-0.5">
                                  ✓ {item.completedBy} — {item.completedAt ? formatDateTime(item.completedAt) : ""}
                                </p>
                              )}
                            </div>
                            <span className="text-xs text-muted-foreground shrink-0">{i + 1}</span>
                          </div>
                        ))}
                      </div>
                      <Progress value={(completedCount / selectedPM.checklist.length) * 100} className="h-3" />
                    </TabsContent>

                    {/* سير العمل F-08 */}
                    <TabsContent value="workflow" className="space-y-4">
                      <PMFlowTimeline currentStep={selectedPM.workflowStep} />
                    </TabsContent>

                    {/* الاعتمادات والتواقيع */}
                    <TabsContent value="approvals" className="space-y-4">
                      <PMApprovalsTable 
                        approvals={selectedPM.approvals} 
                        onApprove={(stage) => {
                          setPlans(prev => prev.map(p => {
                            if (p.id !== selectedPM.id) return p
                            const updatedApprovals = (p.approvals || []).map(a => 
                              a.stage === stage ? { ...a, name: "المستخدم الحالي", role: "مدير", date: new Date().toISOString().split("T")[0], status: "معتمد" as const } : a
                            )
                            return { ...p, approvals: updatedApprovals }
                          }))
                          setSelectedPM(prev => prev ? {
                            ...prev,
                            approvals: (prev.approvals || []).map(a =>
                              a.stage === stage ? { ...a, name: "المستخدم الحالي", role: "مدير", date: new Date().toISOString().split("T")[0], status: "معتمد" as const } : a
                            )
                          } : null)
                          toast.success(`تم اعتماد مرحلة: ${stage}`)
                        }}
                      />
                    </TabsContent>

                    {/* سجل التنفيذ */}
                    <TabsContent value="history" className="space-y-3">
                      <h4 className="font-bold text-sm">سجل التنفيذ السابق</h4>
                      {selectedPM.executionLog.length > 0 ? (
                        <div className="space-y-3">
                          {selectedPM.executionLog.map((log, i) => (
                            <div key={i} className="p-4 border rounded-xl space-y-2">
                              <div className="grid grid-cols-[1fr_auto] items-center">
                                <Badge className={resultColor(log.result)}>{log.result}</Badge>
                                <div className="grid grid-flow-col auto-cols-max items-center gap-2 text-sm">
                                  <span className="font-bold">{formatDate(log.date)}</span>
                                  <CalendarDays className="h-4 w-4 text-primary" />
                                </div>
                              </div>
                              <div className="grid grid-cols-2 md:grid-cols-4 gap-2 text-xs">
                                <div>
                                  <span className="text-muted-foreground">المنفذ: </span>
                                  <span className="font-medium">{log.executedBy}</span>
                                </div>
                                <div>
                                  <span className="text-muted-foreground">المدة: </span>
                                  <span className="font-medium">{log.duration} دقيقة</span>
                                </div>
                                <div>
                                  <span className="text-muted-foreground">البنود: </span>
                                  <span className="font-medium">{log.completedItems}/{log.totalItems}</span>
                                </div>
                                <div>
                                  <Progress value={(log.completedItems / log.totalItems) * 100} className="h-1.5 mt-1" />
                                </div>
                              </div>
                              {log.notes && (
                                <p className="text-xs bg-muted/30 p-2 rounded-lg">
                                  <strong>ملاحظات:</strong> {log.notes}
                                </p>
                              )}
                              {log.findings && (
                                <p className="text-xs bg-warning/10 p-2 rounded-lg text-warning-foreground">
                                  <strong>ملاحظات فنية:</strong> {log.findings}
                                </p>
                              )}
                            </div>
                          ))}
                        </div>
                      ) : (
                        <p className="text-center py-6 text-muted-foreground">لم يُسجَّل تنفيذ سابق</p>
                      )}
                    </TabsContent>

                    {/* المتطلبات */}
                    <TabsContent value="requirements" className="space-y-4">
                      <div>
                        <h4 className="font-bold text-sm mb-2 grid grid-flow-col auto-cols-max items-center gap-2">
                          <Shield className="h-4 w-4 text-destructive" /> متطلبات السلامة
                        </h4>
                        <div className="space-y-1.5 border rounded-xl p-3">
                          {selectedPM.safetyRequirements.map((req, i) => (
                            <div key={i} className="grid grid-flow-col auto-cols-max items-center gap-2 text-sm">
                              <div className="w-1.5 h-1.5 rounded-full bg-destructive shrink-0" />
                              {req}
                            </div>
                          ))}
                          {selectedPM.safetyRequirements.length === 0 && (
                            <p className="text-sm text-muted-foreground">لا توجد متطلبات سلامة خاصة</p>
                          )}
                        </div>
                      </div>
                      <div>
                        <h4 className="font-bold text-sm mb-2 grid grid-flow-col auto-cols-max items-center gap-2">
                          <Wrench className="h-4 w-4 text-primary" /> الأدوات المطلوبة
                        </h4>
                        <div className="grid grid-flow-col auto-cols-max gap-1.5">
                          {selectedPM.toolsRequired.map((tool, i) => (
                            <Badge key={i} variant="outline" className="text-xs">{tool}</Badge>
                          ))}
                          {selectedPM.toolsRequired.length === 0 && (
                            <p className="text-sm text-muted-foreground">لا توجد أدوات خاصة</p>
                          )}
                        </div>
                      </div>
                      <div>
                        <h4 className="font-bold text-sm mb-2 grid grid-flow-col auto-cols-max items-center gap-2">
                          <Package className="h-4 w-4 text-secondary" /> قطع الغيار والمواد
                        </h4>
                        <div className="grid grid-flow-col auto-cols-max gap-1.5">
                          {selectedPM.spareParts.map((part, i) => (
                            <Badge key={i} variant="secondary" className="text-xs">{part}</Badge>
                          ))}
                          {selectedPM.spareParts.length === 0 && (
                            <p className="text-sm text-muted-foreground">لا تتطلب قطع غيار</p>
                          )}
                        </div>
                      </div>
                    </TabsContent>
                  </Tabs>

                  {selectedPM.notes && (
                    <p className="text-sm text-muted-foreground bg-warning/10 p-3 rounded-lg">
                      <strong>ملاحظات:</strong> {selectedPM.notes}
                    </p>
                  )}

                  {/* أزرار الإجراءات */}
                  <div className="grid grid-cols-[1fr_auto_auto_auto] gap-2 pt-2">
                    <Button className="btn-primary" onClick={() => {
                      toast.success(`تم توليد أمر عمل للخطة: ${selectedPM.title}`)
                      setPlans(prev => prev.map(p => p.id === selectedPM.id ? { ...p, lastExecuted: new Date().toISOString(), status: "نشط" as const } : p))
                      setSelectedPM(null)
                    }}>
                      <FileText className="h-4 w-4 ml-1" /> توليد أمر عمل
                    </Button>
                    <Button variant="outline" onClick={() => { setEditingPlan(selectedPM); setSelectedPM(null) }}>
                      <Edit className="h-4 w-4 ml-1" /> تعديل
                    </Button>
                    <PrintShareButtons
                      title={selectedPM.title}
                      formCode={selectedPM.formNumber || `F-08-${selectedPM.id}`}
                      getPrintContent={() => {
                        const pm = selectedPM
                        const completedCnt = pm.checklist.filter(c => c.completed).length
                        const workflowSteps = pmWorkflowSteps.map(s => {
                          const currentIdx = pm.workflowStep ? pmWorkflowSteps.findIndex(ws => ws.step === pm.workflowStep) : -1
                          const i = pmWorkflowSteps.indexOf(s)
                          return { label: s.label, status: (i < currentIdx ? "done" : i === currentIdx ? "current" : "pending") as "done" | "current" | "pending" }
                        })
                        return [
                          buildInfoGridHTML([
                            { label: "رقم النموذج", value: pm.formNumber || pm.id },
                            { label: "الفترة", value: pm.period || pm.frequency },
                            { label: "الموقع", value: pm.location || pm.facility },
                            { label: "الأصول/المعدات", value: pm.asset },
                            { label: "نوع الصيانة", value: pm.maintenanceType || "صيانة وقائية" },
                            { label: "المسؤول", value: pm.responsiblePerson || pm.assignedTo },
                            { label: "التكرار", value: pm.frequency },
                            { label: "الأولوية", value: pm.priority },
                            { label: "نسبة الالتزام", value: `${pm.compliance}%` },
                            { label: "نسبة الإنجاز", value: `${pm.completionPercentage ?? Math.round((completedCnt / pm.checklist.length) * 100)}%` },
                            { label: "المدة المتوقعة", value: `${pm.estimatedDuration} دقيقة` },
                            { label: "الحالة", value: pm.status },
                          ]),
                          `<div class="section"><h3 class="section-title">الوصف</h3><p style="font-size:12px;line-height:1.8;padding:8px 0">${pm.description}</p></div>`,
                          buildWorkflowHTML(workflowSteps),
                          buildChecklistHTML(pm.checklist),
                          buildApprovalsHTML(pm.approvals || []),
                          pm.safetyRequirements.length > 0 ? `<div class="section"><h3 class="section-title">متطلبات السلامة</h3><ul style="font-size:12px;padding-right:20px">${pm.safetyRequirements.map(r => `<li style="margin-bottom:4px">${r}</li>`).join("")}</ul></div>` : "",
                          pm.spareParts.length > 0 ? `<div class="section"><h3 class="section-title">قطع الغيار والمواد</h3><p style="font-size:12px">${pm.spareParts.join(" — ")}</p></div>` : "",
                          pm.notes ? `<div class="section"><h3 class="section-title">ملاحظات</h3><p style="font-size:12px;background:#fef9c3;padding:8px 12px;border-radius:6px">${pm.notes}</p></div>` : "",
                          buildSignaturesHTML(["المُعد", "مالك المبنى", "مشرف الوحدة", "الاستلام والإقفال"]),
                        ].join("")
                      }}
                    />
                    {selectedPM.status !== "معلق" && (
                      <Button variant="secondary" onClick={() => {
                        setPlans(prev => prev.map(p => p.id === selectedPM.id ? { ...p, status: "معلق" as const } : p))
                        toast.warning(`تم تعليق الخطة: ${selectedPM.title}`)
                        setSelectedPM(null)
                      }}>تعليق الخطة</Button>
                    )}
                    {selectedPM.status === "معلق" && (
                      <Button variant="default" onClick={() => {
                        setPlans(prev => prev.map(p => p.id === selectedPM.id ? { ...p, status: "نشط" as const } : p))
                        toast.success(`تم تنشيط الخطة: ${selectedPM.title}`)
                        setSelectedPM(null)
                      }}>تنشيط الخطة</Button>
                    )}
                  </div>
                </>
              )
            })()}
          </DialogContent>
        </Dialog>

        {/* نموذج إضافة خطة جديدة F-08 */}
        <Dialog open={showNewPlan} onOpenChange={setShowNewPlan}>
          <DialogContent className="max-w-2xl max-h-[90vh] overflow-y-auto" dir="rtl">
            <DialogHeader>
              <DialogTitle className="grid grid-flow-col auto-cols-max items-center gap-2">
                <ShieldCheck className="h-5 w-5 text-primary" />
                نموذج خطة/سجل صيانة وقائية (F-08)
              </DialogTitle>
            </DialogHeader>
            <NewPMForm plans={plans} setPlans={setPlans} onClose={() => setShowNewPlan(false)} />
          </DialogContent>
        </Dialog>

        {/* نموذج تعديل الخطة */}
        <Dialog open={!!editingPlan} onOpenChange={() => setEditingPlan(null)}>
          <DialogContent className="max-w-2xl max-h-[90vh] overflow-y-auto" dir="rtl">
            <DialogHeader>
              <DialogTitle className="grid grid-flow-col auto-cols-max items-center gap-2">
                <Edit className="h-5 w-5 text-primary" />
                تعديل خطة الصيانة الوقائية
              </DialogTitle>
            </DialogHeader>
            {editingPlan && <EditPMForm plan={editingPlan} onSave={handleEditPlan} onClose={() => setEditingPlan(null)} />}
          </DialogContent>
        </Dialog>

        {/* تأكيد الحذف */}
        <ConfirmDialog
          open={!!deletingPlanId}
          onOpenChange={() => setDeletingPlanId(null)}
          title="حذف خطة الصيانة الوقائية"
          description={`هل أنت متأكد من حذف الخطة "${plans.find(p => p.id === deletingPlanId)?.title}"؟ لا يمكن التراجع عن هذا الإجراء.`}
          confirmText="حذف"
          onConfirm={() => deletingPlanId && handleDeletePlan(deletingPlanId)}
          variant="danger"
        />


      </div>
      </Layout>
  )
}

// ============ New Plan Form (Enhanced with safety/tools/parts) ============
function NewPMForm({ plans, setPlans, onClose }: { plans: PMPlan[]; setPlans: React.Dispatch<React.SetStateAction<PMPlan[]>>; onClose: () => void }) {
  const [checklistItems, setChecklistItems] = useState<string[]>([])
  const [newCheckItem, setNewCheckItem] = useState("")
  const [formTab, setFormTab] = useState("basic")
  const [safetyItems, setSafetyItems] = useState<string[]>([])
  const [newSafetyItem, setNewSafetyItem] = useState("")
  const [toolItems, setToolItems] = useState<string[]>([])
  const [newToolItem, setNewToolItem] = useState("")
  const [spareItems, setSpareItems] = useState<string[]>([])
  const [newSpareItem, setNewSpareItem] = useState("")

  const addCheckItem = () => { if (newCheckItem.trim()) { setChecklistItems(prev => [...prev, newCheckItem.trim()]); setNewCheckItem("") } }
  const addSafetyItem = () => { if (newSafetyItem.trim()) { setSafetyItems(prev => [...prev, newSafetyItem.trim()]); setNewSafetyItem("") } }
  const addToolItem = () => { if (newToolItem.trim()) { setToolItems(prev => [...prev, newToolItem.trim()]); setNewToolItem("") } }
  const addSpareItem = () => { if (newSpareItem.trim()) { setSpareItems(prev => [...prev, newSpareItem.trim()]); setNewSpareItem("") } }

  return (
    <form onSubmit={(e) => {
      e.preventDefault()
      const fd = new FormData(e.currentTarget)
      const newPlan: PMPlan = {
        id: `خ و-${String(plans.length + 1).padStart(3, "0")}`,
        formNumber: `F-08-${String(plans.length + 1).padStart(3, "0")}`,
        title: fd.get("title") as string,
        description: fd.get("description") as string,
        asset: fd.get("asset") as string,
        facility: fd.get("facility") as string,
        location: fd.get("location") as string,
        category: fd.get("category") as PMPlan["category"],
        priority: fd.get("priority") as PMPlan["priority"],
        frequency: fd.get("frequency") as PMPlan["frequency"],
        period: fd.get("period") as string,
        maintenanceType: fd.get("maintenanceType") as string,
        responsiblePerson: fd.get("responsiblePerson") as string,
        estimatedDuration: parseInt(fd.get("duration") as string) || 60,
        checklist: checklistItems.map(item => ({ item, completed: false })),
        nextDue: fd.get("nextDue") as string || new Date().toISOString(),
        assignedTo: fd.get("assignedTo") as string,
        status: "نشط",
        compliance: 100,
        completionPercentage: 0,
        executionLog: [],
        safetyRequirements: safetyItems,
        toolsRequired: toolItems,
        spareParts: spareItems,
        workflowStep: "إعداد",
        approvals: [
          { stage: "إعداد", name: "المستخدم الحالي", role: "المنشئ", date: new Date().toISOString().split("T")[0], status: "معتمد" },
          { stage: "مراجعة", status: "معلق" },
          { stage: "اعتماد", status: "معلق" },
          { stage: "استلام/إقفال", status: "معلق" },
        ],
        createdAt: new Date().toISOString(),
      }
      setPlans(prev => [newPlan, ...prev])
      onClose()
      toast.success("تم إضافة خطة الصيانة الوقائية F-08", { description: newPlan.formNumber })
    }} className="space-y-4">
      <Tabs value={formTab} onValueChange={setFormTab} dir="rtl">
        <FormTabs
          tabs={[
            { id: "basic", label: "بيانات النموذج", icon: FileText },
            { id: "checklist", label: "قائمة التحقق", icon: ClipboardCheck },
            { id: "requirements", label: "المتطلبات", icon: Wrench },
            { id: "schedule", label: "الجدولة", icon: CalendarIcon },
          ] as FormTabItem[]}
          activeTab={formTab}
          onTabChange={setFormTab}
        />

        <TabsContent value="basic" className="space-y-3">
          <div className="space-y-2">
            <Label>عنوان الخطة</Label>
            <Input name="title" required placeholder="مثال: فحص وحدات التكييف الشهري" />
          </div>
          <div className="space-y-2">
            <Label>الوصف</Label>
            <Textarea name="description" required placeholder="وصف تفصيلي للخطة..." />
          </div>
          <div className="grid grid-cols-2 gap-3">
            <div className="space-y-2">
              <Label>الفترة</Label>
              <Input name="period" placeholder="مثال: مارس 2026" />
            </div>
            <div className="space-y-2">
              <Label>نوع/شكل الصيانة</Label>
              <Input name="maintenanceType" placeholder="مثال: صيانة دورية شاملة" />
            </div>
          </div>
          <div className="grid grid-cols-2 gap-3">
            <div className="space-y-2">
              <Label>التصنيف</Label>
              <Select name="category" defaultValue="تكييف وتبريد">
                <SelectTrigger><SelectValue /></SelectTrigger>
                <SelectContent>
                  {Object.keys(categoryColors).map(c => <SelectItem key={c} value={c}>{c}</SelectItem>)}
                </SelectContent>
              </Select>
            </div>
            <div className="space-y-2">
              <Label>الأولوية</Label>
              <Select name="priority" defaultValue="عادي">
                <SelectTrigger><SelectValue /></SelectTrigger>
                <SelectContent>
                  <SelectItem value="حرج">حرج</SelectItem>
                  <SelectItem value="مهم">مهم</SelectItem>
                  <SelectItem value="عادي">عادي</SelectItem>
                </SelectContent>
              </Select>
            </div>
          </div>
          <div className="grid grid-cols-2 gap-3">
            <div className="space-y-2">
              <Label>المرفق (الموقع)</Label>
              <Input name="facility" required placeholder="اسم المبنى" />
            </div>
            <div className="space-y-2">
              <Label>الموقع التفصيلي</Label>
              <Input name="location" placeholder="مثال: الطابق الأول" />
            </div>
          </div>
          <div className="grid grid-cols-2 gap-3">
            <div className="space-y-2">
              <Label>الأصول/المعدات</Label>
              <Input name="asset" required placeholder="مثال: وحدة تكييف مركزي" />
            </div>
            <div className="space-y-2">
              <Label>المدة المتوقعة (دقيقة)</Label>
              <Input name="duration" type="number" defaultValue={60} min={5} />
            </div>
          </div>
          <div className="grid grid-cols-[1fr_auto] pt-2">
            <Button type="button" onClick={() => setFormTab("checklist")}>التالي — قائمة التحقق ←</Button>
          </div>
        </TabsContent>

        <TabsContent value="checklist" className="space-y-3">
          <h4 className="font-bold text-sm">بنود الفحص والتحقق</h4>
          <div className="grid grid-cols-[1fr_auto] gap-2">
            <Input value={newCheckItem} onChange={e => setNewCheckItem(e.target.value)} placeholder="أضف بند فحص..."
              onKeyDown={e => { if (e.key === "Enter") { e.preventDefault(); addCheckItem() } }} />
            <Button type="button" variant="outline" onClick={addCheckItem}><Plus className="h-4 w-4" /></Button>
          </div>
          {checklistItems.length > 0 ? (
            <div className="space-y-1.5 border rounded-xl p-3">
              {checklistItems.map((item, i) => (
                <div key={i} className="grid grid-cols-[auto_auto_1fr_auto] items-center gap-2 p-2 rounded-lg hover:bg-muted/50">
                  <div className="grid grid-flow-col auto-cols-max items-center gap-2">
                    <span className="text-xs font-mono text-muted-foreground w-5">{i + 1}</span>
                    <Checkbox checked={false} disabled />
                    <span className="text-sm">{item}</span>
                  </div>
                  <Button type="button" variant="ghost" size="icon" className="h-6 w-6" onClick={() => setChecklistItems(prev => prev.filter((_, idx) => idx !== i))}>
                    <Trash2 className="h-3 w-3 text-destructive" />
                  </Button>
                </div>
              ))}
            </div>
          ) : (
            <p className="text-sm text-muted-foreground text-center py-4 border rounded-xl">لم تتم إضافة بنود بعد — أضف بنود الفحص أعلاه</p>
          )}
          <Badge variant="outline" className="text-xs">{checklistItems.length} بند</Badge>
          <div className="grid grid-cols-[auto_auto] justify-between pt-2">
            <Button type="button" variant="outline" onClick={() => setFormTab("basic")}>→ السابق</Button>
            <Button type="button" onClick={() => setFormTab("requirements")}>التالي — المتطلبات ←</Button>
          </div>
        </TabsContent>

        {/* NEW: Requirements tab */}
        <TabsContent value="requirements" className="space-y-4">
          {/* متطلبات السلامة */}
          <div className="space-y-2">
            <h4 className="font-bold text-sm grid grid-flow-col auto-cols-max items-center gap-2"><Shield className="h-4 w-4 text-destructive" /> متطلبات السلامة</h4>
            <div className="grid grid-cols-[1fr_auto] gap-2">
              <Input value={newSafetyItem} onChange={e => setNewSafetyItem(e.target.value)} placeholder="مثال: ارتداء قفازات العزل"
                onKeyDown={e => { if (e.key === "Enter") { e.preventDefault(); addSafetyItem() } }} />
              <Button type="button" variant="outline" onClick={addSafetyItem}><Plus className="h-4 w-4" /></Button>
            </div>
            <div className="grid grid-flow-col auto-cols-max gap-1.5">
              {safetyItems.map((item, i) => (
                <Badge key={i} variant="outline" className="text-xs gap-1 border-destructive/30">
                  {item}
                  <button type="button" onClick={() => setSafetyItems(prev => prev.filter((_, idx) => idx !== i))} className="ml-1 text-destructive hover:text-destructive/80">×</button>
                </Badge>
              ))}
            </div>
          </div>

          {/* الأدوات المطلوبة */}
          <div className="space-y-2">
            <h4 className="font-bold text-sm grid grid-flow-col auto-cols-max items-center gap-2"><Wrench className="h-4 w-4 text-primary" /> الأدوات المطلوبة</h4>
            <div className="grid grid-cols-[1fr_auto] gap-2">
              <Input value={newToolItem} onChange={e => setNewToolItem(e.target.value)} placeholder="مثال: مقياس ضغط الغاز"
                onKeyDown={e => { if (e.key === "Enter") { e.preventDefault(); addToolItem() } }} />
              <Button type="button" variant="outline" onClick={addToolItem}><Plus className="h-4 w-4" /></Button>
            </div>
            <div className="grid grid-flow-col auto-cols-max gap-1.5">
              {toolItems.map((item, i) => (
                <Badge key={i} variant="outline" className="text-xs gap-1">
                  {item}
                  <button type="button" onClick={() => setToolItems(prev => prev.filter((_, idx) => idx !== i))} className="ml-1 text-destructive hover:text-destructive/80">×</button>
                </Badge>
              ))}
            </div>
          </div>

          {/* قطع الغيار */}
          <div className="space-y-2">
            <h4 className="font-bold text-sm grid grid-flow-col auto-cols-max items-center gap-2"><Package className="h-4 w-4 text-secondary" /> قطع الغيار والمواد</h4>
            <div className="grid grid-cols-[1fr_auto] gap-2">
              <Input value={newSpareItem} onChange={e => setNewSpareItem(e.target.value)} placeholder="مثال: فلاتر هواء بديلة"
                onKeyDown={e => { if (e.key === "Enter") { e.preventDefault(); addSpareItem() } }} />
              <Button type="button" variant="outline" onClick={addSpareItem}><Plus className="h-4 w-4" /></Button>
            </div>
            <div className="grid grid-flow-col auto-cols-max gap-1.5">
              {spareItems.map((item, i) => (
                <Badge key={i} variant="secondary" className="text-xs gap-1">
                  {item}
                  <button type="button" onClick={() => setSpareItems(prev => prev.filter((_, idx) => idx !== i))} className="ml-1 text-destructive hover:text-destructive/80">×</button>
                </Badge>
              ))}
            </div>
          </div>

          <div className="grid grid-cols-[auto_auto] justify-between pt-2">
            <Button type="button" variant="outline" onClick={() => setFormTab("checklist")}>→ السابق</Button>
            <Button type="button" onClick={() => setFormTab("schedule")}>التالي — الجدولة ←</Button>
          </div>
        </TabsContent>

        <TabsContent value="schedule" className="space-y-3">
          <div className="grid grid-cols-2 gap-3">
            <div className="space-y-2">
              <Label>التكرار</Label>
              <Select name="frequency" defaultValue="شهري">
                <SelectTrigger><SelectValue /></SelectTrigger>
                <SelectContent>
                  <SelectItem value="يومي">يومي</SelectItem>
                  <SelectItem value="أسبوعي">أسبوعي</SelectItem>
                  <SelectItem value="شهري">شهري</SelectItem>
                  <SelectItem value="ربع سنوي">ربع سنوي</SelectItem>
                  <SelectItem value="نصف سنوي">نصف سنوي</SelectItem>
                  <SelectItem value="سنوي">سنوي</SelectItem>
                </SelectContent>
              </Select>
            </div>
            <div className="space-y-2">
              <Label>الموعد القادم</Label>
              <Input name="nextDue" type="date" required />
            </div>
          </div>
          <div className="grid grid-cols-2 gap-3">
            <div className="space-y-2">
              <Label>الجهة المسؤولة</Label>
              <Input name="assignedTo" required placeholder="اسم المقاول أو الفريق" />
            </div>
            <div className="space-y-2">
              <Label>مسؤول التنفيذ</Label>
              <Input name="responsiblePerson" placeholder="اسم الفني المسؤول" />
            </div>
          </div>

          <Card className="border-primary/20 bg-primary/5">
            <CardContent className="p-3">
              <h4 className="font-bold text-xs text-primary mb-2">خريطة التدفق — سيتم إنشاء سير العمل تلقائياً</h4>
              <div className="grid grid-flow-col auto-cols-max items-center gap-1 text-[10px]">
                {["إعداد", "مراجعة", "اعتماد", "تنفيذ", "إقفال"].map((s, i) => (
                  <div key={s} className="grid grid-flow-col auto-cols-max items-center gap-1">
                    <Badge variant={i === 0 ? "default" : "outline"} className="text-[9px] h-5">{s}</Badge>
                    {i < 4 && <ArrowDown className="h-3 w-3 text-muted-foreground rotate-[-90deg]" />}
                  </div>
                ))}
              </div>
            </CardContent>
          </Card>

          <div className="grid grid-cols-[auto_auto] justify-between pt-2">
            <Button type="button" variant="outline" onClick={() => setFormTab("requirements")}>→ السابق</Button>
            <Button type="submit" className="btn-primary">إنشاء خطة الصيانة الوقائية F-08</Button>
          </div>
        </TabsContent>
      </Tabs>
    </form>
  )
}

// ============ Edit Plan Form ============
function EditPMForm({ plan, onSave, onClose }: { plan: PMPlan; onSave: (p: PMPlan) => void; onClose: () => void }) {
  const [title, setTitle] = useState(plan.title)
  const [description, setDescription] = useState(plan.description)
  const [asset, setAsset] = useState(plan.asset)
  const [facility, setFacility] = useState(plan.facility)
  const [location, setLocation] = useState(plan.location || "")
  const [category, setCategory] = useState(plan.category)
  const [priority, setPriority] = useState(plan.priority)
  const [frequency, setFrequency] = useState(plan.frequency)
  const [period, setPeriod] = useState(plan.period || "")
  const [maintenanceType, setMaintenanceType] = useState(plan.maintenanceType || "")
  const [responsiblePerson, setResponsiblePerson] = useState(plan.responsiblePerson || "")
  const [assignedTo, setAssignedTo] = useState(plan.assignedTo)
  const [estimatedDuration, setEstimatedDuration] = useState(plan.estimatedDuration)
  const [nextDue, setNextDue] = useState(plan.nextDue.split("T")[0])
  const [notes, setNotes] = useState(plan.notes || "")
  const [safetyReqs, setSafetyReqs] = useState(plan.safetyRequirements)
  const [newSafety, setNewSafety] = useState("")
  const [tools, setTools] = useState(plan.toolsRequired)
  const [newTool, setNewTool] = useState("")
  const [spares, setSpares] = useState(plan.spareParts)
  const [newSpare, setNewSpare] = useState("")

  return (
    <form onSubmit={(e) => {
      e.preventDefault()
      onSave({
        ...plan,
        title, description, asset, facility, location, category, priority, frequency,
        period, maintenanceType, responsiblePerson, assignedTo, estimatedDuration,
        nextDue, notes,
        safetyRequirements: safetyReqs,
        toolsRequired: tools,
        spareParts: spares,
      })
    }} className="space-y-4">
      <div className="grid grid-cols-2 gap-3">
        <div className="space-y-2 col-span-2">
          <Label>عنوان الخطة</Label>
          <Input value={title} onChange={e => setTitle(e.target.value)} required />
        </div>
        <div className="space-y-2 col-span-2">
          <Label>الوصف</Label>
          <Textarea value={description} onChange={e => setDescription(e.target.value)} required />
        </div>
        <div className="space-y-2">
          <Label>المرفق</Label>
          <Input value={facility} onChange={e => setFacility(e.target.value)} required />
        </div>
        <div className="space-y-2">
          <Label>الموقع التفصيلي</Label>
          <Input value={location} onChange={e => setLocation(e.target.value)} />
        </div>
        <div className="space-y-2">
          <Label>الأصول/المعدات</Label>
          <Input value={asset} onChange={e => setAsset(e.target.value)} required />
        </div>
        <div className="space-y-2">
          <Label>المدة (دقيقة)</Label>
          <Input type="number" value={estimatedDuration} onChange={e => setEstimatedDuration(parseInt(e.target.value) || 60)} min={5} />
        </div>
        <div className="space-y-2">
          <Label>التصنيف</Label>
          <Select value={category} onValueChange={(v) => setCategory(v as PMPlan["category"])}>
            <SelectTrigger><SelectValue /></SelectTrigger>
            <SelectContent>{Object.keys(categoryColors).map(c => <SelectItem key={c} value={c}>{c}</SelectItem>)}</SelectContent>
          </Select>
        </div>
        <div className="space-y-2">
          <Label>الأولوية</Label>
          <Select value={priority} onValueChange={(v) => setPriority(v as PMPlan["priority"])}>
            <SelectTrigger><SelectValue /></SelectTrigger>
            <SelectContent>
              <SelectItem value="حرج">حرج</SelectItem>
              <SelectItem value="مهم">مهم</SelectItem>
              <SelectItem value="عادي">عادي</SelectItem>
            </SelectContent>
          </Select>
        </div>
        <div className="space-y-2">
          <Label>التكرار</Label>
          <Select value={frequency} onValueChange={(v) => setFrequency(v as PMPlan["frequency"])}>
            <SelectTrigger><SelectValue /></SelectTrigger>
            <SelectContent>{frequencyOrder.map(f => <SelectItem key={f} value={f}>{f}</SelectItem>)}</SelectContent>
          </Select>
        </div>
        <div className="space-y-2">
          <Label>الموعد القادم</Label>
          <Input type="date" value={nextDue} onChange={e => setNextDue(e.target.value)} required />
        </div>
        <div className="space-y-2">
          <Label>الجهة المسؤولة</Label>
          <Input value={assignedTo} onChange={e => setAssignedTo(e.target.value)} required />
        </div>
        <div className="space-y-2">
          <Label>مسؤول التنفيذ</Label>
          <Input value={responsiblePerson} onChange={e => setResponsiblePerson(e.target.value)} />
        </div>
        <div className="space-y-2">
          <Label>الفترة</Label>
          <Input value={period} onChange={e => setPeriod(e.target.value)} />
        </div>
        <div className="space-y-2">
          <Label>نوع الصيانة</Label>
          <Input value={maintenanceType} onChange={e => setMaintenanceType(e.target.value)} />
        </div>
        <div className="space-y-2 col-span-2">
          <Label>ملاحظات</Label>
          <Textarea value={notes} onChange={e => setNotes(e.target.value)} />
        </div>
      </div>

      {/* متطلبات السلامة */}
      <div className="space-y-2">
        <h4 className="font-bold text-sm grid grid-flow-col auto-cols-max items-center gap-2"><Shield className="h-4 w-4 text-destructive" /> متطلبات السلامة</h4>
        <div className="grid grid-cols-[1fr_auto] gap-2">
          <Input value={newSafety} onChange={e => setNewSafety(e.target.value)} placeholder="إضافة متطلب..."
            onKeyDown={e => { if (e.key === "Enter") { e.preventDefault(); if (newSafety.trim()) { setSafetyReqs(prev => [...prev, newSafety.trim()]); setNewSafety("") } } }} />
          <Button type="button" variant="outline" onClick={() => { if (newSafety.trim()) { setSafetyReqs(prev => [...prev, newSafety.trim()]); setNewSafety("") } }}><Plus className="h-4 w-4" /></Button>
        </div>
        <div className="grid grid-flow-col auto-cols-max gap-1.5">
          {safetyReqs.map((item, i) => (
            <Badge key={i} variant="outline" className="text-xs gap-1 border-destructive/30">{item}
              <button type="button" onClick={() => setSafetyReqs(prev => prev.filter((_, idx) => idx !== i))} className="ml-1 text-destructive">×</button>
            </Badge>
          ))}
        </div>
      </div>

      {/* الأدوات */}
      <div className="space-y-2">
        <h4 className="font-bold text-sm grid grid-flow-col auto-cols-max items-center gap-2"><Wrench className="h-4 w-4 text-primary" /> الأدوات المطلوبة</h4>
        <div className="grid grid-cols-[1fr_auto] gap-2">
          <Input value={newTool} onChange={e => setNewTool(e.target.value)} placeholder="إضافة أداة..."
            onKeyDown={e => { if (e.key === "Enter") { e.preventDefault(); if (newTool.trim()) { setTools(prev => [...prev, newTool.trim()]); setNewTool("") } } }} />
          <Button type="button" variant="outline" onClick={() => { if (newTool.trim()) { setTools(prev => [...prev, newTool.trim()]); setNewTool("") } }}><Plus className="h-4 w-4" /></Button>
        </div>
        <div className="grid grid-flow-col auto-cols-max gap-1.5">
          {tools.map((item, i) => (
            <Badge key={i} variant="outline" className="text-xs gap-1">{item}
              <button type="button" onClick={() => setTools(prev => prev.filter((_, idx) => idx !== i))} className="ml-1 text-destructive">×</button>
            </Badge>
          ))}
        </div>
      </div>

      {/* قطع الغيار */}
      <div className="space-y-2">
        <h4 className="font-bold text-sm grid grid-flow-col auto-cols-max items-center gap-2"><Package className="h-4 w-4 text-secondary" /> قطع الغيار</h4>
        <div className="grid grid-cols-[1fr_auto] gap-2">
          <Input value={newSpare} onChange={e => setNewSpare(e.target.value)} placeholder="إضافة قطعة..."
            onKeyDown={e => { if (e.key === "Enter") { e.preventDefault(); if (newSpare.trim()) { setSpares(prev => [...prev, newSpare.trim()]); setNewSpare("") } } }} />
          <Button type="button" variant="outline" onClick={() => { if (newSpare.trim()) { setSpares(prev => [...prev, newSpare.trim()]); setNewSpare("") } }}><Plus className="h-4 w-4" /></Button>
        </div>
        <div className="grid grid-flow-col auto-cols-max gap-1.5">
          {spares.map((item, i) => (
            <Badge key={i} variant="secondary" className="text-xs gap-1">{item}
              <button type="button" onClick={() => setSpares(prev => prev.filter((_, idx) => idx !== i))} className="ml-1 text-destructive">×</button>
            </Badge>
          ))}
        </div>
      </div>

      <div className="grid grid-cols-[1fr_auto] gap-2 pt-2">
        <Button type="submit" className="btn-primary">حفظ التعديلات</Button>
        <Button type="button" variant="outline" onClick={onClose}>إلغاء</Button>
      </div>
    </form>
  )
}
