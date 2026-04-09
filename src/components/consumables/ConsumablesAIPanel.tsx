import { useState } from "react"
import { Card, CardContent, CardHeader, CardTitle } from "@/components/ui/card"
import { Button } from "@/components/ui/button"
import { Textarea } from "@/components/ui/textarea"
import { Badge } from "@/components/ui/badge"
import { Bot, Send, Loader2, Sparkles, TrendingDown, AlertTriangle, Lightbulb } from "lucide-react"
import { motion, AnimatePresence } from "framer-motion"
import { supabase } from "@/integrations/supabase/client"
import { Consumable, DispenseRequest, ReorderAlert } from "@/utils/consumableHelpers"

interface Props {
  consumables: Consumable[]
  requests: DispenseRequest[]
  alerts: ReorderAlert[]
}

export default function ConsumablesAIPanel({ consumables, requests, alerts }: Props) {
  const [query, setQuery] = useState("")
  const [response, setResponse] = useState("")
  const [loading, setLoading] = useState(false)
  const [activePreset, setActivePreset] = useState<string | null>(null)

  const presets = [
    { id: "optimize", label: "تحسين المخزون", icon: TrendingDown, prompt: "حلل بيانات المستهلكات وقدم توصيات لتحسين مستويات المخزون وتقليل الهدر" },
    { id: "alerts", label: "تحليل التنبيهات", icon: AlertTriangle, prompt: "حلل تنبيهات إعادة الطلب الحالية وقدم أولويات الشراء مع تقدير التكاليف" },
    { id: "forecast", label: "توقع الاستهلاك", icon: Sparkles, prompt: "بناءً على معدلات الاستهلاك الشهرية، توقع احتياجات الشهر القادم لكل فئة" },
    { id: "savings", label: "فرص التوفير", icon: Lightbulb, prompt: "حدد فرص توفير التكاليف في إدارة المستهلكات مع اقتراحات عملية" },
  ]

  const buildContext = () => {
    const totalValue = consumables.reduce((s, c) => s + c.currentStock * c.unitCost, 0)
    const lowStock = consumables.filter(c => c.currentStock <= c.reorderLevel)
    return `بيانات المستهلكات:\n- إجمالي الأصناف: ${consumables.length}\n- القيمة الإجمالية: ${totalValue} ر.س\n- أصناف تحت نقطة إعادة الطلب: ${lowStock.length}\n- طلبات صرف معلقة: ${requests.filter(r => r.status === "جديد").length}\n- تنبيهات نشطة: ${alerts.length} (${alerts.filter(a => a.alertLevel === "حرج").length} حرجة)\n\nتفاصيل الأصناف:\n${consumables.map(c => `${c.name}: مخزون ${c.currentStock}/${c.maxStock}, معدل شهري ${c.monthlyRate}, تكلفة ${c.unitCost} ر.س`).join('\n')}\n\nالتنبيهات:\n${alerts.map(a => `${a.consumableName}: ${a.currentStock}/${a.reorderLevel}, ${a.daysUntilStockout} يوم حتى النفاد, مستوى: ${a.alertLevel}`).join('\n')}`
  }

  const askAI = async (prompt: string) => {
    setLoading(true)
    setResponse("")
    try {
      const context = buildContext()
      const resp = await supabase.functions.invoke("consumables-ai", {
        body: { message: prompt, context }
      })
      if (resp.error) throw resp.error
      setResponse(resp.data?.response || "لم يتم الحصول على رد")
    } catch (e: any) {
      setResponse(`خطأ: ${e.message || "فشل الاتصال بالمساعد الذكي"}`)
    } finally {
      setLoading(false)
    }
  }

  return (
    <Card className="border-primary/20 bg-gradient-to-br from-background to-primary/5">
      <CardHeader className="pb-3">
        <CardTitle className="flex items-center gap-2 text-base">
          <div className="w-8 h-8 rounded-lg bg-gradient-to-br from-primary to-primary-dark grid place-items-center">
            <Bot className="h-4 w-4 text-primary-foreground" />
          </div>
          مساعد المستهلكات الذكي
          <Badge variant="outline" className="text-[10px] bg-primary/10 text-primary border-primary/30">AI</Badge>
        </CardTitle>
      </CardHeader>
      <CardContent className="space-y-3">
        {/* Presets */}
        <div className="grid grid-cols-2 gap-2">
          {presets.map(p => (
            <motion.div key={p.id} whileHover={{ scale: 1.02 }} whileTap={{ scale: 0.98 }}>
              <Button
                variant={activePreset === p.id ? "default" : "outline"}
                size="sm"
                className="w-full justify-start gap-2 text-xs h-9"
                onClick={() => { setActivePreset(p.id); askAI(p.prompt) }}
                disabled={loading}
              >
                <p.icon className="h-3.5 w-3.5" />{p.label}
              </Button>
            </motion.div>
          ))}
        </div>

        {/* Custom Query */}
        <div className="flex gap-2">
          <Textarea value={query} onChange={e => setQuery(e.target.value)} placeholder="اسأل عن المستهلكات..." rows={2} className="text-sm" />
          <Button size="icon" onClick={() => { setActivePreset(null); askAI(query) }} disabled={loading || !query.trim()} className="shrink-0 self-end">
            {loading ? <Loader2 className="h-4 w-4 animate-spin" /> : <Send className="h-4 w-4" />}
          </Button>
        </div>

        {/* Response */}
        <AnimatePresence>
          {(response || loading) && (
            <motion.div initial={{ opacity: 0, height: 0 }} animate={{ opacity: 1, height: "auto" }} exit={{ opacity: 0, height: 0 }}
              className="rounded-xl bg-muted/50 border p-4 max-h-[300px] overflow-y-auto">
              {loading ? (
                <div className="flex items-center gap-2 text-muted-foreground"><Loader2 className="h-4 w-4 animate-spin" />جاري التحليل...</div>
              ) : (
                <div className="text-sm leading-relaxed whitespace-pre-wrap">{response}</div>
              )}
            </motion.div>
          )}
        </AnimatePresence>
      </CardContent>
    </Card>
  )
}
