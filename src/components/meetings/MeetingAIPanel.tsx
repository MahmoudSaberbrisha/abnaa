import { useState } from "react";
import { Button } from "@/components/ui/button";
import { Card, CardContent } from "@/components/ui/card";
import { Textarea } from "@/components/ui/textarea";
import { Badge } from "@/components/ui/badge";
import { toast } from "@/components/ui/sonner";
import { cn } from "@/lib/utils";
import ReactMarkdown from "react-markdown";
import {
  Brain, Sparkles, ListChecks, FileText, MessageSquare, Send, Loader2, X
} from "lucide-react";

interface Props {
  open: boolean;
  onClose: () => void;
  context?: {
    unit?: string;
    meetingType?: string;
    subject?: string;
    agenda?: string;
    agendaItems?: any[];
    decisions?: any[];
    activeField?: string | null;
  };
  onApplyAgenda?: (text: string) => void;
  onApplyDecisions?: (text: string) => void;
  onApplyToField?: (field: string, value: string) => void;
}

const CHAT_URL = `${import.meta.env.VITE_SUPABASE_URL}/functions/v1/meetings-ai`;

const quickActions = [
  { id: "suggest_agenda", label: "اقتراح بنود جدول أعمال", icon: ListChecks, color: "text-primary" },
  { id: "suggest_agenda_item", label: "اقتراح بند محدد", icon: Sparkles, color: "text-amber-500" },
  { id: "suggest_decisions", label: "اقتراح قرارات", icon: Sparkles, color: "text-amber-500" },
  { id: "improve_notes", label: "تحسين الصياغة", icon: FileText, color: "text-info" },
  { id: "summary", label: "ملخص تنفيذي", icon: Brain, color: "text-success" },
];

