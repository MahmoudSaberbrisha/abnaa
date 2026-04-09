import { useState, useMemo } from "react"
import { Layout } from "@/components/Layout"
import { Card, CardContent } from "@/components/ui/card"
import { Badge } from "@/components/ui/badge"
import { Progress } from "@/components/ui/progress"
import { Button } from "@/components/ui/button"
import { formatCurrency, mapDbAssetToUi } from "@/utils/assetHelpers"
import { useAssets } from "@/hooks/useAssetsData"
import { useNavigate } from "react-router-dom"
import { DashboardFilters, defaultFilters, type DashboardFilterState } from "@/components/fixed-assets/dashboard/DashboardFilters"
import { KPICards } from "@/components/fixed-assets/dashboard/KPICards"
import { ExceptionAlerts } from "@/components/fixed-assets/dashboard/ExceptionAlerts"
import { NBVByCategoryChart, CostVsNBVChart, TopRiskAssets } from "@/components/fixed-assets/dashboard/DashboardCharts"
import { QuickLinks } from "@/components/fixed-assets/dashboard/QuickLinks"
import { AIInsightsPanel } from "@/components/fixed-assets/AIInsightsPanel"
import { startOfMonth, endOfMonth, startOfQuarter, endOfQuarter, startOfYear, endOfYear, subYears, isWithinInterval, parseISO } from "date-fns"
import { BarChart3, Brain, Sparkles, TrendingDown, Activity, Shield, DollarSign, Lightbulb, TrendingUp} from "lucide-react"
import { PageAIAnalysisPanel, type AIQuickAction } from "@/components/fixed-assets/PageAIAnalysisPanel"

