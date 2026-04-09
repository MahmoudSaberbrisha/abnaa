import { useState, useRef, useEffect } from "react"
import { Brain, X, Send, Loader2, Sparkles, TrendingUp, Lightbulb, Target } from "lucide-react"
import { Button } from "@/components/ui/button"
import { Card, CardContent, CardHeader, CardTitle } from "@/components/ui/card"
import { Textarea } from "@/components/ui/textarea"
import { Badge } from "@/components/ui/badge"
import { ScrollArea } from "@/components/ui/scroll-area"
import { toast } from "@/components/ui/sonner"
import { motion, AnimatePresence } from "framer-motion"
import { supabase } from "@/integrations/supabase/client"
import ReactMarkdown from "react-markdown"

interface AIMessage {
  role: "user" | "assistant"
  content: string
}

interface StatsContext {
  totalVisits: number
  thisMonth: number
  today: number
  inside: number
  donors: number
  partners: number
  delegations: number
  vips: number
  conversionRate: string
  avgRating: string
  typeDistribution?: string
  resultDistribution?: string
}

interface Props {
  stats: StatsContext
}

const quickActions = [
  { label: "تحليل شامل", type: "dashboard_analysis", icon: TrendingUp },
  { label: "تحسين التحويل", type: "conversion_optimization", icon: Target },
  { label: "تنبؤات الزوار", type: "visitor_forecast", icon: Lightbulb },
]

export function VisitorAIPanel({ stats }: Props) {
  const [isOpen, setIsOpen] = useState(false)
  const [messages, setMessages] = useState<AIMessage[]>([])
  const [input, setInput] = useState("")
  const [isLoading, setIsLoading] = useState(false)
  const scrollRef = useRef<HTMLDivElement>(null)

  useEffect(() => {
    if (scrollRef.current) scrollRef.current.scrollTop = scrollRef.current.scrollHeight
  }, [messages])

  const callAI = async (type: string, extraContext: Record<string, any> = {}) => {
    setIsLoading(true)
    try {
      const context = { ...stats, ...extraContext }
      const { data, error } = await supabase.functions.invoke("visitors-ai", {
        body: { type, context },
      })
      if (error) throw error
      const result = data?.result || "لم أتمكن من إنشاء الرد."
      setMessages(prev => [...prev, { role: "assistant", content: result }])
    } catch (err: any) {
      toast.error("فشل الاتصال بالمساعد الذكي", { description: err.message })
      setMessages(prev => [...prev, { role: "assistant", content: "عذراً، حدث خطأ أثناء التحليل. يرجى المحاولة مرة أخرى." }])
    } finally {
      setIsLoading(false)
    }
  }

  const handleQuickAction = (type: string, label: string) => {
    setMessages(prev => [...prev, { role: "user", content: label }])
    callAI(type)
  }

  const handleSend = () => {
    if (!input.trim()) return
    const question = input.trim()
    setInput("")
    setMessages(prev => [...prev, { role: "user", content: question }])
    callAI("custom_query", { question })
  }

  return (
    <>
      {/* Floating trigger */}
      <AnimatePresence>
        {!isOpen && (
          <motion.div initial={{ scale: 0 }} animate={{ scale: 1 }} exit={{ scale: 0 }}
            className="fixed bottom-6 start-6 z-50">
            <Button onClick={() => setIsOpen(true)} size="lg"
              className="rounded-full w-14 h-14 shadow-xl bg-gradient-to-br from-primary to-primary/80 hover:from-primary/90 hover:to-primary/70">
              <Sparkles className="h-6 w-6" />
            </Button>
          </motion.div>
        )}
      </AnimatePresence>

      {/* Panel */}
      <AnimatePresence>
        {isOpen && (
          <motion.div
            initial={{ opacity: 0, x: -300 }} animate={{ opacity: 1, x: 0 }} exit={{ opacity: 0, x: -300 }}
            transition={{ type: "spring", damping: 25 }}
            className="fixed bottom-6 start-6 z-50 w-[400px] max-h-[600px] flex flex-col"
          >
            <Card className="flex flex-col h-[580px] shadow-2xl border-primary/20">
              <CardHeader className="pb-2 flex flex-row items-center justify-between">
                <div className="flex items-center gap-2">
                  <div className="w-8 h-8 rounded-lg bg-gradient-to-br from-primary to-primary/80 flex items-center justify-center">
                    <Brain className="h-4 w-4 text-primary-foreground" />
                  </div>
                  <div>
                    <CardTitle className="text-sm">مساعد الزوار الذكي</CardTitle>
                    <p className="text-xs text-muted-foreground">تحليلات وتوصيات مدعومة بالذكاء الاصطناعي</p>
                  </div>
                </div>
                <Button variant="ghost" size="icon" onClick={() => setIsOpen(false)} className="h-7 w-7">
                  <X className="h-4 w-4" />
                </Button>
              </CardHeader>

              <CardContent className="flex-1 flex flex-col gap-2 p-3 overflow-hidden">
                {/* Quick actions */}
                {messages.length === 0 && (
                  <div className="space-y-2">
                    <p className="text-xs text-muted-foreground text-center">اختر تحليل سريع أو اطرح سؤالك</p>
                    <div className="grid grid-cols-1 gap-2">
                      {quickActions.map(action => (
                        <Button key={action.type} variant="outline" size="sm"
                          className="justify-start gap-2 h-auto py-2.5 text-xs"
                          onClick={() => handleQuickAction(action.type, action.label)}
                          disabled={isLoading}>
                          <action.icon className="h-4 w-4 text-primary" />
                          {action.label}
                        </Button>
                      ))}
                    </div>
                  </div>
                )}

                {/* Messages */}
                <ScrollArea className="flex-1" ref={scrollRef}>
                  <div className="space-y-3 pb-2">
                    {messages.map((msg, i) => (
                      <div key={i} className={`flex ${msg.role === "user" ? "justify-end" : "justify-start"}`}>
                        <div className={`max-w-[90%] rounded-xl px-3 py-2 text-sm ${
                          msg.role === "user"
                            ? "bg-primary text-primary-foreground"
                            : "bg-muted"
                        }`}>
                          {msg.role === "assistant" ? (
                            <div className="prose prose-sm max-w-none dark:prose-invert">
                              <ReactMarkdown>{msg.content}</ReactMarkdown>
                            </div>
                          ) : msg.content}
                        </div>
                      </div>
                    ))}
                    {isLoading && (
                      <div className="flex justify-start">
                        <div className="bg-muted rounded-xl px-4 py-3 flex items-center gap-2">
                          <Loader2 className="h-4 w-4 animate-spin text-primary" />
                          <span className="text-sm text-muted-foreground">جاري التحليل...</span>
                        </div>
                      </div>
                    )}
                  </div>
                </ScrollArea>

                {/* Input */}
                <div className="flex gap-2 pt-2 border-t">
                  <Textarea
                    value={input}
                    onChange={e => setInput(e.target.value)}
                    placeholder="اطرح سؤالك عن بيانات الزوار..."
                    className="min-h-[40px] max-h-[80px] resize-none text-sm"
                    onKeyDown={e => { if (e.key === "Enter" && !e.shiftKey) { e.preventDefault(); handleSend() } }}
                  />
                  <Button size="icon" onClick={handleSend} disabled={!input.trim() || isLoading} className="shrink-0">
                    <Send className="h-4 w-4" />
                  </Button>
                </div>
              </CardContent>
            </Card>
          </motion.div>
        )}
      </AnimatePresence>
    </>
  )
}
