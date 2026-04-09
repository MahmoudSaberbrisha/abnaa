import { useState, useCallback } from "react"
import { Card, CardContent, CardHeader, CardTitle } from "@/components/ui/card"
import { Button } from "@/components/ui/button"
import { Badge } from "@/components/ui/badge"
import { ScrollArea } from "@/components/ui/scroll-area"
import { Skeleton } from "@/components/ui/skeleton"
import { toast } from "@/components/ui/sonner"
import {
  Brain, Wrench, Trash2, ClipboardCheck, TrendingUp,
  Loader2, Sparkles, RefreshCw, ChevronDown, ChevronUp
} from "lucide-react"
import { formatCurrency, mapDbAssetToUi } from "@/utils/assetHelpers"
import { useAssets, useMaintenanceRecords, useDisposals } from "@/hooks/useAssetsData"

type InsightType = "maintenance" | "disposal" | "inventory" | "overview"

interface InsightConfig {
  type: InsightType
  label: string
  icon: typeof Brain
  color: string
  bgColor: string
  prompt: string
}

const insightConfigs: InsightConfig[] = [
  {
    type: "overview",
    label: "تحليل شامل",
    icon: TrendingUp,
    color: "text-primary",
    bgColor: "bg-primary/10",
    prompt: "قدم تحليلاً شاملاً لحالة الأصول الثابتة مع أهم التوصيات والمخاطر",
  },
  {
    type: "maintenance",
    label: "توصيات الصيانة",
    icon: Wrench,
    color: "text-blue-500",
    bgColor: "bg-blue-500/10",
    prompt: "حلل بيانات الصيانة وقدم توصيات ذكية حول الصيانة الوقائية والتنبؤية وأولويات العمل",
  },
  {
    type: "disposal",
    label: "تحليل الاستبعاد",
    icon: Trash2,
    color: "text-destructive",
    bgColor: "bg-destructive/10",
    prompt: "حلل الأصول المرشحة للاستبعاد أو الشطب وقدم توصيات مالية حول البيع أو الإعدام",
  },
  {
    type: "inventory",
    label: "تحليل الجرد",
    icon: ClipboardCheck,
    color: "text-emerald-500",
    bgColor: "bg-emerald-500/10",
    prompt: "حلل بيانات الجرد وقدم توصيات لتحسين دقة الجرد وتقليل الفروقات",
  },
]

function buildContext(type: InsightType, assets: any[] = [], maintenance: any[] = [], disposals: any[] = []): string {
  const assetSummary = {
    total: assets.length,
    active: assets.filter((a: any) => a.status === "نشط").length,
    maintenance: assets.filter((a: any) => a.status === "صيانة").length,
    disabled: assets.filter((a: any) => a.status === "معطل").length,
    totalPurchaseValue: assets.reduce((s: number, a: any) => s + (a.acquisition_cost || 0), 0),
    totalCurrentValue: assets.reduce((s: number, a: any) => s + (a.current_value || 0), 0),
    totalDepreciation: assets.reduce((s: number, a: any) => s + (a.accumulated_depreciation || 0), 0),
    categories: [...new Set(assets.map((a: any) => a.category))],
  }

  const maintenanceSummary = {
    total: maintenance.length,
    scheduled: maintenance.filter((r: any) => r.status === "مجدولة").length,
    inProgress: maintenance.filter((r: any) => r.status === "قيد التنفيذ").length,
    totalCost: maintenance.reduce((s: number, r: any) => s + (r.cost || 0), 0),
  }

  const disposalSummary = {
    total: disposals.length,
    pending: disposals.filter((d: any) => d.approval_status === "معلق").length,
    totalBookValue: disposals.reduce((s: number, d: any) => s + (d.book_value || 0), 0),
  }

  const base = `بيانات الأصول الثابتة:\n${JSON.stringify(assetSummary, null, 2)}`

  switch (type) {
    case "maintenance":
      return `${base}\n\nبيانات الصيانة:\n${JSON.stringify(maintenanceSummary, null, 2)}`
    case "disposal":
      return `${base}\n\nبيانات الاستبعاد:\n${JSON.stringify(disposalSummary, null, 2)}`
    case "inventory":
      return `${base}\n\nبيانات الجرد: غير متوفرة حالياً`
    default:
      return `${base}\n\nالصيانة:\n${JSON.stringify(maintenanceSummary, null, 2)}\n\nالاستبعاد:\n${JSON.stringify(disposalSummary, null, 2)}`
  }
}