export default function FixedAssetsDashboard() {
  const navigate = useNavigate()
  const [filters, setFilters] = useState<DashboardFilterState>(defaultFilters)
  const [showAI, setShowAI] = useState(false)
  const { data: dbAssets = [] } = useAssets()
  const allAssets = useMemo(() => dbAssets.map(a => mapDbAssetToUi(a as unknown as Record<string, unknown>)), [dbAssets])

  const filteredAssets = useMemo(() => {
    let result = [...allAssets]

    if (filters.period) {
      const now = new Date()
      let start: Date, end: Date
      switch (filters.period) {
        case "current-month":
          start = startOfMonth(now); end = endOfMonth(now); break
        case "current-quarter":
          start = startOfQuarter(now); end = endOfQuarter(now); break
        case "current-year":
          start = startOfYear(now); end = endOfYear(now); break
        case "last-year":
          start = startOfYear(subYears(now, 1)); end = endOfYear(subYears(now, 1)); break
        default:
          start = new Date(0); end = now
      }
      result = result.filter(a => {
        const d = parseISO(a.purchaseDate)
        return isWithinInterval(d, { start, end })
      })
    }

    if (filters.status === "active") {
      result = result.filter(a => !["مستبعد"].includes(a.status))
    } else if (filters.status !== "all" && filters.status) {
      result = result.filter(a => a.status === filters.status)
    }

    if (filters.category && filters.category !== "all") result = result.filter(a => a.category === filters.category)
    if (filters.department && filters.department !== "all") result = result.filter(a => a.department === filters.department)
    if (filters.location && filters.location !== "all") result = result.filter(a => a.location === filters.location)
    if (filters.supplier && filters.supplier !== "all") result = result.filter(a => a.supplier === filters.supplier)
    if (filters.acquisitionType && filters.acquisitionType !== "all") result = result.filter(a => a.acquisitionType === filters.acquisitionType)

    return result
  }, [filters, allAssets])

  const depPercent = useMemo(() => {
    const cap = filteredAssets.filter(a => a.status !== "مستبعد")
    const totalCost = cap.reduce((s, a) => s + a.purchaseValue, 0)
    const totalDep = cap.reduce((s, a) => s + a.accumulatedDepreciation, 0)
    return totalCost > 0 ? (totalDep / totalCost) * 100 : 0
  }, [filteredAssets])

  const handleDrillDown = (type: string) => {
    switch (type) {
      case "gross":
      case "nbv":
      case "count":
        navigate("/fixed-assets/register")
        break
      case "depreciation":
        navigate("/fixed-assets/accounting")
        break
    }
  }

  // Health Score
  const healthScore = useMemo(() => {
    const total = filteredAssets.length
    if (total === 0) return 100
    const active = filteredAssets.filter(a => a.status === "نشط" && (a.condition === "ممتاز" || a.condition === "جيد جداً" || a.condition === "جيد")).length
    return Math.round((active / total) * 100)
  }, [filteredAssets])

  const getHealthColor = (score: number) => {
    if (score >= 80) return "text-success"
    if (score >= 60) return "text-warning"
    return "text-destructive"
  }

  const aiActions: AIQuickAction[] = [
    { id: "overview", label: "تحليل شامل", icon: TrendingUp, color: "text-blue-500", bgColor: "bg-blue-500/10", prompt: "قدم تحليلاً شاملاً للأصول الثابتة مع مؤشرات الأداء" },
    { id: "valuation", label: "تقييم مالي", icon: DollarSign, color: "text-emerald-500", bgColor: "bg-emerald-500/10", prompt: "حلل القيم المالية والإهلاك وقدم توصيات" },
    { id: "optimization", label: "توصيات تحسين", icon: Lightbulb, color: "text-amber-500", bgColor: "bg-amber-500/10", prompt: "قدم توصيات لتحسين إدارة الأصول" },
  ]
  const buildContext = (actionId: string) => `الصفحة: تحليلات لوحة الأصول الثابتة`



  return (
    <Layout title="لوحة تحكم الأصول الثابتة" subtitle="لقطة تنفيذية شاملة عن وضع الأصول">
      <div className="space-y-6">
        {/* Header Actions */}
        <div className="flex items-center justify-between gap-3">
          <div className="flex items-center gap-3">
            <div className="flex items-center gap-2 px-4 py-2.5 rounded-xl bg-gradient-to-l from-primary/10 to-primary/5 border border-primary/15">
              <Activity className={`h-5 w-5 ${getHealthColor(healthScore)}`} />
              <div>
                <p className="text-[10px] text-muted-foreground leading-none">صحة المحفظة</p>
                <p className={`text-lg font-black leading-tight ${getHealthColor(healthScore)}`}>{healthScore}%</p>
              </div>
            </div>
            <div className="flex items-center gap-2 px-4 py-2.5 rounded-xl bg-muted/50 border">
              <Shield className="h-4 w-4 text-muted-foreground" />
              <div>
                <p className="text-[10px] text-muted-foreground leading-none">الأصول المُفلترة</p>
                <p className="text-lg font-black leading-tight">{filteredAssets.length}</p>
              </div>
            </div>
          </div>
          <div className="flex items-center gap-2">
            <Button
              variant={showAI ? "default" : "outline"}
              size="sm"
              onClick={() => setShowAI(!showAI)}
              className="gap-1.5"
            >
              <Brain className="h-4 w-4" />
              تحليل ذكي
              <Badge variant="secondary" className="text-[9px] px-1 py-0 mr-0.5"><Sparkles className="h-2.5 w-2.5" /></Badge>
            </Button>
            <Button variant="outline" size="sm" onClick={() => navigate("/fixed-assets/analytics")} className="gap-1.5">
              <BarChart3 className="h-4 w-4" />
              الإحصائيات المتقدمة
            </Button>
          </div>
        </div>

        {/* Global Filters */}
        <DashboardFilters filters={filters} onChange={setFilters} />

        {/* KPI Cards */}
        <KPICards assets={filteredAssets} onDrillDown={handleDrillDown} />

        {/* Depreciation Progress - Enhanced */}
        <Card className="shadow-elegant overflow-hidden">
          <CardContent className="p-0">
            <div className="flex items-center gap-6 p-4">
              <div className="flex items-center gap-3 flex-1">
                <div className="w-10 h-10 rounded-xl bg-gradient-to-br from-warning/20 to-warning/5 grid place-items-center">
                  <TrendingDown className="h-5 w-5 text-warning" />
                </div>
                <div className="flex-1">
                  <div className="flex items-center justify-between mb-1.5">
                    <span className="text-sm font-semibold">نسبة الإهلاك الإجمالية</span>
                    <span className="text-sm font-bold text-warning">{depPercent.toFixed(1)}%</span>
                  </div>
                  <div className="relative">
                    <Progress value={depPercent} className="h-2.5 bg-muted/40" />
                  </div>
                  <div className="flex items-center justify-between mt-1">
                    <span className="text-[10px] text-muted-foreground">القيمة المتبقية: {formatCurrency(filteredAssets.reduce((s, a) => s + a.currentValue, 0))}</span>
                    <span className="text-[10px] text-muted-foreground">إجمالي التكلفة: {formatCurrency(filteredAssets.reduce((s, a) => s + a.purchaseValue, 0))}</span>
                  </div>
                </div>
              </div>
            </div>
          </CardContent>
        </Card>

        {/* Quick Links + Exception Alerts */}
        <div className="grid grid-cols-1 lg:grid-cols-3 gap-5">
          <div className="lg:col-span-2">
            <QuickLinks assets={filteredAssets} depPercent={depPercent} />
          </div>
          <ExceptionAlerts assets={filteredAssets} />
        </div>

        {/* Charts */}
        <div className="grid grid-cols-1 lg:grid-cols-2 gap-5">
          <NBVByCategoryChart assets={filteredAssets} />
          <CostVsNBVChart assets={filteredAssets} />
        </div>

        {/* Top Risk Assets */}
        <TopRiskAssets assets={filteredAssets} />

        {/* AI Insights */}
        {showAI && <AIInsightsPanel />}

        <PageAIAnalysisPanel title="تحليلات لوحة الأصول الثابتة" actions={aiActions} buildContext={buildContext} />

      </div>
      </Layout>
  )
}
