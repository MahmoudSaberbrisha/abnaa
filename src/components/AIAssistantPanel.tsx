import { useState, useRef, useEffect } from "react";
import { Brain, X, TrendingUp, Lightbulb, FileText, Send, Loader2, Sparkles } from "lucide-react";
import { Button } from "@/components/ui/button";
import { Card, CardContent, CardHeader, CardTitle } from "@/components/ui/card";
import { Textarea } from "@/components/ui/textarea";
import { Badge } from "@/components/ui/badge";
import { ScrollArea } from "@/components/ui/scroll-area";
import { toast } from "@/components/ui/sonner";
import { motion, AnimatePresence } from "framer-motion";

type AIMode = "analyze" | "suggest" | "summarize";

interface AIMessage {
  role: "user" | "assistant";
  content: string;
  mode?: AIMode;
}

const modeConfig = {
  analyze: {
    icon: TrendingUp,
    label: "تحليل وتنبؤات",
    color: "text-blue-500",
    bgColor: "bg-blue-500/10",
    placeholder: "أدخل بيانات للتحليل... مثل: حلل حالة الأصول في قسم تقنية المعلومات",
  },
  suggest: {
    icon: Lightbulb,
    label: "اقتراحات ذكية",
    color: "text-amber-500",
    bgColor: "bg-amber-500/10",
    placeholder: "اطلب اقتراحات... مثل: اقترح أولويات الصيانة للشهر القادم",
  },
  summarize: {
    icon: FileText,
    label: "تلخيص التقارير",
    color: "text-emerald-500",
    bgColor: "bg-emerald-500/10",
    placeholder: "أدخل بيانات للتلخيص... مثل: لخص تقرير البلاغات لهذا الأسبوع",
  },
};

