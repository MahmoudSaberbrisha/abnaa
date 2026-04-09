import { useState, useMemo, useRef, useEffect, useCallback } from "react"
import { Layout } from "@/components/Layout"
import { Card, CardContent, CardHeader, CardTitle } from "@/components/ui/card"
import { Badge } from "@/components/ui/badge"
import { Button } from "@/components/ui/button"
import { Input } from "@/components/ui/input"
import { Label } from "@/components/ui/label"
import { Textarea } from "@/components/ui/textarea"
import { Tabs, TabsContent, TabsList, TabsTrigger } from "@/components/ui/tabs"
import { Table, TableBody, TableCell, TableHead, TableHeader, TableRow } from "@/components/ui/table"
import { Dialog, DialogContent, DialogHeader, DialogTitle } from "@/components/ui/dialog"
import { Select, SelectContent, SelectItem, SelectTrigger, SelectValue } from "@/components/ui/select"
import { Progress } from "@/components/ui/progress"
import { ScrollArea } from "@/components/ui/scroll-area"
import { StatCard } from "@/components/StatCard"
import {
  Zap, Droplets, Fuel, Plus, TrendingDown, TrendingUp, AlertTriangle, Target,
  Lightbulb, Brain, Send, Loader2, Sparkles, BarChart3, Gauge, Calendar,
  CheckCircle2, Clock, ArrowDown, ArrowUp, Minus, Pencil, Eye, Trash2,
  FileText, Award, Leaf, ThermometerSun, DollarSign, PieChart, Download,
  Activity, ShieldAlert
} from "lucide-react"
import { toast } from "@/components/ui/sonner"
import { cn } from "@/lib/utils"
import { motion, AnimatePresence } from "framer-motion"
import { PrintShareButtons, buildInfoGridHTML, buildSignaturesHTML } from "@/components/PrintFormView"
import {
  useEnergyReadings, useAddEnergyReading, useUpdateEnergyReading, useDeleteEnergyReading,
  useEnergyInitiatives, useAddEnergyInitiative, useUpdateEnergyInitiative, useDeleteEnergyInitiative
} from "@/hooks/useFacilitiesData"
import {
  ResponsiveContainer, BarChart, Bar, XAxis, YAxis, CartesianGrid, Tooltip,
  Legend, LineChart, Line, AreaChart, Area, RadarChart, Radar, PolarGrid,
  PolarAngleAxis, PolarRadiusAxis, PieChart as RechartsPie, Pie, Cell
} from "recharts"

// ================== Types ==================
interface Reading {
  id: string
  facility: string
  month: string
  electricity: number
  water: number
  fuel: number
  electricityCost: number
  waterCost: number
  fuelCost: number
  peakDemand?: number
  powerFactor?: number
  notes?: string
}

interface Initiative {
  id: string
  title: string
  description: string
  type: "كهرباء" | "مياه" | "وقود" | "شامل"
  category: "معدات" | "سلوكي" | "تقني" | "هيكلي"
  status: "مخطط" | "قيد الدراسة" | "معتمد" | "قيد التنفيذ" | "مكتمل" | "ملغى"
  priority: "عالية" | "متوسطة" | "منخفضة"
  expectedSaving: number
  actualSaving?: number
  investmentCost: number
  paybackMonths: number
  startDate: string
  endDate?: string
  responsiblePerson: string
  kpis: string[]
  reference?: string
}

interface ResourceTarget {
  resource: "كهرباء" | "مياه" | "وقود"
  baseline: number
  target: number
  unit: string
  year: string
  reductionPercent: number
}

interface Benchmark {
  label: string
  value: number
  unit: string
  best: number
  industry: number
  actual: number
}

interface AnomalyAlert {
  readingId: string
  facility: string
  month: string
  resource: string
  value: number
  average: number
  deviation: number
}

// ================== Data ==================
const unitCosts = { electricity: 0.18, water: 6, fuel: 2.18 }


const defaultTargets: ResourceTarget[] = [
  { resource: "كهرباء", baseline: 45000, target: 38250, unit: "ك.و.س", year: "2026", reductionPercent: 15 },
  { resource: "مياه", baseline: 1200, target: 1020, unit: "م³", year: "2026", reductionPercent: 15 },
  { resource: "وقود", baseline: 3500, target: 2800, unit: "لتر", year: "2026", reductionPercent: 20 },
]

const benchmarks: Benchmark[] = [
  { label: "استهلاك الكهرباء / م²", value: 0, unit: "ك.و.س/م²", best: 80, industry: 150, actual: 130 },
  { label: "استهلاك المياه / شخص", value: 0, unit: "لتر/شخص/يوم", best: 40, industry: 80, actual: 65 },
  { label: "كثافة الطاقة (EUI)", value: 0, unit: "kWh/m²/year", best: 100, industry: 200, actual: 175 },
  { label: "معامل القدرة", value: 0, unit: "", best: 0.95, industry: 0.85, actual: 0.88 },
]

// mockReadings removed — data from DB

const facilities = ["المبنى الرئيسي", "مبنى الإدارة", "المستودعات"]
const COLORS = ["hsl(88, 50%, 53%)", "hsl(45, 95%, 60%)", "hsl(199, 89%, 48%)", "hsl(33, 90%, 58%)", "hsl(0, 84%, 60%)", "hsl(270, 60%, 60%)"]

const statusColor = (s: string) => {
  if (s === "مكتمل") return "bg-success/15 text-success border-success/30"
  if (s === "قيد التنفيذ") return "bg-primary/15 text-primary border-primary/30"
  if (s === "معتمد") return "bg-info/15 text-info border-info/30"
  if (s === "قيد الدراسة") return "bg-warning/15 text-warning border-warning/30"
  if (s === "ملغى") return "bg-destructive/15 text-destructive border-destructive/30"
  return "bg-muted text-muted-foreground"
}

const priorityColor = (p: string) => {
  if (p === "عالية") return "bg-destructive text-destructive-foreground"
  if (p === "متوسطة") return "bg-warning text-warning-foreground"
  return "bg-muted text-muted-foreground"
}

// ================== CSV Export ==================
function exportReadingsCsv(readings: Reading[]) {
  const headers = ["الكود", "المرفق", "الشهر", "كهرباء (ك.و.س)", "مياه (م³)", "وقود (لتر)", "تكلفة الكهرباء", "تكلفة المياه", "تكلفة الوقود", "ذروة الطلب", "معامل القدرة", "ملاحظات"]
  const rows = readings.map(r => [
    r.id, r.facility, r.month, r.electricity, r.water, r.fuel,
    r.electricityCost, r.waterCost, r.fuelCost,
    r.peakDemand ?? "", r.powerFactor ?? "", r.notes ?? ""
  ])
  const bom = "\uFEFF"
  const csv = bom + [headers.join(","), ...rows.map(r => r.map(v => `"${String(v).replace(/"/g, '""')}"`).join(","))].join("\n")
  const blob = new Blob([csv], { type: "text/csv;charset=utf-8;" })
  const url = URL.createObjectURL(blob)
  const a = document.createElement("a")
  a.href = url; a.download = "energy-readings.csv"; a.click()
  URL.revokeObjectURL(url)
}

function exportInitiativesCsv(initiatives: Initiative[]) {
  const headers = ["الكود", "العنوان", "النوع", "التصنيف", "الحالة", "الأولوية", "التوفير المتوقع %", "التوفير الفعلي %", "الاستثمار", "الاسترداد (شهر)", "المسؤول", "البدء", "الانتهاء", "المعيار"]
  const rows = initiatives.map(i => [
    i.id, i.title, i.type, i.category, i.status, i.priority,
    i.expectedSaving, i.actualSaving ?? "", i.investmentCost, i.paybackMonths,
    i.responsiblePerson, i.startDate, i.endDate ?? "", i.reference ?? ""
  ])
  const bom = "\uFEFF"
  const csv = bom + [headers.join(","), ...rows.map(r => r.map(v => `"${String(v).replace(/"/g, '""')}"`).join(","))].join("\n")
  const blob = new Blob([csv], { type: "text/csv;charset=utf-8;" })
  const url = URL.createObjectURL(blob)
  const a = document.createElement("a")
  a.href = url; a.download = "energy-initiatives.csv"; a.click()
  URL.revokeObjectURL(url)
}

// ================== Anomaly Detection ==================
const ANOMALY_THRESHOLD = 0.20 // 20% deviation