export function AIInsightsPanel() {
  const [activeType, setActiveType] = useState<InsightType | null>(null)
  const [result, setResult] = useState<string>("")
  const [isLoading, setIsLoading] = useState(false)
  const [isExpanded, setIsExpanded] = useState(true)

  const analyze = useCallback(async (type: InsightType) => {
    const config = insightConfigs.find(c => c.type === type)!
    setActiveType(type)
    setResult("")
    setIsLoading(true)

    const context = `${config.prompt}\n\n${buildContext(type)}`
    let content = ""

    try {
      const resp = await fetch(
        `${import.meta.env.VITE_SUPABASE_URL}/functions/v1/ai-assistant`,
        {
          method: "POST",
          headers: {
            "Content-Type": "application/json",
            Authorization: `Bearer ${import.meta.env.VITE_SUPABASE_PUBLISHABLE_KEY}`,
          },
          body: JSON.stringify({ type: "analyze", context }),
        }
      )

      if (!resp.ok) {
        const err = await resp.json().catch(() => ({ error: "خطأ غير متوقع" }))
        throw new Error(err.error || `HTTP ${resp.status}`)
      }

      if (!resp.body) throw new Error("لا يوجد استجابة")

      const reader = resp.body.getReader()
      const decoder = new TextDecoder()
      let buf = ""

      while (true) {
        const { done, value } = await reader.read()
        if (done) break
        buf += decoder.decode(value, { stream: true })

        let idx: number
        while ((idx = buf.indexOf("\n")) !== -1) {
          let line = buf.slice(0, idx)
          buf = buf.slice(idx + 1)
          if (line.endsWith("\r")) line = line.slice(0, -1)
          if (line.startsWith(":") || line.trim() === "") continue
          if (!line.startsWith("data: ")) continue
          const json = line.slice(6).trim()
          if (json === "[DONE]") break
          try {
            const parsed = JSON.parse(json)
            const delta = parsed.choices?.[0]?.delta?.content
            if (delta) {
              content += delta
              setResult(content)
            }
          } catch {
            buf = line + "\n" + buf
            break
          }
        }
      }
    } catch (e: any) {
      console.error("AI insights error:", e)
      toast.error(e.message || "حدث خطأ في التحليل الذكي")
      if (!content) setResult("⚠️ " + (e.message || "حدث خطأ، حاول مرة أخرى"))
    } finally {
      setIsLoading(false)
    }
  }, [])

  return (
    <Card className="shadow-elegant border-primary/20">
      <CardHeader className="pb-3 cursor-pointer" onClick={() => setIsExpanded(!isExpanded)}>
        <div className="flex items-center justify-between">
          <CardTitle className="text-base flex items-center gap-2">
            <div className="w-8 h-8 rounded-lg bg-primary/10 flex items-center justify-center">
              <Brain className="h-5 w-5 text-primary" />
            </div>
            تحليلات الذكاء الاصطناعي
            <Badge variant="outline" className="text-[10px] bg-primary/5 text-primary border-primary/20">
              <Sparkles className="h-3 w-3 ml-1" /> AI
            </Badge>
          </CardTitle>
          {isExpanded ? <ChevronUp className="h-4 w-4 text-muted-foreground" /> : <ChevronDown className="h-4 w-4 text-muted-foreground" />}
        </div>
      </CardHeader>

      {isExpanded && (
        <CardContent className="pt-0 space-y-4">
          {/* Analysis Type Buttons */}
          <div className="grid grid-cols-2 md:grid-cols-4 gap-2">
            {insightConfigs.map(cfg => {
              const Icon = cfg.icon
              const isActive = activeType === cfg.type
              return (
                <Button
                  key={cfg.type}
                  variant={isActive ? "default" : "outline"}
                  size="sm"
                  className={`h-auto py-3 flex flex-col items-center gap-1.5 text-xs ${
                    isActive ? "" : "hover:bg-muted/50"
                  }`}
                  onClick={() => analyze(cfg.type)}
                  disabled={isLoading}
                >
                  {isLoading && activeType === cfg.type ? (
                    <Loader2 className="h-5 w-5 animate-spin" />
                  ) : (
                    <Icon className={`h-5 w-5 ${isActive ? "" : cfg.color}`} />
                  )}
                  {cfg.label}
                </Button>
              )
            })}
          </div>

          {/* Results */}
          {(result || isLoading) && (
            <div className="relative">
              {activeType && (
                <div className="flex items-center justify-between mb-2">
                  <Badge className={`${insightConfigs.find(c => c.type === activeType)?.bgColor} ${insightConfigs.find(c => c.type === activeType)?.color} border-0`}>
                    {insightConfigs.find(c => c.type === activeType)?.label}
                  </Badge>
                  {!isLoading && (
                    <Button
                      variant="ghost"
                      size="sm"
                      className="h-7 text-xs gap-1"
                      onClick={() => analyze(activeType)}
                    >
                      <RefreshCw className="h-3 w-3" /> إعادة التحليل
                    </Button>
                  )}
                </div>
              )}

              <ScrollArea className="max-h-[400px]">
                <div className="p-4 rounded-xl bg-muted/30 border border-border/50">
                  {isLoading && !result ? (
                    <div className="space-y-3">
                      <Skeleton className="h-4 w-full" />
                      <Skeleton className="h-4 w-[90%]" />
                      <Skeleton className="h-4 w-[75%]" />
                      <Skeleton className="h-4 w-[85%]" />
                    </div>
                  ) : (
                    <div className="text-sm leading-relaxed whitespace-pre-wrap">
                      {result}
                      {isLoading && <span className="inline-block w-1.5 h-4 bg-primary animate-pulse mr-0.5 align-text-bottom rounded-full" />}
                    </div>
                  )}
                </div>
              </ScrollArea>
            </div>
          )}

          {/* Empty state */}
          {!result && !isLoading && (
            <div className="text-center py-6 text-muted-foreground">
              <Sparkles className="h-8 w-8 mx-auto mb-2 text-primary/30" />
              <p className="text-sm">اختر نوع التحليل للحصول على توصيات ذكية مبنية على بياناتك</p>
            </div>
          )}
        </CardContent>
      )}
    </Card>
  )
}