export function AIAssistantPanel() {
  const [isOpen, setIsOpen] = useState(false);
  const [mode, setMode] = useState<AIMode>("analyze");
  const [input, setInput] = useState("");
  const [messages, setMessages] = useState<AIMessage[]>([]);
  const [isLoading, setIsLoading] = useState(false);
  const scrollRef = useRef<HTMLDivElement>(null);
  const config = modeConfig[mode];

  useEffect(() => {
    if (scrollRef.current) {
      scrollRef.current.scrollTop = scrollRef.current.scrollHeight;
    }
  }, [messages]);

  const handleSend = async () => {
    if (!input.trim() || isLoading) return;

    const userMsg: AIMessage = { role: "user", content: input.trim(), mode };
    setMessages((prev) => [...prev, userMsg]);
    setInput("");
    setIsLoading(true);

    let assistantContent = "";

    try {
      const resp = await fetch(
        `${import.meta.env.VITE_SUPABASE_URL}/functions/v1/ai-assistant`,
        {
          method: "POST",
          headers: {
            "Content-Type": "application/json",
            Authorization: `Bearer ${import.meta.env.VITE_SUPABASE_PUBLISHABLE_KEY}`,
          },
          body: JSON.stringify({ type: mode, context: input.trim() }),
        }
      );

      if (!resp.ok) {
        const errData = await resp.json().catch(() => ({ error: "خطأ غير متوقع" }));
        throw new Error(errData.error || `HTTP ${resp.status}`);
      }

      if (!resp.body) throw new Error("لا يوجد استجابة");

      const reader = resp.body.getReader();
      const decoder = new TextDecoder();
      let textBuffer = "";

      const upsert = (chunk: string) => {
        assistantContent += chunk;
        setMessages((prev) => {
          const last = prev[prev.length - 1];
          if (last?.role === "assistant") {
            return prev.map((m, i) =>
              i === prev.length - 1 ? { ...m, content: assistantContent } : m
            );
          }
          return [...prev, { role: "assistant", content: assistantContent, mode }];
        });
      };

      while (true) {
        const { done, value } = await reader.read();
        if (done) break;
        textBuffer += decoder.decode(value, { stream: true });

        let newlineIndex: number;
        while ((newlineIndex = textBuffer.indexOf("\n")) !== -1) {
          let line = textBuffer.slice(0, newlineIndex);
          textBuffer = textBuffer.slice(newlineIndex + 1);
          if (line.endsWith("\r")) line = line.slice(0, -1);
          if (line.startsWith(":") || line.trim() === "") continue;
          if (!line.startsWith("data: ")) continue;
          const jsonStr = line.slice(6).trim();
          if (jsonStr === "[DONE]") break;
          try {
            const parsed = JSON.parse(jsonStr);
            const content = parsed.choices?.[0]?.delta?.content;
            if (content) upsert(content);
          } catch {
            textBuffer = line + "\n" + textBuffer;
            break;
          }
        }
      }
    } catch (e: any) {
      console.error("AI error:", e);
      toast.error(e.message || "حدث خطأ في الذكاء الاصطناعي");
      if (!assistantContent) {
        setMessages((prev) => [
          ...prev,
          { role: "assistant", content: "⚠️ " + (e.message || "حدث خطأ، حاول مرة أخرى"), mode },
        ]);
      }
    } finally {
      setIsLoading(false);
    }
  };

  return (
    <>
      {/* Floating Button */}
      <AnimatePresence>
        {!isOpen && (
          <motion.div
            initial={{ scale: 0, opacity: 0 }}
            animate={{ scale: 1, opacity: 1 }}
            exit={{ scale: 0, opacity: 0 }}
            className="fixed bottom-6 left-6 z-50"
          >
            <Button
              onClick={() => setIsOpen(true)}
              className="h-14 w-14 rounded-full shadow-lg bg-primary hover:bg-primary/90 p-0"
            >
              <Sparkles className="h-6 w-6" />
            </Button>
          </motion.div>
        )}
      </AnimatePresence>

      {/* Panel */}
      <AnimatePresence>
        {isOpen && (
          <motion.div
            initial={{ opacity: 0, y: 40, scale: 0.95 }}
            animate={{ opacity: 1, y: 0, scale: 1 }}
            exit={{ opacity: 0, y: 40, scale: 0.95 }}
            transition={{ type: "spring", damping: 25, stiffness: 300 }}
            className="fixed bottom-6 left-6 z-50 w-[420px] max-h-[600px]"
          >
            <Card className="shadow-2xl border-border/50 overflow-hidden" dir="rtl">
              <CardHeader className="pb-3 bg-gradient-to-l from-primary/5 to-primary/10">
                <div className="grid grid-cols-[1fr_auto] items-center">
                  <CardTitle className="grid grid-flow-col auto-cols-max items-center gap-2 text-base">
                    <Brain className="h-5 w-5 text-primary" />
                    المساعد الذكي
                  </CardTitle>
                  <Button variant="ghost" size="icon" onClick={() => setIsOpen(false)} className="h-8 w-8">
                    <X className="h-4 w-4" />
                  </Button>
                </div>

                {/* Mode Tabs */}
                <div className="grid grid-cols-3 gap-1.5 mt-2">
                  {(Object.keys(modeConfig) as AIMode[]).map((m) => {
                    const cfg = modeConfig[m];
                    const Icon = cfg.icon;
                    return (
                      <button
                        key={m}
                        onClick={() => setMode(m)}
                        className={`grid place-items-center gap-1 py-2 px-2 rounded-lg text-xs font-medium transition-all ${
                          mode === m
                            ? `${cfg.bgColor} ${cfg.color} ring-1 ring-current/20`
                            : "hover:bg-muted/50 text-muted-foreground"
                        }`}
                      >
                        <Icon className="h-4 w-4" />
                        {cfg.label}
                      </button>
                    );
                  })}
                </div>
              </CardHeader>

              <CardContent className="p-0">
                {/* Messages */}
                <ScrollArea className="h-[320px] p-4" ref={scrollRef}>
                  {messages.length === 0 ? (
                    <div className="grid place-items-center h-full text-center text-muted-foreground text-sm py-12">
                      <Sparkles className="h-10 w-10 mb-3 text-primary/30" />
                      <p>مرحباً! اختر نوع المساعدة ثم اكتب استفسارك</p>
                    </div>
                  ) : (
                    <div className="space-y-3">
                      {messages.map((msg, i) => (
                        <div
                          key={i}
                          className={`grid gap-1 ${msg.role === "user" ? "justify-items-start" : "justify-items-end"}`}
                        >
                          {msg.role === "assistant" && msg.mode && (
                            <Badge variant="secondary" className="text-[10px] px-1.5 py-0">
                              {modeConfig[msg.mode].label}
                            </Badge>
                          )}
                          <div
                            className={`rounded-xl px-3 py-2 text-sm max-w-[90%] whitespace-pre-wrap leading-relaxed ${
                              msg.role === "user"
                                ? "bg-primary text-primary-foreground"
                                : "bg-muted text-foreground"
                            }`}
                          >
                            {msg.content}
                          </div>
                        </div>
                      ))}
                      {isLoading && !messages.find((m, i) => i === messages.length - 1 && m.role === "assistant") && (
                        <div className="grid justify-items-end">
                          <div className="bg-muted rounded-xl px-3 py-2">
                            <Loader2 className="h-4 w-4 animate-spin text-muted-foreground" />
                          </div>
                        </div>
                      )}
                    </div>
                  )}
                </ScrollArea>

                {/* Input */}
                <div className="p-3 border-t border-border bg-card">
                  <div className="grid grid-cols-[1fr_auto] gap-2 items-end">
                    <Textarea
                      value={input}
                      onChange={(e) => setInput(e.target.value)}
                      placeholder={config.placeholder}
                      className="min-h-[44px] max-h-[100px] resize-none text-sm"
                      onKeyDown={(e) => {
                        if (e.key === "Enter" && !e.shiftKey) {
                          e.preventDefault();
                          handleSend();
                        }
                      }}
                    />
                    <Button
                      size="icon"
                      onClick={handleSend}
                      disabled={!input.trim() || isLoading}
                      className="h-[44px] w-[44px]"
                    >
                      {isLoading ? <Loader2 className="h-4 w-4 animate-spin" /> : <Send className="h-4 w-4" />}
                    </Button>
                  </div>
                </div>
              </CardContent>
            </Card>
          </motion.div>
        )}
      </AnimatePresence>
    </>
  );
}