function detectAnomalies(readings: Reading[]): AnomalyAlert[] {
  const alerts: AnomalyAlert[] = []
  const facilityGroups = new Map<string, Reading[]>()
  readings.forEach(r => {
    const arr = facilityGroups.get(r.facility) || []
    arr.push(r)
    facilityGroups.set(r.facility, arr)
  })

  facilityGroups.forEach((fReadings, facility) => {
    const sorted = [...fReadings].sort((a, b) => a.month.localeCompare(b.month))
    if (sorted.length < 3) return

    const resources: { key: keyof Reading; label: string }[] = [
      { key: "electricity", label: "كهرباء" },
      { key: "water", label: "مياه" },
      { key: "fuel", label: "وقود" },
    ]

    resources.forEach(({ key, label }) => {
      // Moving average of last 3 readings (excluding current)
      for (let i = 3; i < sorted.length; i++) {
        const prev3 = sorted.slice(i - 3, i)
        const avg = prev3.reduce((s, r) => s + (r[key] as number), 0) / 3
        const current = sorted[i][key] as number
        const deviation = (current - avg) / avg

        if (Math.abs(deviation) >= ANOMALY_THRESHOLD) {
          alerts.push({
            readingId: sorted[i].id,
            facility,
            month: sorted[i].month,
            resource: label,
            value: current,
            average: Math.round(avg),
            deviation: Math.round(deviation * 100),
          })
        }
      }
    })
  })

  return alerts
}


// ================== Seasonal Analysis ==================
function seasonalAnalysis(readings: Reading[]) {
  const months = [...new Set(readings.map(r => r.month))].sort()
  const results: { month: string; electricity: number; prevYearElectricity: number | null; changePercent: number | null }[] = []

  months.forEach(m => {
    const [year, mon] = m.split("-")
    const prevYearMonth = `${parseInt(year) - 1}-${mon}`
    const current = readings.filter(r => r.month === m).reduce((s, r) => s + r.electricity, 0)
    const prevReadings = readings.filter(r => r.month === prevYearMonth)
    const prev = prevReadings.length > 0 ? prevReadings.reduce((s, r) => s + r.electricity, 0) : null

    results.push({
      month: m,
      electricity: current,
      prevYearElectricity: prev,
      changePercent: prev ? Math.round(((current - prev) / prev) * 100) : null,
    })
  })

  return results
}

