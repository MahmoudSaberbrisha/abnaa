import { useState, useCallback } from "react"
import { Card, CardContent, CardHeader, CardTitle } from "@/components/ui/card"
import { Button } from "@/components/ui/button"
import { Badge } from "@/components/ui/badge"
import { ScrollArea } from "@/components/ui/scroll-area"
import { Skeleton } from "@/components/ui/skeleton"
import { toast } from "@/components/ui/sonner"
import { Brain, Loader2, Sparkles, RefreshCw, ChevronDown, ChevronUp } from "lucide-react"

export interface AIQuickAction {
  id: string
  label: string
  icon: React.ComponentType<{ className?: string }>
  color: string
  bgColor: string
  prompt: string
}

interface PageAIAnalysisPanelProps {
  title?: string
  actions: AIQuickAction[]
  buildContext: (actionId: string) => string
  aiType?: string
}

export function PageAIAnalysisPanel({
  title = "تحليلات الذكاء الاصطناعي",
  actions,
  buildContext,
  aiType = "analyze",
}: PageAIAnalysisPanelProps) {
  const [activeAction, setActiveAction] = useState<string | null>(null)
  const [result, setResult] = useState("")
  const [isLoading, setIsLoading] = useState(false)
  const [isExpanded, setIsExpanded] = useState(true)

  const analyze = useCallback(async (actionId: string) => {
    setActiveAction(actionId)
    setResult("")
    setIsLoading(true)

    const action = actions.find(a => a.id === actionId)!
    const context = `${action.prompt}\n\n${buildContext(actionId)}`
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
          body: JSON.stringify({ type: aiType, context }),
        }
      )

      if (!resp.ok) {
        if (resp.status === 429) throw new Error("تم تجاوز حد الطلبات، حاول لاحقاً")
        if (resp.status === 402) throw new Error("يرجى إضافة رصيد لاستخدام الذكاء الاصطناعي")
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
      console.error("AI analysis error:", e)
      toast.error(e.message || "حدث خطأ في التحليل الذكي")
      if (!content) setResult("⚠️ " + (e.message || "حدث خطأ، حاول مرة أخرى"))
    } finally {
      setIsLoading(false)
    }
  }, [actions, buildContext, aiType])

  const activeConfig = actions.find(a => a.id === activeAction)

  return (
    <Card className="shadow-elegant border-primary/20">
      <CardHeader className="pb-3 cursor-pointer" onClick={() => setIsExpanded(!isExpanded)}>
        <div className="flex items-center justify-between">
          <CardTitle className="text-base flex items-center gap-2">
            <div className="w-8 h-8 rounded-lg bg-primary/10 flex items-center justify-center">
              <Brain className="h-5 w-5 text-primary" />
            </div>
            {title}
            <Badge variant="outline" className="text-[10px] bg-primary/5 text-primary border-primary/20">
              <Sparkles className="h-3 w-3 ml-1" /> AI
            </Badge>
          </CardTitle>
          {isExpanded ? <ChevronUp className="h-4 w-4 text-muted-foreground" /> : <ChevronDown className="h-4 w-4 text-muted-foreground" />}
        </div>
      </CardHeader>

      {isExpanded && (
        <CardContent className="pt-0 space-y-4">
          <div className={`grid gap-2 ${actions.length <= 3 ? "grid-cols-" + actions.length : "grid-cols-2 md:grid-cols-" + Math.min(actions.length, 4)}`}>
            {actions.map(cfg => {
              const Icon = cfg.icon
              const isActive = activeAction === cfg.id
              return (
                <Button
                  key={cfg.id}
                  variant={isActive ? "default" : "outline"}
                  size="sm"
                  className={`h-auto py-3 flex flex-col items-center gap-1.5 text-xs ${isActive ? "" : "hover:bg-muted/50"}`}
                  onClick={() => analyze(cfg.id)}
                  disabled={isLoading}
                >
                  {isLoading && activeAction === cfg.id ? (
                    <Loader2 className="h-5 w-5 animate-spin" />
                  ) : (
                    <Icon className={`h-5 w-5 ${isActive ? "" : cfg.color}`} />
                  )}
                  {cfg.label}
                </Button>
              )
            })}
          </div>

          {(result || isLoading) && (
            <div className="relative">
              {activeConfig && (
                <div className="flex items-center justify-between mb-2">
                  <Badge className={`${activeConfig.bgColor} ${activeConfig.color} border-0`}>
                    {activeConfig.label}
                  </Badge>
                  {!isLoading && (
                    <Button variant="ghost" size="sm" className="h-7 text-xs gap-1" onClick={() => analyze(activeAction!)}>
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
