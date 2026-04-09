import { useState } from "react"
import { motion, AnimatePresence } from "framer-motion"
import { Bot, Send, Loader2, Sparkles, X, TrendingUp, Lightbulb, ShieldCheck, BookOpen } from "lucide-react"
import { Button } from "@/components/ui/button"
import { Textarea } from "@/components/ui/textarea"
import { Card, CardContent, CardHeader, CardTitle } from "@/components/ui/card"
import { Badge } from "@/components/ui/badge"
import { ScrollArea } from "@/components/ui/scroll-area"
import { supabase } from "@/integrations/supabase/client"
import { toast } from "@/components/ui/sonner"

interface FleetAIPanelProps {
  context: string
  activeTab: "definitions" | "policies" | "consumption" | "analysis"
}

const quickQuestions: Record<string, string[]> = {
  definitions: [
    "اقترح تصنيفات جديدة للمركبات",
    "ما أنواع التأمين الموصى بها؟",
    "حلل بيانات التعريفات الحالية",
    "اقترح تحسينات لبيانات الأسطول",
  ],
  policies: [
    "اقترح سياسة سلامة شاملة",
    "ما أفضل ممارسات إدارة الوقود؟",
    "صمم نظام مخالفات تصاعدي",
    "حدد KPIs لأداء الأسطول",
  ],
  consumption: [
    "حلل أنماط استهلاك الوقود",
    "ما المركبات الأكثر هدراً للوقود؟",
    "اقترح خطة لتقليل الاستهلاك",
    "قارن الكفاءة بالمعايير العالمية",
  ],
  analysis: [
    "حلل الانحرافات في استهلاك الوقود",
    "اكتشف حالات التلاعب المحتملة",
    "قدم تقرير كفاءة شامل",
    "اقترح معايير استهلاك مثالية",
  ],
}

type AIMode = "analyze" | "suggest" | "policy" | "definition"

const modeConfig = {
  analyze: { icon: TrendingUp, label: "تحليل البيانات", color: "text-info" },
  suggest: { icon: Lightbulb, label: "اقتراحات ذكية", color: "text-secondary" },
  policy: { icon: ShieldCheck, label: "صياغة سياسات", color: "text-primary" },
  definition: { icon: BookOpen, label: "تعريفات", color: "text-accent-foreground" },
}

export function FleetAIPanel({ context, activeTab }: FleetAIPanelProps) {
  const [open, setOpen] = useState(false)
  const [message, setMessage] = useState("")
  const [response, setResponse] = useState("")
  const [loading, setLoading] = useState(false)
  const [mode, setMode] = useState<AIMode>(activeTab === "policies" ? "policy" : "definition")

  const ask = async (q: string) => {
    const query = q || message
    if (!query.trim()) return
    setLoading(true)
    setResponse("")
    try {
      const { data, error } = await supabase.functions.invoke("fleet-ai", {
        body: { message: query, context, type: mode },
      })
      if (error) throw error
      if (data?.error) {
        toast.error(data.error)
      } else {
        setResponse(data?.response || "لا توجد إجابة")
      }
    } catch (e: any) {
      toast.error(e.message || "خطأ في الاتصال بالمساعد الذكي")
    } finally {
      setLoading(false)
      setMessage("")
    }
  }

  const questions = quickQuestions[activeTab] || quickQuestions.definitions

  return (
    <>
      <motion.div className="fixed bottom-6 left-6 z-50" whileHover={{ scale: 1.1 }} whileTap={{ scale: 0.95 }}>
        <Button
          onClick={() => setOpen(!open)}
          size="lg"
          className="rounded-full h-14 w-14 shadow-lg bg-gradient-to-br from-primary to-primary-dark hover:from-primary/90 hover:to-primary-dark/90"
        >
          {open ? <X className="h-6 w-6" /> : <Bot className="h-6 w-6" />}
        </Button>
      </motion.div>

      <AnimatePresence>
        {open && (
          <motion.div
            initial={{ opacity: 0, y: 40, scale: 0.9 }}
            animate={{ opacity: 1, y: 0, scale: 1 }}
            exit={{ opacity: 0, y: 40, scale: 0.9 }}
            className="fixed bottom-24 left-6 z-50 w-[420px] max-h-[75vh]"
          >
            <Card className="shadow-2xl border-primary/20 backdrop-blur-sm bg-background/95">
              <CardHeader className="pb-3 bg-gradient-to-r from-primary/10 to-secondary/5 rounded-t-lg">
                <CardTitle className="text-base flex items-center gap-2">
                  <Sparkles className="h-5 w-5 text-secondary" />
                  مساعد النقل الذكي
                  <Badge variant="outline" className="text-[10px] mr-auto">AI</Badge>
                </CardTitle>
              </CardHeader>
              <CardContent className="space-y-3">
                {/* Mode selector */}
                <div className="flex gap-1.5 flex-wrap">
                  {(Object.entries(modeConfig) as [AIMode, typeof modeConfig.analyze][]).map(([key, cfg]) => {
                    const Icon = cfg.icon
                    return (
                      <Button
                        key={key}
                        variant={mode === key ? "default" : "outline"}
                        size="sm"
                        className="text-[11px] h-7 gap-1"
                        onClick={() => setMode(key)}
                      >
                        <Icon className="h-3.5 w-3.5" />
                        {cfg.label}
                      </Button>
                    )
                  })}
                </div>

                {/* Quick questions */}
                <div className="flex flex-wrap gap-1.5">
                  {questions.map((q, i) => (
                    <motion.div key={i} initial={{ opacity: 0, y: 10 }} animate={{ opacity: 1, y: 0 }} transition={{ delay: i * 0.05 }}>
                      <Button variant="outline" size="sm" className="text-xs h-7" onClick={() => ask(q)} disabled={loading}>
                        {q}
                      </Button>
                    </motion.div>
                  ))}
                </div>

                {/* Input */}
                <div className="flex gap-2">
                  <Textarea
                    value={message}
                    onChange={e => setMessage(e.target.value)}
                    placeholder="اسأل عن إدارة النقل والمركبات..."
                    className="min-h-[60px] text-sm resize-none"
                    onKeyDown={e => e.key === "Enter" && !e.shiftKey && (e.preventDefault(), ask(message))}
                  />
                  <Button size="icon" onClick={() => ask(message)} disabled={loading || !message.trim()} className="shrink-0">
                    {loading ? <Loader2 className="h-4 w-4 animate-spin" /> : <Send className="h-4 w-4" />}
                  </Button>
                </div>

                {/* Response */}
                {(loading || response) && (
                  <ScrollArea className="max-h-[250px]">
                    <motion.div
                      initial={{ opacity: 0 }}
                      animate={{ opacity: 1 }}
                      className="bg-muted/50 rounded-lg p-3"
                    >
                      {loading ? (
                        <div className="flex items-center gap-2 text-sm text-muted-foreground">
                          <Loader2 className="h-4 w-4 animate-spin" /> جاري التحليل...
                        </div>
                      ) : (
                        <p className="text-sm whitespace-pre-wrap leading-relaxed">{response}</p>
                      )}
                    </motion.div>
                  </ScrollArea>
                )}
              </CardContent>
            </Card>
          </motion.div>
        )}
      </AnimatePresence>
    </>
  )
}