// ================== Component ==================
export default function EnergyManagement() {
  // DB hooks
  const { data: dbReadings = [], isLoading: readingsLoading } = useEnergyReadings()
  const { data: dbInitiatives = [], isLoading: initiativesLoading } = useEnergyInitiatives()
  const addReadingMut = useAddEnergyReading()
  const updateReadingMut = useUpdateEnergyReading()
  const deleteReadingMut = useDeleteEnergyReading()
  const addInitiativeMut = useAddEnergyInitiative()
  const updateInitiativeMut = useUpdateEnergyInitiative()
  const deleteInitiativeMut = useDeleteEnergyInitiative()

  // Map DB data to local Reading type
  const readings: Reading[] = useMemo(() => dbReadings.map((r: any) => ({
    id: r.id,
    facility: r.building,
    month: r.month || r.reading_date?.slice(0, 7) || "",
    electricity: Number(r.electricity) || 0,
    water: Number(r.water) || 0,
    fuel: Number(r.fuel) || 0,
    electricityCost: Number(r.electricity_cost) || 0,
    waterCost: Number(r.water_cost) || 0,
    fuelCost: Number(r.fuel_cost) || 0,
    peakDemand: r.peak_demand ? Number(r.peak_demand) : undefined,
    powerFactor: r.power_factor ? Number(r.power_factor) : undefined,
    notes: r.notes || undefined,
  })), [dbReadings])

  // Map DB initiatives
  const initiatives: Initiative[] = useMemo(() => dbInitiatives.map((i: any) => ({
    id: i.id,
    title: i.title,
    description: i.description || "",
    type: "شامل" as any,
    category: (i.category || "تقني") as any,
    status: (i.status || "مقترح") as any,
    priority: "متوسطة" as any,
    expectedSaving: Number(i.estimated_savings) || 0,
    actualSaving: i.actual_savings ? Number(i.actual_savings) : undefined,
    investmentCost: Number(i.investment_cost) || 0,
    paybackMonths: i.investment_cost && i.estimated_savings ? Math.ceil(Number(i.investment_cost) / (Number(i.estimated_savings) * 100)) : 0,
    startDate: i.start_date || "",
    endDate: i.end_date || undefined,
    responsiblePerson: i.responsible || "",
    kpis: [],
    reference: i.notes || undefined,
  })), [dbInitiatives])

  const [showAddReading, setShowAddReading] = useState(false)
  const [showAddInitiative, setShowAddInitiative] = useState(false)
  const [selectedInitiative, setSelectedInitiative] = useState<Initiative | null>(null)
  const [activeTab, setActiveTab] = useState("overview")
  const [facilityFilter, setFacilityFilter] = useState("all")
  const [showAI, setShowAI] = useState(false)
  const [aiQuestion, setAiQuestion] = useState("")
  const [aiResponse, setAiResponse] = useState("")
  const [aiLoading, setAiLoading] = useState(false)
  const aiScrollRef = useRef<HTMLDivElement>(null)
  const [editingReading, setEditingReading] = useState<Reading | null>(null)
  const [resourceTargets, setResourceTargets] = useState<ResourceTarget[]>(defaultTargets)
  const [editingTarget, setEditingTarget] = useState<ResourceTarget | null>(null)

  // ===== Calculations =====
  const latestMonth = "2026-02"
  const prevMonth = "2026-01"

  const filtered = useMemo(() => {
    if (facilityFilter === "all") return readings
    return readings.filter(r => r.facility === facilityFilter)
  }, [readings, facilityFilter])

  const totals = useMemo(() => {
    const latest = filtered.filter(r => r.month === latestMonth)
    const prev = filtered.filter(r => r.month === prevMonth)
    const totalE = latest.reduce((s, r) => s + r.electricity, 0)
    const totalW = latest.reduce((s, r) => s + r.water, 0)
    const totalF = latest.reduce((s, r) => s + r.fuel, 0)
    const totalCost = latest.reduce((s, r) => s + r.electricityCost + r.waterCost + r.fuelCost, 0)
    const prevE = prev.reduce((s, r) => s + r.electricity, 0)
    const prevW = prev.reduce((s, r) => s + r.water, 0)
    const prevF = prev.reduce((s, r) => s + r.fuel, 0)
    const prevCost = prev.reduce((s, r) => s + r.electricityCost + r.waterCost + r.fuelCost, 0)

    const eChange = prevE ? ((totalE - prevE) / prevE * 100) : 0
    const wChange = prevW ? ((totalW - prevW) / prevW * 100) : 0
    const fChange = prevF ? ((totalF - prevF) / prevF * 100) : 0
    const costChange = prevCost ? ((totalCost - prevCost) / prevCost * 100) : 0

    const eTarget = resourceTargets[0]
    const wTarget = resourceTargets[1]
    const fTarget = resourceTargets[2]
    const eVsTarget = ((totalE - eTarget.target) / eTarget.target * 100)
    const wVsTarget = ((totalW - wTarget.target) / wTarget.target * 100)
    const fVsTarget = ((totalF - fTarget.target) / fTarget.target * 100)

    const eVsBaseline = ((totalE - eTarget.baseline) / eTarget.baseline * 100)
    const wVsBaseline = ((totalW - wTarget.baseline) / wTarget.baseline * 100)
    const fVsBaseline = ((totalF - fTarget.baseline) / fTarget.baseline * 100)

    const completedSavings = initiatives
      .filter(i => i.status === "مكتمل" && i.actualSaving)
      .reduce((s, i) => s + (i.actualSaving || 0), 0)

    return {
      totalE, totalW, totalF, totalCost,
      eChange, wChange, fChange, costChange,
      eVsTarget, wVsTarget, fVsTarget,
      eVsBaseline, wVsBaseline, fVsBaseline,
      completedSavings,
      avgPowerFactor: latest.filter(r => r.powerFactor).length > 0
        ? (latest.reduce((s, r) => s + (r.powerFactor || 0), 0) / latest.filter(r => r.powerFactor).length).toFixed(2)
        : "—",
    }
  }, [filtered, initiatives])

  const trendChartData = useMemo(() => {
    const months = [...new Set(filtered.map(r => r.month))].sort()
    return months.map(m => {
      const mr = filtered.filter(r => r.month === m)
      return {
        month: m.slice(5),
        كهرباء: mr.reduce((s, r) => s + r.electricity, 0),
        مياه: mr.reduce((s, r) => s + r.water, 0) * 10,
        وقود: mr.reduce((s, r) => s + r.fuel, 0),
        التكلفة: mr.reduce((s, r) => s + r.electricityCost + r.waterCost + r.fuelCost, 0),
      }
    })
  }, [filtered])

  const costBreakdown = useMemo(() => {
    const latest = filtered.filter(r => r.month === latestMonth)
    return [
      { name: "كهرباء", value: latest.reduce((s, r) => s + r.electricityCost, 0), color: "hsl(45, 95%, 60%)" },
      { name: "مياه", value: latest.reduce((s, r) => s + r.waterCost, 0), color: "hsl(199, 89%, 48%)" },
      { name: "وقود", value: latest.reduce((s, r) => s + r.fuelCost, 0), color: "hsl(33, 90%, 58%)" },
    ]
  }, [filtered])

  const facilityComparison = useMemo(() => {
    const latest = readings.filter(r => r.month === latestMonth)
    return facilities.map(f => {
      const fr = latest.filter(r => r.facility === f)
      return {
        name: f.replace("المبنى الرئيسي", "الرئيسي").replace("مبنى الإدارة", "الإدارة"),
        كهرباء: fr.reduce((s, r) => s + r.electricity, 0),
        مياه: fr.reduce((s, r) => s + r.water, 0),
        وقود: fr.reduce((s, r) => s + r.fuel, 0),
      }
    })
  }, [readings])

  const initiativeStats = useMemo(() => ({
    total: initiatives.length,
    completed: initiatives.filter(i => i.status === "مكتمل").length,
    inProgress: initiatives.filter(i => i.status === "قيد التنفيذ").length,
    planned: initiatives.filter(i => i.status === "مخطط" || i.status === "معتمد" || i.status === "قيد الدراسة").length,
    totalInvestment: initiatives.reduce((s, i) => s + i.investmentCost, 0),
    avgPayback: Math.round(initiatives.reduce((s, i) => s + i.paybackMonths, 0) / initiatives.length),
  }), [initiatives])

  const radarData = useMemo(() => [
    { subject: "كهرباء", target: 100 - resourceTargets[0].reductionPercent, actual: 100 + totals.eVsBaseline },
    { subject: "مياه", target: 100 - resourceTargets[1].reductionPercent, actual: 100 + totals.wVsBaseline },
    { subject: "وقود", target: 100 - resourceTargets[2].reductionPercent, actual: 100 + totals.fVsBaseline },
    { subject: "معامل القدرة", target: 95, actual: parseFloat(String(totals.avgPowerFactor)) * 100 || 85 },
    { subject: "المبادرات", target: 100, actual: Math.round(initiativeStats.completed / initiativeStats.total * 100) },
  ], [totals, initiativeStats])

  // ===== Anomaly Detection =====
  const anomalies = useMemo(() => detectAnomalies(filtered), [filtered])


  // ===== Dynamic Benchmarks =====
  const dynamicBenchmarks = useMemo(() => {
    const latest = filtered.filter(r => r.month === latestMonth)
    const totalE = latest.reduce((s, r) => s + r.electricity, 0)
    const totalW = latest.reduce((s, r) => s + r.water, 0)
    const areaM2 = 5000 // estimated building area
    const people = 200 // estimated occupants

    return benchmarks.map(b => {
      let actual = b.actual
      if (b.label.includes("الكهرباء / م²")) actual = Math.round(totalE / areaM2)
      else if (b.label.includes("المياه / شخص")) actual = Math.round((totalW * 1000) / (people * 30)) // daily
      else if (b.label.includes("كثافة الطاقة")) actual = Math.round((totalE * 12) / areaM2)
      else if (b.label.includes("معامل القدرة")) actual = parseFloat(String(totals.avgPowerFactor)) || 0.88
      return { ...b, actual }
    })
  }, [filtered, totals])

  const changeIcon = (val: number) => {
    if (val <= -1) return <ArrowDown className="h-3.5 w-3.5 text-success" />
    if (val >= 1) return <ArrowUp className="h-3.5 w-3.5 text-destructive" />
    return <Minus className="h-3.5 w-3.5 text-muted-foreground" />
  }

  // ===== AI =====
  const handleAIAnalysis = async (question: string) => {
    if (!question.trim()) return
    setAiLoading(true)
    setAiResponse("")
    setShowAI(true)

    try {
      const resp = await fetch(
        `${import.meta.env.VITE_SUPABASE_URL}/functions/v1/energy-ai`,
        {
          method: "POST",
          headers: {
            "Content-Type": "application/json",
            Authorization: `Bearer ${import.meta.env.VITE_SUPABASE_PUBLISHABLE_KEY}`,
          },
          body: JSON.stringify({
            readings: filtered.slice(-10),
            initiatives: initiatives.map(i => ({ title: i.title, type: i.type, status: i.status, expectedSaving: i.expectedSaving, actualSaving: i.actualSaving })),
            targets: resourceTargets,
            question,
          }),
        }
      )

      if (!resp.ok) {
        const errData = await resp.json().catch(() => ({ error: "خطأ غير متوقع" }))
        if (resp.status === 429) { toast.error("تم تجاوز حد الطلبات، حاول لاحقاً"); return }
        if (resp.status === 402) { toast.error("يرجى إضافة رصيد لاستخدام الذكاء الاصطناعي"); return }
        throw new Error(errData.error || `HTTP ${resp.status}`)
      }

      if (!resp.body) throw new Error("لا يوجد استجابة")

      const reader = resp.body.getReader()
      const decoder = new TextDecoder()
      let textBuffer = ""
      let content = ""

      while (true) {
        const { done, value } = await reader.read()
        if (done) break
        textBuffer += decoder.decode(value, { stream: true })

        let idx: number
        while ((idx = textBuffer.indexOf("\n")) !== -1) {
          let line = textBuffer.slice(0, idx)
          textBuffer = textBuffer.slice(idx + 1)
          if (line.endsWith("\r")) line = line.slice(0, -1)
          if (line.startsWith(":") || line.trim() === "") continue
          if (!line.startsWith("data: ")) continue
          const jsonStr = line.slice(6).trim()
          if (jsonStr === "[DONE]") break
          try {
            const parsed = JSON.parse(jsonStr)
            const delta = parsed.choices?.[0]?.delta?.content
            if (delta) {
              content += delta
              setAiResponse(content)
            }
          } catch {
            textBuffer = line + "\n" + textBuffer
            break
          }
        }
      }
    } catch (e: any) {
      console.error("Energy AI error:", e)
      toast.error(e.message || "حدث خطأ في التحليل الذكي")
      if (!aiResponse) setAiResponse("⚠️ " + (e.message || "حدث خطأ، حاول مرة أخرى"))
    } finally {
      setAiLoading(false)
    }
  }

  useEffect(() => {
    if (aiScrollRef.current) aiScrollRef.current.scrollTop = aiScrollRef.current.scrollHeight
  }, [aiResponse])

  const quickAIQuestions = [
    "حلل أنماط استهلاك الكهرباء واقترح فرص التحسين",
    "ما هي أولويات مبادرات الترشيد للربع القادم؟",
    "قارن أداء المرافق الثلاثة واقترح أهداف محسنة",
    "قدم تقرير ملخص عن كفاءة الإنفاق على الموارد",
  ]

  // ===== CRUD Handlers =====
  const handleAddReading = (e: React.FormEvent) => {
    e.preventDefault()
    const fd = new FormData(e.currentTarget as HTMLFormElement)
    const elec = parseInt(fd.get("electricity") as string) || 0
    const wat = parseInt(fd.get("water") as string) || 0
    const fu = parseInt(fd.get("fuel") as string) || 0
    const dbRecord = {
      building: fd.get("facility") as string,
      month: fd.get("month") as string,
      reading_date: (fd.get("month") as string) + "-01",
      electricity: elec, water: wat, fuel: fu,
      electricity_cost: elec * unitCosts.electricity,
      water_cost: wat * unitCosts.water,
      fuel_cost: fu * unitCosts.fuel,
      peak_demand: parseInt(fd.get("peakDemand") as string) || null,
      power_factor: parseFloat(fd.get("powerFactor") as string) || null,
      notes: (fd.get("notes") as string) || null,
    }
    addReadingMut.mutate(dbRecord)
    setShowAddReading(false)
  }

  const handleEditReading = (e: React.FormEvent) => {
    e.preventDefault()
    if (!editingReading) return
    const fd = new FormData(e.currentTarget as HTMLFormElement)
    const elec = parseInt(fd.get("electricity") as string) || 0
    const wat = parseInt(fd.get("water") as string) || 0
    const fu = parseInt(fd.get("fuel") as string) || 0
    updateReadingMut.mutate({
      id: editingReading.id,
      building: fd.get("facility") as string,
      month: fd.get("month") as string,
      reading_date: (fd.get("month") as string) + "-01",
      electricity: elec, water: wat, fuel: fu,
      electricity_cost: elec * unitCosts.electricity,
      water_cost: wat * unitCosts.water,
      fuel_cost: fu * unitCosts.fuel,
      peak_demand: parseInt(fd.get("peakDemand") as string) || null,
      power_factor: parseFloat(fd.get("powerFactor") as string) || null,
      notes: (fd.get("notes") as string) || null,
    })
    setEditingReading(null)
  }

  const handleDeleteReading = (id: string) => {
    deleteReadingMut.mutate(id)
  }

  const handleAddInitiative = (e: React.FormEvent) => {
    e.preventDefault()
    const fd = new FormData(e.currentTarget as HTMLFormElement)
    addInitiativeMut.mutate({
      title: fd.get("title") as string,
      description: fd.get("description") as string || "",
      category: fd.get("category") as string || "تقني",
      status: "مقترح",
      estimated_savings: parseInt(fd.get("saving") as string) || 0,
      investment_cost: parseInt(fd.get("investmentCost") as string) || 0,
      start_date: fd.get("startDate") as string || null,
      responsible: fd.get("responsiblePerson") as string || "",
      notes: (fd.get("reference") as string) || null,
    })
    setShowAddInitiative(false)
  }

  const updateInitiativeStatus = (id: string, newStatus: Initiative["status"]) => {
    updateInitiativeMut.mutate({
      id,
      status: newStatus,
      ...(newStatus === "مكتمل" ? { end_date: new Date().toISOString().split("T")[0] } : {})
    })
    toast.success(`تم تحديث حالة المبادرة إلى "${newStatus}"`)
  }

  return (
    <Layout title="ترشيد استهلاك الموارد" subtitle="تتبع الكهرباء والمياه والوقود — الأهداف والمقارنة المعيارية ومبادرات التحسين">
      <div className="space-y-6">

        {/* فلتر المرفق */}
        <div className="flex items-center gap-3 flex-wrap">
          <Select value={facilityFilter} onValueChange={setFacilityFilter}>
            <SelectTrigger className="w-[200px]"><SelectValue placeholder="جميع المرافق" /></SelectTrigger>
            <SelectContent>
              <SelectItem value="all">جميع المرافق</SelectItem>
              {facilities.map(f => <SelectItem key={f} value={f}>{f}</SelectItem>)}
            </SelectContent>
          </Select>
          <Button variant="outline" className="gap-2 mr-auto" onClick={() => setShowAI(true)}>
            <Brain className="h-4 w-4 text-primary" /> تحليل ذكي بالذكاء الاصطناعي
          </Button>
        </div>

        {/* بطاقات الإحصائيات */}
        <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-5 gap-4">
          <StatCard title="الكهرباء (ك.و.س)" value={totals.totalE.toLocaleString()} icon={Zap} variant="yellow"
            trend={{ value: `${totals.eChange >= 0 ? "+" : ""}${totals.eChange.toFixed(1)}% عن الشهر السابق`, isPositive: totals.eChange <= 0 }} />
          <StatCard title="المياه (م³)" value={totals.totalW.toLocaleString()} icon={Droplets} variant="blue"
            trend={{ value: `${totals.wChange >= 0 ? "+" : ""}${totals.wChange.toFixed(1)}% عن الشهر السابق`, isPositive: totals.wChange <= 0 }} />
          <StatCard title="الوقود (لتر)" value={totals.totalF.toLocaleString()} icon={Fuel} variant="peach"
            trend={{ value: `${totals.fChange >= 0 ? "+" : ""}${totals.fChange.toFixed(1)}% عن الشهر السابق`, isPositive: totals.fChange <= 0 }} />
          <StatCard title="التكلفة الإجمالية" value={`${totals.totalCost.toLocaleString()} ر.س`} icon={DollarSign} variant="green"
            trend={{ value: `${totals.costChange >= 0 ? "+" : ""}${totals.costChange.toFixed(1)}%`, isPositive: totals.costChange <= 0 }} />
          <StatCard title="معامل القدرة" value={totals.avgPowerFactor} icon={Gauge} variant="green" />
        </div>

        {/* تنبيهات الشذوذ */}
        {anomalies.length > 0 && (
          <Card className="border-warning/50 bg-warning/5">
            <CardContent className="p-4">
              <div className="flex items-center gap-2 mb-2">
                <ShieldAlert className="h-5 w-5 text-warning shrink-0" />
                <span className="font-bold text-sm text-warning">🔍 كشف شذوذ في الاستهلاك ({anomalies.length} تنبيه)</span>
              </div>
              <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-3 gap-2">
                {anomalies.slice(0, 6).map((a, i) => (
                  <div key={i} className="text-xs p-2 rounded-lg bg-background border flex items-center gap-2">
                    <Activity className="h-3.5 w-3.5 text-warning shrink-0" />
                    <div>
                      <span className="font-medium">{a.facility}</span> — {a.resource} ({a.month})
                      <br />
                      <span className={cn("font-bold", a.deviation > 0 ? "text-destructive" : "text-success")}>
                        {a.deviation > 0 ? "↑" : "↓"}{Math.abs(a.deviation)}%
                      </span>
                      {" "}عن المتوسط ({a.average.toLocaleString()} → {a.value.toLocaleString()})
                    </div>
                  </div>
                ))}
              </div>
            </CardContent>
          </Card>
        )}

        {/* تنبيهات الأهداف */}
        {(totals.eVsTarget > 10 || totals.wVsTarget > 10 || totals.fVsTarget > 10) && (
          <Card className="border-destructive/50 bg-destructive/5">
            <CardContent className="p-4 flex items-center gap-3">
              <AlertTriangle className="h-5 w-5 text-destructive shrink-0" />
              <div className="text-sm">
                <p className="font-bold text-destructive">⚠️ انحراف كبير عن الأهداف المحددة</p>
                <div className="flex gap-4 mt-1 text-xs text-muted-foreground">
                  {totals.eVsTarget > 10 && <span>كهرباء: +{totals.eVsTarget.toFixed(0)}% فوق الهدف</span>}
                  {totals.wVsTarget > 10 && <span>مياه: +{totals.wVsTarget.toFixed(0)}% فوق الهدف</span>}
                  {totals.fVsTarget > 10 && <span>وقود: +{totals.fVsTarget.toFixed(0)}% فوق الهدف</span>}
                </div>
              </div>
            </CardContent>
          </Card>
        )}

        <Tabs value={activeTab} onValueChange={setActiveTab} dir="rtl">
          <TabsList className="bg-muted/50 p-1 rounded-xl flex-wrap">
            <TabsTrigger value="overview" className="data-[state=active]:bg-primary data-[state=active]:text-primary-foreground rounded-lg px-4 text-xs">نظرة عامة</TabsTrigger>
            <TabsTrigger value="targets" className="data-[state=active]:bg-primary data-[state=active]:text-primary-foreground rounded-lg px-4 text-xs">الأهداف والمعايير</TabsTrigger>
            <TabsTrigger value="readings" className="data-[state=active]:bg-primary data-[state=active]:text-primary-foreground rounded-lg px-4 text-xs">القراءات</TabsTrigger>
            <TabsTrigger value="initiatives" className="data-[state=active]:bg-primary data-[state=active]:text-primary-foreground rounded-lg px-4 text-xs">مبادرات التحسين</TabsTrigger>
            <TabsTrigger value="ai" className="data-[state=active]:bg-primary data-[state=active]:text-primary-foreground rounded-lg px-4 text-xs gap-1">
              <Sparkles className="h-3.5 w-3.5" /> تحليل ذكي
            </TabsTrigger>
          </TabsList>

          {/* ===== نظرة عامة ===== */}
          <TabsContent value="overview" className="space-y-6">
            <div className="grid grid-cols-1 lg:grid-cols-2 gap-6">
              <Card className="shadow-elegant">
                <CardHeader><CardTitle className="text-base flex items-center gap-2"><BarChart3 className="h-5 w-5 text-primary" /> اتجاه الاستهلاك الشهري</CardTitle></CardHeader>
                <CardContent>
                  <div className="h-[280px]">
                    <ResponsiveContainer width="100%" height="100%">
                      <AreaChart data={trendChartData}>
                        <CartesianGrid strokeDasharray="3 3" />
                        <XAxis dataKey="month" tick={{ fontSize: 11 }} />
                        <YAxis tick={{ fontSize: 11 }} />
                        <Tooltip />
                        <Legend />
                        <Area type="monotone" dataKey="كهرباء" stroke="hsl(45, 95%, 60%)" fill="hsl(45, 95%, 60%)" fillOpacity={0.15} strokeWidth={2} />
                        <Area type="monotone" dataKey="وقود" stroke="hsl(33, 90%, 58%)" fill="hsl(33, 90%, 58%)" fillOpacity={0.15} strokeWidth={2} />
                      </AreaChart>
                    </ResponsiveContainer>
                  </div>
                </CardContent>
              </Card>

              <Card className="shadow-elegant">
                <CardHeader><CardTitle className="text-base flex items-center gap-2"><PieChart className="h-5 w-5 text-secondary" /> توزيع التكلفة</CardTitle></CardHeader>
                <CardContent>
                  <div className="h-[280px]">
                    <ResponsiveContainer width="100%" height="100%">
                      <RechartsPie>
                        <Pie data={costBreakdown} cx="50%" cy="50%" innerRadius={60} outerRadius={95} dataKey="value"
                          label={({ name, percent }) => `${name} (${(percent * 100).toFixed(0)}%)`}>
                          {costBreakdown.map((e, i) => <Cell key={i} fill={e.color} />)}
                        </Pie>
                        <Tooltip formatter={(v: number) => `${v.toLocaleString()} ر.س`} />
                      </RechartsPie>
                    </ResponsiveContainer>
                  </div>
                </CardContent>
              </Card>
            </div>

            <div className="grid grid-cols-1 lg:grid-cols-2 gap-6">
              <Card className="shadow-elegant">
                <CardHeader><CardTitle className="text-base">مقارنة المرافق</CardTitle></CardHeader>
                <CardContent>
                  <div className="h-[250px]">
                    <ResponsiveContainer width="100%" height="100%">
                      <BarChart data={facilityComparison} layout="vertical">
                        <CartesianGrid strokeDasharray="3 3" />
                        <XAxis type="number" tick={{ fontSize: 11 }} />
                        <YAxis type="category" dataKey="name" width={60} tick={{ fontSize: 11 }} />
                        <Tooltip />
                        <Legend />
                        <Bar dataKey="كهرباء" fill="hsl(45, 95%, 60%)" radius={[0, 4, 4, 0]} />
                        <Bar dataKey="مياه" fill="hsl(199, 89%, 48%)" radius={[0, 4, 4, 0]} />
                        <Bar dataKey="وقود" fill="hsl(33, 90%, 58%)" radius={[0, 4, 4, 0]} />
                      </BarChart>
                    </ResponsiveContainer>
                  </div>
                </CardContent>
              </Card>

              <Card className="shadow-elegant">
                <CardHeader><CardTitle className="text-base flex items-center gap-2"><Target className="h-5 w-5 text-primary" /> رادار الأداء مقابل الأهداف</CardTitle></CardHeader>
                <CardContent>
                  <div className="h-[250px]">
                    <ResponsiveContainer width="100%" height="100%">
                      <RadarChart data={radarData}>
                        <PolarGrid />
                        <PolarAngleAxis dataKey="subject" tick={{ fontSize: 11 }} />
                        <PolarRadiusAxis domain={[0, 120]} tick={{ fontSize: 9 }} />
                        <Radar name="الهدف" dataKey="target" stroke="hsl(88, 50%, 53%)" fill="hsl(88, 50%, 53%)" fillOpacity={0.15} />
                        <Radar name="الفعلي" dataKey="actual" stroke="hsl(33, 90%, 58%)" fill="hsl(33, 90%, 58%)" fillOpacity={0.2} />
                        <Legend />
                        <Tooltip />
                      </RadarChart>
                    </ResponsiveContainer>
                  </div>
                </CardContent>
              </Card>
            </div>

            {/* ملخص اتجاه التكلفة */}
            <Card className="shadow-elegant">
              <CardHeader><CardTitle className="text-base">اتجاه التكلفة الإجمالية</CardTitle></CardHeader>
              <CardContent>
                <div className="h-[220px]">
                  <ResponsiveContainer width="100%" height="100%">
                    <LineChart data={trendChartData}>
                      <CartesianGrid strokeDasharray="3 3" />
                      <XAxis dataKey="month" tick={{ fontSize: 11 }} />
                      <YAxis tick={{ fontSize: 11 }} />
                      <Tooltip formatter={(v: number) => `${v.toLocaleString()} ر.س`} />
                      <Line type="monotone" dataKey="التكلفة" stroke="hsl(88, 50%, 53%)" strokeWidth={3} dot={{ r: 5 }} />
                    </LineChart>
                  </ResponsiveContainer>
                </div>
              </CardContent>
            </Card>
          </TabsContent>

          {/* ===== الأهداف والمقارنة المعيارية ===== */}
          <TabsContent value="targets" className="space-y-6">
            <Card className="shadow-elegant">
              <CardHeader>
                <CardTitle className="text-base flex items-center gap-2">
                  <Target className="h-5 w-5 text-primary" /> أهداف الترشيد {resourceTargets[0].year}
                </CardTitle>
              </CardHeader>
              <CardContent className="space-y-5">
                {resourceTargets.map(t => {
                  const actual = t.resource === "كهرباء" ? totals.totalE : t.resource === "مياه" ? totals.totalW : totals.totalF
                  const pct = Math.min((1 - (actual - t.target) / (t.baseline - t.target)) * 100, 100)
                  const achieved = actual <= t.target
                  return (
                    <div key={t.resource} className="p-4 rounded-xl border space-y-3">
                      <div className="flex items-center justify-between">
                        <div className="flex items-center gap-2">
                          {t.resource === "كهرباء" && <Zap className="h-5 w-5 text-warning" />}
                          {t.resource === "مياه" && <Droplets className="h-5 w-5 text-info" />}
                          {t.resource === "وقود" && <Fuel className="h-5 w-5 text-secondary" />}
                          <span className="font-bold">{t.resource}</span>
                        </div>
                        <div className="flex items-center gap-2">
                          <Badge variant={achieved ? "default" : "secondary"}>
                            {achieved ? "✓ محقق" : `${Math.max(pct, 0).toFixed(0)}% نحو الهدف`}
                          </Badge>
                          <Button variant="ghost" size="icon" className="h-7 w-7" onClick={() => setEditingTarget(t)}>
                            <Pencil className="h-3.5 w-3.5" />
                          </Button>
                        </div>
                      </div>
                      <div className="grid grid-cols-3 gap-4 text-center text-xs">
                        <div><p className="text-muted-foreground">خط الأساس</p><p className="font-bold text-lg">{t.baseline.toLocaleString()}</p><p className="text-muted-foreground">{t.unit}</p></div>
                        <div><p className="text-muted-foreground">الهدف ({t.reductionPercent}% خفض)</p><p className="font-bold text-lg text-primary">{t.target.toLocaleString()}</p><p className="text-muted-foreground">{t.unit}</p></div>
                        <div><p className="text-muted-foreground">الفعلي (آخر شهر)</p><p className={cn("font-bold text-lg", achieved ? "text-success" : "text-destructive")}>{actual.toLocaleString()}</p><p className="text-muted-foreground">{t.unit}</p></div>
                      </div>
                      <Progress value={Math.max(pct, 0)} className="h-2.5" />
                    </div>
                  )
                })}
              </CardContent>
            </Card>

            <Card className="shadow-elegant">
              <CardHeader><CardTitle className="text-base flex items-center gap-2"><Award className="h-5 w-5 text-secondary" /> المقارنة المعيارية الديناميكية (Benchmarking)</CardTitle></CardHeader>
              <CardContent>
                <Table>
                  <TableHeader>
                    <TableRow className="bg-muted/50">
                      <TableHead className="text-right font-bold">المؤشر</TableHead>
                      <TableHead className="text-right font-bold">أفضل ممارسة</TableHead>
                      <TableHead className="text-right font-bold">معدل الصناعة</TableHead>
                      <TableHead className="text-right font-bold">الفعلي (محسوب)</TableHead>
                      <TableHead className="text-right font-bold">الحالة</TableHead>
                    </TableRow>
                  </TableHeader>
                  <TableBody>
                    {dynamicBenchmarks.map(b => {
                      const good = b.actual <= b.industry
                      const excellent = b.actual <= b.best * 1.1
                      return (
                        <TableRow key={b.label}>
                          <TableCell className="font-medium text-sm">{b.label}</TableCell>
                          <TableCell className="text-xs text-success font-medium">{b.best} {b.unit}</TableCell>
                          <TableCell className="text-xs text-muted-foreground">{b.industry} {b.unit}</TableCell>
                          <TableCell className="font-bold">{typeof b.actual === 'number' ? b.actual.toLocaleString() : b.actual} {b.unit}</TableCell>
                          <TableCell>
                            <Badge variant={excellent ? "default" : good ? "secondary" : "destructive"}>
                              {excellent ? "✓ ممتاز" : good ? "جيد" : "⚠ يحتاج تحسين"}
                            </Badge>
                          </TableCell>
                        </TableRow>
                      )
                    })}
                  </TableBody>
                </Table>
              </CardContent>
            </Card>
          </TabsContent>

          {/* ===== القراءات ===== */}
          <TabsContent value="readings" className="space-y-4">
            <div className="flex justify-between items-center flex-wrap gap-2">
              <div className="flex gap-2">
                <Button className="btn-primary" onClick={() => setShowAddReading(true)}>
                  <Plus className="h-4 w-4 ml-1" /> إضافة قراءة
                </Button>
                <Button variant="outline" size="sm" onClick={() => exportReadingsCsv(filtered)}>
                  <Download className="h-4 w-4 ml-1" /> تصدير CSV
                </Button>
              </div>
              <span className="text-xs text-muted-foreground">{filtered.length} قراءة</span>
            </div>
            <Card className="shadow-elegant">
              <CardContent className="p-0">
                <Table>
                  <TableHeader>
                    <TableRow className="bg-muted/50">
                      <TableHead className="text-right">المرفق</TableHead>
                      <TableHead className="text-right">الشهر</TableHead>
                      <TableHead className="text-right">كهرباء</TableHead>
                      <TableHead className="text-right">مياه</TableHead>
                      <TableHead className="text-right">وقود</TableHead>
                      <TableHead className="text-right">ذروة الطلب</TableHead>
                      <TableHead className="text-right">معامل القدرة</TableHead>
                      <TableHead className="text-right">التكلفة</TableHead>
                      <TableHead className="text-right w-[80px]">إجراءات</TableHead>
                    </TableRow>
                  </TableHeader>
                  <TableBody>
                    {filtered.sort((a, b) => b.month.localeCompare(a.month)).map(r => {
                      const hasAnomaly = anomalies.some(a => a.readingId === r.id)
                      return (
                        <TableRow key={r.id} className={hasAnomaly ? "bg-warning/5" : ""}>
                          <TableCell className="font-medium text-sm">
                            {r.facility}
                            {hasAnomaly && <Activity className="h-3 w-3 text-warning inline mr-1" />}
                          </TableCell>
                          <TableCell className="font-mono text-xs">{r.month}</TableCell>
                          <TableCell>{r.electricity.toLocaleString()}</TableCell>
                          <TableCell>{r.water.toLocaleString()}</TableCell>
                          <TableCell>{r.fuel.toLocaleString()}</TableCell>
                          <TableCell className="text-xs">{r.peakDemand ? `${r.peakDemand} kW` : "—"}</TableCell>
                          <TableCell className="text-xs">{r.powerFactor || "—"}</TableCell>
                          <TableCell className="font-bold text-sm">{(r.electricityCost + r.waterCost + r.fuelCost).toLocaleString()} ر.س</TableCell>
                          <TableCell>
                            <div className="flex gap-1">
                              <Button variant="ghost" size="icon" className="h-7 w-7" onClick={() => setEditingReading(r)}>
                                <Pencil className="h-3.5 w-3.5" />
                              </Button>
                              <Button variant="ghost" size="icon" className="h-7 w-7 text-destructive hover:text-destructive" onClick={() => handleDeleteReading(r.id)}>
                                <Trash2 className="h-3.5 w-3.5" />
                              </Button>
                            </div>
                          </TableCell>
                        </TableRow>
                      )
                    })}
                  </TableBody>
                </Table>
              </CardContent>
            </Card>
          </TabsContent>

          {/* ===== مبادرات التحسين ===== */}
          <TabsContent value="initiatives" className="space-y-4">
            <div className="flex justify-between items-center flex-wrap gap-3">
              <div className="flex gap-2">
                <Button className="btn-primary" onClick={() => setShowAddInitiative(true)}>
                  <Lightbulb className="h-4 w-4 ml-1" /> إضافة مبادرة
                </Button>
                <Button variant="outline" size="sm" onClick={() => exportInitiativesCsv(initiatives)}>
                  <Download className="h-4 w-4 ml-1" /> تصدير CSV
                </Button>
              </div>
              <div className="flex gap-2 text-xs">
                <Badge variant="outline">{initiativeStats.total} مبادرة</Badge>
                <Badge className="bg-success/15 text-success border-success/30">{initiativeStats.completed} مكتمل</Badge>
                <Badge className="bg-primary/15 text-primary border-primary/30">{initiativeStats.inProgress} قيد التنفيذ</Badge>
                <Badge variant="secondary">{initiativeStats.planned} مخطط</Badge>
              </div>
            </div>

            {/* ملخص مالي */}
            <div className="grid grid-cols-1 sm:grid-cols-3 gap-4">
              <Card className="p-4 text-center space-y-1">
                <DollarSign className="h-6 w-6 mx-auto text-primary" />
                <p className="text-2xl font-bold">{initiativeStats.totalInvestment.toLocaleString()}</p>
                <p className="text-xs text-muted-foreground">إجمالي الاستثمار (ر.س)</p>
              </Card>
              <Card className="p-4 text-center space-y-1">
                <TrendingDown className="h-6 w-6 mx-auto text-success" />
                <p className="text-2xl font-bold">{totals.completedSavings}%</p>
                <p className="text-xs text-muted-foreground">التوفير الفعلي المحقق</p>
              </Card>
              <Card className="p-4 text-center space-y-1">
                <Clock className="h-6 w-6 mx-auto text-info" />
                <p className="text-2xl font-bold">{initiativeStats.avgPayback}</p>
                <p className="text-xs text-muted-foreground">متوسط فترة الاسترداد (شهر)</p>
              </Card>
            </div>

            <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
              {initiatives.map((ini, i) => (
                <motion.div key={ini.id} initial={{ opacity: 0, y: 15 }} animate={{ opacity: 1, y: 0 }} transition={{ delay: i * 0.03 }}>
                  <Card className="shadow-elegant h-full hover:shadow-lg transition-shadow">
                    <CardContent className="p-5 space-y-3">
                      <div className="flex items-start justify-between gap-2">
                        <div className="flex items-center gap-2 flex-wrap">
                          <Badge className={statusColor(ini.status)}>{ini.status}</Badge>
                          <Badge className={priorityColor(ini.priority)}>{ini.priority}</Badge>
                        </div>
                        <h3 className="font-bold text-sm text-right flex-1">{ini.title}</h3>
                      </div>
                      {ini.description && <p className="text-xs text-muted-foreground leading-relaxed">{ini.description}</p>}
                      <div className="grid grid-cols-2 gap-2 text-xs text-muted-foreground">
                        <p>النوع: <Badge variant="outline" className="text-[10px]">{ini.type}</Badge></p>
                        <p>التصنيف: <Badge variant="outline" className="text-[10px]">{ini.category}</Badge></p>
                        <p>التوفير المتوقع: <strong className="text-foreground">{ini.expectedSaving}%</strong></p>
                        {ini.actualSaving !== undefined && (
                          <p>الفعلي: <strong className={cn(ini.actualSaving >= ini.expectedSaving ? "text-success" : "text-warning")}>{ini.actualSaving}%</strong></p>
                        )}
                        <p>الاستثمار: <strong className="text-foreground">{ini.investmentCost.toLocaleString()} ر.س</strong></p>
                        <p>الاسترداد: <strong className="text-foreground">{ini.paybackMonths} شهر</strong></p>
                        <p>المسؤول: {ini.responsiblePerson}</p>
                        <p>البدء: {ini.startDate}</p>
                      </div>
                      {ini.reference && (
                        <p className="text-[10px] text-muted-foreground flex items-center gap-1">
                          <Award className="h-3 w-3" /> {ini.reference}
                        </p>
                      )}
                      {ini.kpis.length > 0 && (
                        <div className="flex gap-1 flex-wrap">
                          {ini.kpis.map((k, ki) => (
                            <Badge key={ki} variant="outline" className="text-[10px]">{k}</Badge>
                          ))}
                        </div>
                      )}
                      <div className="flex gap-2 pt-1">
                        <Button variant="ghost" size="sm" className="text-xs h-7" onClick={() => setSelectedInitiative(ini)}>
                          <Eye className="h-3 w-3 ml-1" /> التفاصيل
                        </Button>
                        {ini.status === "مخطط" && (
                          <Button variant="outline" size="sm" className="text-xs h-7" onClick={() => updateInitiativeStatus(ini.id, "معتمد")}>
                            اعتماد
                          </Button>
                        )}
                        {ini.status === "معتمد" && (
                          <Button variant="outline" size="sm" className="text-xs h-7" onClick={() => updateInitiativeStatus(ini.id, "قيد التنفيذ")}>
                            بدء التنفيذ
                          </Button>
                        )}
                        {ini.status === "قيد التنفيذ" && (
                          <Button variant="outline" size="sm" className="text-xs h-7 text-success" onClick={() => updateInitiativeStatus(ini.id, "مكتمل")}>
                            <CheckCircle2 className="h-3 w-3 ml-1" /> إتمام
                          </Button>
                        )}
                      </div>
                    </CardContent>
                  </Card>
                </motion.div>
              ))}
            </div>
          </TabsContent>

          {/* ===== تحليل ذكي ===== */}
          <TabsContent value="ai" className="space-y-4">
            <Card className="shadow-elegant border-primary/20">
              <CardHeader>
                <CardTitle className="text-base flex items-center gap-2">
                  <Brain className="h-5 w-5 text-primary" />
                  تحليل ذكي لكفاءة الإنفاق والموارد
                </CardTitle>
              </CardHeader>
              <CardContent className="space-y-4">
                <p className="text-sm text-muted-foreground">
                  يقوم الذكاء الاصطناعي بتحليل بيانات الاستهلاك ومقارنتها بالأهداف والمعايير الدولية (ISO 50001, ASHRAE, LEED) لتقديم توصيات عملية.
                </p>

                <div className="grid grid-cols-1 sm:grid-cols-2 gap-2">
                  {quickAIQuestions.map((q, i) => (
                    <Button key={i} variant="outline" size="sm" className="text-xs justify-start h-auto py-2 text-right leading-relaxed"
                      onClick={() => { setAiQuestion(q); handleAIAnalysis(q) }}
                      disabled={aiLoading}>
                      <Sparkles className="h-3.5 w-3.5 ml-2 shrink-0 text-primary" />
                      {q}
                    </Button>
                  ))}
                </div>

                <div className="flex gap-2">
                  <Textarea
                    value={aiQuestion}
                    onChange={e => setAiQuestion(e.target.value)}
                    placeholder="اكتب سؤالك أو طلب التحليل..."
                    className="min-h-[44px] max-h-[100px] resize-none text-sm flex-1"
                    onKeyDown={e => { if (e.key === "Enter" && !e.shiftKey) { e.preventDefault(); handleAIAnalysis(aiQuestion) } }}
                  />
                  <Button onClick={() => handleAIAnalysis(aiQuestion)} disabled={!aiQuestion.trim() || aiLoading} className="h-[44px] w-[44px] shrink-0" size="icon">
                    {aiLoading ? <Loader2 className="h-4 w-4 animate-spin" /> : <Send className="h-4 w-4" />}
                  </Button>
                </div>

                {aiResponse && (
                  <Card className="bg-muted/30 border-primary/10">
                    <CardContent className="p-4">
                      <div className="flex items-center gap-2 mb-3">
                        <Brain className="h-4 w-4 text-primary" />
                        <span className="text-xs font-bold text-primary">نتائج التحليل الذكي</span>
                      </div>
                      <ScrollArea className="max-h-[400px]" ref={aiScrollRef}>
                        <div className="text-sm whitespace-pre-wrap leading-relaxed">{aiResponse}</div>
                      </ScrollArea>
                    </CardContent>
                  </Card>
                )}
              </CardContent>
            </Card>
          </TabsContent>
        </Tabs>

        {/* ===== نموذج إضافة قراءة ===== */}
        <Dialog open={showAddReading} onOpenChange={setShowAddReading}>
          <DialogContent className="max-w-lg" dir="rtl">
            <DialogHeader><DialogTitle>إضافة قراءة شهرية</DialogTitle></DialogHeader>
            <form onSubmit={handleAddReading} className="space-y-4">
              <div className="grid grid-cols-2 gap-3">
                <div className="space-y-2">
                  <Label>المرفق</Label>
                  <Select name="facility" required>
                    <SelectTrigger><SelectValue placeholder="اختر المرفق" /></SelectTrigger>
                    <SelectContent>{facilities.map(f => <SelectItem key={f} value={f}>{f}</SelectItem>)}</SelectContent>
                  </Select>
                </div>
                <div className="space-y-2"><Label>الشهر</Label><Input name="month" type="month" required /></div>
              </div>
              <div className="grid grid-cols-3 gap-3">
                <div className="space-y-2"><Label>كهرباء (ك.و.س)</Label><Input name="electricity" type="number" required /></div>
                <div className="space-y-2"><Label>مياه (م³)</Label><Input name="water" type="number" required /></div>
                <div className="space-y-2"><Label>وقود (لتر)</Label><Input name="fuel" type="number" required /></div>
              </div>
              <div className="grid grid-cols-2 gap-3">
                <div className="space-y-2"><Label>ذروة الطلب (kW)</Label><Input name="peakDemand" type="number" /></div>
                <div className="space-y-2"><Label>معامل القدرة</Label><Input name="powerFactor" type="number" step="0.01" min="0" max="1" /></div>
              </div>
              <div className="space-y-2"><Label>ملاحظات</Label><Input name="notes" /></div>
              <Button type="submit" className="w-full btn-primary">حفظ القراءة</Button>
            </form>
          </DialogContent>
        </Dialog>

        {/* ===== نموذج تعديل هدف ===== */}
        <Dialog open={!!editingTarget} onOpenChange={() => setEditingTarget(null)}>
          <DialogContent className="max-w-md" dir="rtl">
            <DialogHeader><DialogTitle>تعديل هدف {editingTarget?.resource}</DialogTitle></DialogHeader>
            {editingTarget && (
              <form onSubmit={(e) => {
                e.preventDefault()
                const fd = new FormData(e.currentTarget as HTMLFormElement)
                const baseline = parseFloat(fd.get("baseline") as string) || editingTarget.baseline
                const reductionPercent = parseFloat(fd.get("reductionPercent") as string) || editingTarget.reductionPercent
                const year = fd.get("year") as string || editingTarget.year
                const target = Math.round(baseline * (1 - reductionPercent / 100))
                setResourceTargets(prev => prev.map(t =>
                  t.resource === editingTarget.resource
                    ? { ...t, baseline, reductionPercent, year, target }
                    : t
                ))
                setEditingTarget(null)
                toast.success(`تم تحديث هدف ${editingTarget.resource}`)
              }} className="space-y-4">
                <div className="space-y-2">
                  <Label>خط الأساس ({editingTarget.unit})</Label>
                  <Input name="baseline" type="number" defaultValue={editingTarget.baseline} required />
                </div>
                <div className="space-y-2">
                  <Label>نسبة الخفض المستهدفة (%)</Label>
                  <Input name="reductionPercent" type="number" step="0.5" min="0" max="100" defaultValue={editingTarget.reductionPercent} required />
                </div>
                <div className="space-y-2">
                  <Label>السنة المستهدفة</Label>
                  <Input name="year" type="text" defaultValue={editingTarget.year} required />
                </div>
                <div className="p-3 rounded-xl bg-muted/50 text-center text-sm">
                  <p className="text-muted-foreground text-xs">الهدف المحسوب تلقائياً</p>
                  <p className="font-bold text-lg text-primary">
                    {Math.round(editingTarget.baseline * (1 - editingTarget.reductionPercent / 100)).toLocaleString()} {editingTarget.unit}
                  </p>
                  <p className="text-[10px] text-muted-foreground">= خط الأساس × (1 - نسبة الخفض)</p>
                </div>
                <Button type="submit" className="w-full btn-primary">حفظ الهدف</Button>
              </form>
            )}
          </DialogContent>
        </Dialog>

        {/* ===== نموذج تعديل قراءة ===== */}
        <Dialog open={!!editingReading} onOpenChange={() => setEditingReading(null)}>
          <DialogContent className="max-w-lg" dir="rtl">
            <DialogHeader><DialogTitle>تعديل القراءة {editingReading?.id}</DialogTitle></DialogHeader>
            {editingReading && (
              <form onSubmit={handleEditReading} className="space-y-4">
                <div className="grid grid-cols-2 gap-3">
                  <div className="space-y-2">
                    <Label>المرفق</Label>
                    <Select name="facility" defaultValue={editingReading.facility}>
                      <SelectTrigger><SelectValue /></SelectTrigger>
                      <SelectContent>{facilities.map(f => <SelectItem key={f} value={f}>{f}</SelectItem>)}</SelectContent>
                    </Select>
                  </div>
                  <div className="space-y-2"><Label>الشهر</Label><Input name="month" type="month" defaultValue={editingReading.month} required /></div>
                </div>
                <div className="grid grid-cols-3 gap-3">
                  <div className="space-y-2"><Label>كهرباء</Label><Input name="electricity" type="number" defaultValue={editingReading.electricity} required /></div>
                  <div className="space-y-2"><Label>مياه</Label><Input name="water" type="number" defaultValue={editingReading.water} required /></div>
                  <div className="space-y-2"><Label>وقود</Label><Input name="fuel" type="number" defaultValue={editingReading.fuel} required /></div>
                </div>
                <div className="grid grid-cols-2 gap-3">
                  <div className="space-y-2"><Label>ذروة الطلب</Label><Input name="peakDemand" type="number" defaultValue={editingReading.peakDemand} /></div>
                  <div className="space-y-2"><Label>معامل القدرة</Label><Input name="powerFactor" type="number" step="0.01" defaultValue={editingReading.powerFactor} /></div>
                </div>
                <div className="space-y-2"><Label>ملاحظات</Label><Input name="notes" defaultValue={editingReading.notes} /></div>
                <Button type="submit" className="w-full btn-primary">حفظ التعديل</Button>
              </form>
            )}
          </DialogContent>
        </Dialog>

        {/* ===== نموذج إضافة مبادرة ===== */}
        <Dialog open={showAddInitiative} onOpenChange={setShowAddInitiative}>
          <DialogContent className="max-w-lg max-h-[85vh] overflow-y-auto" dir="rtl">
            <DialogHeader><DialogTitle>إضافة مبادرة تحسين</DialogTitle></DialogHeader>
            <form onSubmit={handleAddInitiative} className="space-y-4">
              <div className="space-y-2"><Label>عنوان المبادرة *</Label><Input name="title" required /></div>
              <div className="space-y-2"><Label>الوصف</Label><Textarea name="description" rows={2} /></div>
              <div className="grid grid-cols-3 gap-3">
                <div className="space-y-2">
                  <Label>النوع</Label>
                  <Select name="type" defaultValue="كهرباء">
                    <SelectTrigger><SelectValue /></SelectTrigger>
                    <SelectContent>
                      <SelectItem value="كهرباء">كهرباء</SelectItem>
                      <SelectItem value="مياه">مياه</SelectItem>
                      <SelectItem value="وقود">وقود</SelectItem>
                      <SelectItem value="شامل">شامل</SelectItem>
                    </SelectContent>
                  </Select>
                </div>
                <div className="space-y-2">
                  <Label>التصنيف</Label>
                  <Select name="category" defaultValue="تقني">
                    <SelectTrigger><SelectValue /></SelectTrigger>
                    <SelectContent>
                      <SelectItem value="معدات">معدات</SelectItem>
                      <SelectItem value="سلوكي">سلوكي</SelectItem>
                      <SelectItem value="تقني">تقني</SelectItem>
                      <SelectItem value="هيكلي">هيكلي</SelectItem>
                    </SelectContent>
                  </Select>
                </div>
                <div className="space-y-2">
                  <Label>الأولوية</Label>
                  <Select name="priority" defaultValue="متوسطة">
                    <SelectTrigger><SelectValue /></SelectTrigger>
                    <SelectContent>
                      <SelectItem value="عالية">عالية</SelectItem>
                      <SelectItem value="متوسطة">متوسطة</SelectItem>
                      <SelectItem value="منخفضة">منخفضة</SelectItem>
                    </SelectContent>
                  </Select>
                </div>
              </div>
              <div className="grid grid-cols-3 gap-3">
                <div className="space-y-2"><Label>التوفير المتوقع (%)</Label><Input name="saving" type="number" required /></div>
                <div className="space-y-2"><Label>تكلفة الاستثمار (ر.س)</Label><Input name="investmentCost" type="number" required /></div>
                <div className="space-y-2"><Label>فترة الاسترداد (شهر)</Label><Input name="paybackMonths" type="number" required /></div>
              </div>
              <div className="grid grid-cols-2 gap-3">
                <div className="space-y-2"><Label>تاريخ البدء</Label><Input name="startDate" type="date" required /></div>
                <div className="space-y-2"><Label>المسؤول</Label><Input name="responsiblePerson" required /></div>
              </div>
              <div className="space-y-2"><Label>مؤشرات الأداء (مفصولة بفواصل)</Label><Input name="kpis" placeholder="خفض الاستهلاك 10%، تحسين EER" /></div>
              <div className="space-y-2"><Label>المعيار المرجعي</Label><Input name="reference" placeholder="مثال: ISO 50001, ASHRAE 90.1" /></div>
              <Button type="submit" className="w-full btn-primary">إضافة المبادرة</Button>
            </form>
          </DialogContent>
        </Dialog>

        {/* ===== تفاصيل المبادرة ===== */}
        <Dialog open={!!selectedInitiative} onOpenChange={() => setSelectedInitiative(null)}>
          <DialogContent className="max-w-lg max-h-[85vh] overflow-y-auto" dir="rtl">
            {selectedInitiative && (
              <>
                <DialogHeader>
                  <DialogTitle className="grid grid-cols-[1fr_auto] items-center gap-2">
                    <div className="flex items-center gap-2">
                      <Lightbulb className="h-5 w-5 text-primary" />
                      {selectedInitiative.title}
                    </div>
                    <PrintShareButtons
                      title={`مبادرة طاقة — ${selectedInitiative.title}`}
                      formCode={selectedInitiative.id}
                      getPrintContent={() => buildInfoGridHTML([
                        { label: "رقم المبادرة", value: selectedInitiative.id },
                        { label: "العنوان", value: selectedInitiative.title },
                        { label: "النوع", value: selectedInitiative.type },
                        { label: "التصنيف", value: selectedInitiative.category },
                        { label: "الحالة", value: selectedInitiative.status },
                        { label: "الأولوية", value: selectedInitiative.priority },
                        { label: "التوفير المتوقع", value: `${selectedInitiative.expectedSaving}%` },
                        { label: "تكلفة الاستثمار", value: `${selectedInitiative.investmentCost.toLocaleString("ar-SA")} ر.س` },
                        { label: "فترة الاسترداد", value: `${selectedInitiative.paybackMonths} شهر` },
                      ]) + (selectedInitiative.description ? `<div class="section"><h3 class="section-title">الوصف</h3><p style="font-size:12px;line-height:2">${selectedInitiative.description}</p></div>` : "") +
                      buildSignaturesHTML(["مسؤول الطاقة", "مدير المرافق"])}
                    />
                  </DialogTitle>
                </DialogHeader>
                <div className="space-y-4">
                  <div className="flex gap-2 flex-wrap">
                    <Badge className={statusColor(selectedInitiative.status)}>{selectedInitiative.status}</Badge>
                    <Badge className={priorityColor(selectedInitiative.priority)}>{selectedInitiative.priority}</Badge>
                    <Badge variant="outline">{selectedInitiative.type}</Badge>
                    <Badge variant="outline">{selectedInitiative.category}</Badge>
                  </div>
                  {selectedInitiative.description && <p className="text-sm text-muted-foreground leading-relaxed">{selectedInitiative.description}</p>}
                  <div className="grid grid-cols-2 gap-3 text-sm">
                    <div className="p-3 rounded-xl border text-center"><p className="text-xs text-muted-foreground">التوفير المتوقع</p><p className="font-bold text-lg">{selectedInitiative.expectedSaving}%</p></div>
                    <div className="p-3 rounded-xl border text-center"><p className="text-xs text-muted-foreground">التوفير الفعلي</p><p className={cn("font-bold text-lg", selectedInitiative.actualSaving ? "text-success" : "text-muted-foreground")}>{selectedInitiative.actualSaving ?? "—"}%</p></div>
                    <div className="p-3 rounded-xl border text-center"><p className="text-xs text-muted-foreground">الاستثمار</p><p className="font-bold">{selectedInitiative.investmentCost.toLocaleString()} ر.س</p></div>
                    <div className="p-3 rounded-xl border text-center"><p className="text-xs text-muted-foreground">الاسترداد</p><p className="font-bold">{selectedInitiative.paybackMonths} شهر</p></div>
                  </div>
                  <div className="text-sm space-y-2">
                    <p><strong>المسؤول:</strong> {selectedInitiative.responsiblePerson}</p>
                    <p><strong>تاريخ البدء:</strong> {selectedInitiative.startDate}</p>
                    {selectedInitiative.endDate && <p><strong>تاريخ الانتهاء:</strong> {selectedInitiative.endDate}</p>}
                    {selectedInitiative.reference && <p><strong>المعيار المرجعي:</strong> {selectedInitiative.reference}</p>}
                  </div>
                  {selectedInitiative.kpis.length > 0 && (
                    <div>
                      <p className="text-sm font-bold mb-2">مؤشرات الأداء:</p>
                      <div className="flex gap-1 flex-wrap">
                        {selectedInitiative.kpis.map((k, i) => <Badge key={i} variant="outline" className="text-xs">{k}</Badge>)}
                      </div>
                    </div>
                  )}
                </div>
              </>
            )}
          </DialogContent>
        </Dialog>

        {/* ===== لوحة AI العائمة ===== */}
        <AnimatePresence>
          {showAI && activeTab !== "ai" && (
            <motion.div
              initial={{ opacity: 0, y: 40, scale: 0.95 }}
              animate={{ opacity: 1, y: 0, scale: 1 }}
              exit={{ opacity: 0, y: 40, scale: 0.95 }}
              className="fixed bottom-6 left-6 z-50 w-[400px]"
            >
              <Card className="shadow-2xl border-primary/20">
                <CardHeader className="pb-2">
                  <div className="flex items-center justify-between">
                    <CardTitle className="text-sm flex items-center gap-2"><Brain className="h-4 w-4 text-primary" /> تحليل ذكي</CardTitle>
                    <Button variant="ghost" size="sm" className="h-6 w-6 p-0" onClick={() => setShowAI(false)}>✕</Button>
                  </div>
                </CardHeader>
                <CardContent className="space-y-2">
                  <div className="flex gap-2">
                    <Input value={aiQuestion} onChange={e => setAiQuestion(e.target.value)} placeholder="اكتب سؤالك..." className="text-xs h-8"
                      onKeyDown={e => { if (e.key === "Enter") handleAIAnalysis(aiQuestion) }} />
                    <Button size="sm" className="h-8" onClick={() => handleAIAnalysis(aiQuestion)} disabled={aiLoading || !aiQuestion.trim()}>
                      {aiLoading ? <Loader2 className="h-3 w-3 animate-spin" /> : <Send className="h-3 w-3" />}
                    </Button>
                  </div>
                  {aiResponse && (
                    <ScrollArea className="max-h-[250px] text-xs whitespace-pre-wrap leading-relaxed p-2 bg-muted/30 rounded-lg">
                      {aiResponse}
                    </ScrollArea>
                  )}
                </CardContent>
              </Card>
            </motion.div>
          )}
        </AnimatePresence>
      </div>
    </Layout>
  )
}
