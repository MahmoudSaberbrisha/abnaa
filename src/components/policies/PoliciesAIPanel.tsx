import { useState, useRef } from "react"
import { Sheet, SheetContent, SheetHeader, SheetTitle } from "@/components/ui/sheet"
import { Button } from "@/components/ui/button"
import { Textarea } from "@/components/ui/textarea"
import { ScrollArea } from "@/components/ui/scroll-area"
import { Badge } from "@/components/ui/badge"
import { Sparkles, Send, Bot, User, Shield, FileCheck, DollarSign, Loader2 } from "lucide-react"
import { supabase } from "@/integrations/supabase/client"

interface PoliciesAIProps {
  open: boolean
  onOpenChange: (open: boolean) => void
  policiesCount: number
  doaCount: number
}

interface Message {
  role: "user" | "assistant"
  content: string
}

const quickPrompts = [
  { label: "تحليل فجوات السياسات", icon: Shield, prompt: "قم بتحليل شامل لفجوات السياسات واللوائح الحالية وحدد المجالات التي تحتاج لإضافة سياسات جديدة وفق المعايير الدولية" },
  { label: "مراجعة مصفوفة الصلاحيات", icon: DollarSign, prompt: "راجع مصفوفة الصلاحيات المالية وقدم توصيات لتحسين فصل المهام ومنع تضارب المصالح وفق معايير الحوكمة" },
  { label: "اقتراح سياسات جديدة", icon: FileCheck, prompt: "اقترح سياسات ولوائح جديدة ضرورية لمنظمة تشغيلية حديثة بناءً على أفضل الممارسات العالمية" },
]

export function PoliciesAIPanel({ open, onOpenChange, policiesCount, doaCount }: PoliciesAIProps) {
  const [messages, setMessages] = useState<Message[]>([])
  const [input, setInput] = useState("")
  const [loading, setLoading] = useState(false)
  const scrollRef = useRef<HTMLDivElement>(null)

  const sendMessage = async (text: string) => {
    if (!text.trim() || loading) return
    const userMsg: Message = { role: "user", content: text }
    setMessages(prev => [...prev, userMsg])
    setInput("")
    setLoading(true)

    try {
      const systemPrompt = `أنت مستشار متخصص في الحوكمة والسياسات التنظيمية ومصفوفات الصلاحيات المالية (Delegation of Authority).
لديك خبرة في معايير ISO 9001، COSO، SOX compliance، وأفضل ممارسات الحوكمة المؤسسية.
المنظمة لديها حالياً ${policiesCount} لائحة/سياسة و ${doaCount} صف في مصفوفة الصلاحيات.
أجب بالعربية بشكل مهني ومفصل مع تقديم توصيات عملية قابلة للتطبيق.`

      const { data, error } = await supabase.functions.invoke("org-structure-ai", {
        body: {
          messages: [
            { role: "system", content: systemPrompt },
            ...messages.map(m => ({ role: m.role, content: m.content })),
            { role: "user", content: text }
          ]
        }
      })

      const reply = data?.choices?.[0]?.message?.content || data?.response || "عذراً، لم أتمكن من معالجة طلبك. حاول مرة أخرى."
      setMessages(prev => [...prev, { role: "assistant", content: reply }])
    } catch {
      setMessages(prev => [...prev, { role: "assistant", content: "حدث خطأ في الاتصال. يرجى المحاولة لاحقاً." }])
    } finally {
      setLoading(false)
      setTimeout(() => scrollRef.current?.scrollTo({ top: scrollRef.current.scrollHeight, behavior: "smooth" }), 100)
    }
  }

  return (
    <Sheet open={open} onOpenChange={onOpenChange}>
      <SheetContent side="left" className="w-[420px] sm:w-[480px] p-0" dir="rtl">
        <SheetHeader className="p-4 border-b bg-gradient-to-l from-primary/5 to-secondary/5">
          <SheetTitle className="grid grid-flow-col auto-cols-max items-center gap-2 text-base">
            <div className="w-8 h-8 rounded-lg bg-gradient-to-br from-primary to-secondary grid place-items-center">
              <Sparkles className="h-4 w-4 text-white" />
            </div>
            مساعد الحوكمة والسياسات
          </SheetTitle>
        </SheetHeader>

        <div className="grid grid-rows-[1fr_auto] h-[calc(100vh-80px)]">
          <ScrollArea ref={scrollRef} className="p-4" dir="ltr">
            <div className="space-y-4" dir="rtl">
              {messages.length === 0 && (
                <div className="space-y-3">
                  <p className="text-sm text-muted-foreground text-center py-4">اختر سؤالاً سريعاً أو اكتب استفسارك</p>
                  {quickPrompts.map((qp, i) => (
                    <button
                      key={i}
                      onClick={() => sendMessage(qp.prompt)}
                      className="w-full grid grid-cols-[auto_1fr] items-center gap-3 p-3 rounded-xl border border-border/60 bg-card hover:bg-muted/50 hover:border-primary/30 transition-all text-right"
                    >
                      <div className="w-9 h-9 rounded-lg bg-primary/10 grid place-items-center">
                        <qp.icon className="h-4 w-4 text-primary" />
                      </div>
                      <span className="text-sm font-medium">{qp.label}</span>
                    </button>
                  ))}
                </div>
              )}

              {messages.map((msg, i) => (
                <div key={i} className={`grid grid-cols-[auto_1fr] gap-2 ${msg.role === "user" ? "" : ""}`}>
                  <div className={`w-7 h-7 rounded-lg grid place-items-center mt-0.5 ${msg.role === "user" ? "bg-secondary/20" : "bg-primary/10"}`}>
                    {msg.role === "user" ? <User className="h-3.5 w-3.5 text-secondary-dark" /> : <Bot className="h-3.5 w-3.5 text-primary" />}
                  </div>
                  <div className={`rounded-xl p-3 text-sm leading-relaxed ${msg.role === "user" ? "bg-secondary/10 border border-secondary/20" : "bg-muted/50 border border-border/40"}`}>
                    <div className="whitespace-pre-wrap">{msg.content}</div>
                  </div>
                </div>
              ))}

              {loading && (
                <div className="grid grid-cols-[auto_1fr] gap-2">
                  <div className="w-7 h-7 rounded-lg bg-primary/10 grid place-items-center">
                    <Bot className="h-3.5 w-3.5 text-primary" />
                  </div>
                  <div className="rounded-xl p-3 bg-muted/50 border border-border/40">
                    <Loader2 className="h-4 w-4 animate-spin text-primary" />
                  </div>
                </div>
              )}
            </div>
          </ScrollArea>

          <div className="p-3 border-t bg-card" dir="rtl">
            <div className="grid grid-cols-[1fr_auto] gap-2">
              <Textarea
                value={input}
                onChange={e => setInput(e.target.value)}
                placeholder="اكتب استفسارك عن السياسات والحوكمة..."
                className="min-h-[40px] max-h-[100px] resize-none text-sm"
                onKeyDown={e => { if (e.key === "Enter" && !e.shiftKey) { e.preventDefault(); sendMessage(input) } }}
              />
              <Button size="icon" onClick={() => sendMessage(input)} disabled={!input.trim() || loading} className="h-10 w-10 rounded-xl">
                <Send className="h-4 w-4" />
              </Button>
            </div>
          </div>
        </div>
      </SheetContent>
    </Sheet>
  )
}
