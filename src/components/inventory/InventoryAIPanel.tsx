import { useState } from "react"
import { motion, AnimatePresence } from "framer-motion"
import { Bot, Send, Loader2, Sparkles, X } from "lucide-react"
import { Button } from "@/components/ui/button"
import { Textarea } from "@/components/ui/textarea"
import { Card, CardContent, CardHeader, CardTitle } from "@/components/ui/card"
import { Badge } from "@/components/ui/badge"
import { supabase } from "@/integrations/supabase/client"
import { toast } from "@/components/ui/sonner"

interface InventoryAIPanelProps {
  context: string
}

const quickQuestions = [
  "حلل تصنيف ABC للأصناف",
  "احسب معدل دوران المخزون",
  "ما الأصناف الراكدة؟",
  "اقترح تحسين مستويات ROP",
  "احسب EOQ للأصناف الحرجة",
  "حلل كفاءة المستودعات",
]

export function InventoryAIPanel({ context }: InventoryAIPanelProps) {
  const [open, setOpen] = useState(false)
  const [message, setMessage] = useState("")
  const [response, setResponse] = useState("")
  const [loading, setLoading] = useState(false)

  const ask = async (q: string) => {
    const query = q || message
    if (!query.trim()) return
    setLoading(true)
    setResponse("")
    try {
      const { data, error } = await supabase.functions.invoke("inventory-ai", {
        body: { message: query, context },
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

  return (
    <>
      <motion.div className="fixed bottom-6 left-6 z-50" whileHover={{ scale: 1.1 }} whileTap={{ scale: 0.95 }}>
        <Button
          onClick={() => setOpen(!open)}
          size="lg"
          className="rounded-full h-14 w-14 shadow-lg bg-gradient-to-br from-primary to-primary/80 hover:from-primary/90 hover:to-primary/70"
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
              <CardHeader className="pb-3 bg-gradient-to-r from-primary/10 to-transparent rounded-t-lg">
                <CardTitle className="text-base flex items-center gap-2">
                  <Sparkles className="h-5 w-5 text-primary" />
                  مساعد المخزون الذكي
                  <Badge variant="outline" className="text-[10px] mr-auto">AI</Badge>
                </CardTitle>
              </CardHeader>
              <CardContent className="space-y-3">
                <div className="flex flex-wrap gap-1.5">
                  {quickQuestions.map((q, i) => (
                    <motion.div key={i} initial={{ opacity: 0, y: 10 }} animate={{ opacity: 1, y: 0 }} transition={{ delay: i * 0.04 }}>
                      <Button variant="outline" size="sm" className="text-xs h-7" onClick={() => ask(q)} disabled={loading}>
                        {q}
                      </Button>
                    </motion.div>
                  ))}
                </div>

                <div className="flex gap-2">
                  <Textarea
                    value={message}
                    onChange={e => setMessage(e.target.value)}
                    placeholder="اسأل عن المخزون..."
                    className="min-h-[60px] text-sm resize-none"
                    onKeyDown={e => e.key === "Enter" && !e.shiftKey && (e.preventDefault(), ask(message))}
                  />
                  <Button size="icon" onClick={() => ask(message)} disabled={loading || !message.trim()} className="shrink-0">
                    {loading ? <Loader2 className="h-4 w-4 animate-spin" /> : <Send className="h-4 w-4" />}
                  </Button>
                </div>

                {(loading || response) && (
                  <motion.div
                    initial={{ opacity: 0 }}
                    animate={{ opacity: 1 }}
                    className="bg-muted/50 rounded-lg p-3 max-h-[280px] overflow-y-auto"
                  >
                    {loading ? (
                      <div className="flex items-center gap-2 text-sm text-muted-foreground">
                        <Loader2 className="h-4 w-4 animate-spin" /> جاري التحليل...
                      </div>
                    ) : (
                      <p className="text-sm whitespace-pre-wrap leading-relaxed">{response}</p>
                    )}
                  </motion.div>
                )}
              </CardContent>
            </Card>
          </motion.div>
        )}
      </AnimatePresence>
    </>
  )
}