export function MeetingAIPanel({ open, onClose, context, onApplyAgenda, onApplyDecisions, onApplyToField }: Props) {
  const [response, setResponse] = useState("");
  const [isLoading, setIsLoading] = useState(false);
  const [customPrompt, setCustomPrompt] = useState("");
  const [activeAction, setActiveAction] = useState<string | null>(null);

  const streamAI = async (type: string, extraContext?: any) => {
    setIsLoading(true);
    setResponse("");
    setActiveAction(type);

    try {
      const resp = await fetch(CHAT_URL, {
        method: "POST",
        headers: {
          "Content-Type": "application/json",
          Authorization: `Bearer ${import.meta.env.VITE_SUPABASE_PUBLISHABLE_KEY}`,
        },
        body: JSON.stringify({ type, context: { ...context, ...extraContext } }),
      });

      if (resp.status === 429) { toast.error("تم تجاوز حد الطلبات، حاول لاحقاً"); setIsLoading(false); return; }
      if (resp.status === 402) { toast.error("يرجى شحن رصيد الذكاء الاصطناعي"); setIsLoading(false); return; }
      if (!resp.ok || !resp.body) { toast.error("خطأ في خدمة الذكاء الاصطناعي"); setIsLoading(false); return; }

      const reader = resp.body.getReader();
      const decoder = new TextDecoder();
      let buffer = "";
      let fullText = "";

      while (true) {
        const { done, value } = await reader.read();
        if (done) break;
        buffer += decoder.decode(value, { stream: true });

        let newlineIndex: number;
        while ((newlineIndex = buffer.indexOf("\n")) !== -1) {
          let line = buffer.slice(0, newlineIndex);
          buffer = buffer.slice(newlineIndex + 1);
          if (line.endsWith("\r")) line = line.slice(0, -1);
          if (!line.startsWith("data: ")) continue;
          const jsonStr = line.slice(6).trim();
          if (jsonStr === "[DONE]") break;
          try {
            const parsed = JSON.parse(jsonStr);
            const content = parsed.choices?.[0]?.delta?.content;
            if (content) { fullText += content; setResponse(fullText); }
          } catch {}
        }
      }
    } catch (e) {
      toast.error("خطأ في الاتصال بالذكاء الاصطناعي");
    } finally {
      setIsLoading(false);
    }
  };

  const handleCustomSend = () => {
    if (!customPrompt.trim()) return;
    streamAI("custom", { message: customPrompt });
    setCustomPrompt("");
  };

  if (!open) return null;

  return (
    <Card className="rounded-xl border-primary/20 bg-gradient-to-b from-primary/5 to-background shadow-lg">
      <CardContent className="p-4 space-y-4">
        <div className="flex items-center justify-between">
          <div className="flex items-center gap-2">
            <div className="w-8 h-8 rounded-lg bg-primary/10 flex items-center justify-center">
              <Brain className="h-4 w-4 text-primary" />
            </div>
            <div>
              <h3 className="text-sm font-extrabold text-foreground">مساعد الاجتماعات الذكي</h3>
              <p className="text-[10px] text-muted-foreground">مدعوم بالذكاء الاصطناعي</p>
            </div>
          </div>
          <Button variant="ghost" size="icon" className="h-7 w-7" onClick={onClose}>
            <X className="h-4 w-4" />
          </Button>
        </div>

        {/* Active Field Indicator */}
        {context?.activeField && (
          <div className="rounded-lg bg-amber-500/10 border border-amber-500/30 p-2.5 text-xs text-amber-700 font-bold flex items-center gap-2">
            <Sparkles className="h-3.5 w-3.5 text-amber-500" />
            {context.activeField === "opening_notes" ? "اقتراح نص افتتاحي" :
             context.activeField === "closing_notes" ? "اقتراح نص ختامي" :
             context.activeField.startsWith("agenda_item_") ? "اقتراح محتوى بند" : "اقتراح"}
            <Button size="sm" variant="outline" className="mr-auto h-6 text-[10px] rounded-md" disabled={isLoading}
              onClick={() => streamAI("field_suggestion", { targetField: context.activeField })}>
              توليد
            </Button>
          </div>
        )}

        {/* Quick Actions */}
        <div className="grid grid-cols-2 gap-2">
          {quickActions.map(action => (
            <Button
              key={action.id}
              variant="outline"
              size="sm"
              disabled={isLoading}
              onClick={() => streamAI(action.id)}
              className={cn(
                "gap-1.5 text-xs font-bold rounded-lg h-9 justify-start",
                activeAction === action.id && isLoading && "border-primary bg-primary/5"
              )}
            >
              <action.icon className={cn("h-3.5 w-3.5", action.color)} />
              {action.label}
            </Button>
          ))}
        </div>

        {/* Custom Prompt */}
        <div className="flex gap-2">
          <Textarea
            value={customPrompt}
            onChange={e => setCustomPrompt(e.target.value)}
            placeholder="اسأل المساعد الذكي..."
            rows={2}
            className="rounded-lg text-xs resize-none"
            onKeyDown={e => { if (e.key === "Enter" && !e.shiftKey) { e.preventDefault(); handleCustomSend(); } }}
          />
          <Button
            size="icon"
            disabled={isLoading || !customPrompt.trim()}
            onClick={handleCustomSend}
            className="h-auto rounded-lg"
          >
            {isLoading ? <Loader2 className="h-4 w-4 animate-spin" /> : <Send className="h-4 w-4" />}
          </Button>
        </div>

        {/* Response */}
        {(response || isLoading) && (
          <div className="rounded-lg bg-muted/50 p-3 max-h-[300px] overflow-y-auto">
            {isLoading && !response && (
              <div className="flex items-center gap-2 text-xs text-muted-foreground">
                <Loader2 className="h-3.5 w-3.5 animate-spin" />
                جارٍ التحليل...
              </div>
            )}
            {response && (
              <div className="prose prose-sm max-w-none text-xs leading-relaxed text-foreground" dir="rtl">
                <ReactMarkdown>{response}</ReactMarkdown>
              </div>
            )}
          </div>
        )}

        {/* Apply buttons */}
        {response && !isLoading && (
          <div className="flex flex-wrap gap-2">
            {activeAction === "suggest_agenda" && onApplyAgenda && (
              <Button size="sm" variant="outline" onClick={() => { onApplyAgenda(response); toast.success("تم تطبيق جدول الأعمال"); }} className="gap-1.5 text-xs font-bold rounded-lg">
                <ListChecks className="h-3.5 w-3.5" /> تطبيق على جدول الأعمال
              </Button>
            )}
            {activeAction === "field_suggestion" && context?.activeField && onApplyToField && (
              <Button size="sm" variant="default" onClick={() => { onApplyToField(context.activeField!, response); toast.success("تم تطبيق الاقتراح"); }} className="gap-1.5 text-xs font-bold rounded-lg">
                <Sparkles className="h-3.5 w-3.5" /> تطبيق الاقتراح
              </Button>
            )}
            <Button size="sm" variant="ghost" onClick={() => { navigator.clipboard.writeText(response); toast.success("تم النسخ"); }} className="gap-1.5 text-xs font-bold rounded-lg">
              نسخ النتيجة
            </Button>
          </div>
        )}
      </CardContent>
    </Card>
  );
}
