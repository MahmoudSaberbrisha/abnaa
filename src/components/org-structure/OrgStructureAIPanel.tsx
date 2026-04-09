import { useState } from "react"
import { Button } from "@/components/ui/button"
import { Sheet, SheetContent, SheetHeader, SheetTitle } from "@/components/ui/sheet"
import { Sparkles, Brain, Users, Lightbulb, Loader2, Copy, Printer } from "lucide-react"
import { toast } from "@/components/ui/sonner"
import { ScrollArea } from "@/components/ui/scroll-area"
import ReactMarkdown from "react-markdown"

interface OrgNode {
  id: string
  title: string
  name: string
  department: string
  phone: string
  email: string
  level: "leadership" | "management" | "supervision" | "execution"
  parentId: string | null
}

const LEVEL_LABELS: Record<string, string> = {
  leadership: "قيادة",
  management: "إدارة",
  supervision: "إشراف",
  execution: "تنفيذ",
}

interface Props {
  open: boolean
  onOpenChange: (open: boolean) => void
  nodes: OrgNode[]
}

export function OrgStructureAIPanel({ open, onOpenChange, nodes }: Props) {
  const [result, setResult] = useState("")
  const [isLoading, setIsLoading] = useState(false)
  const [activeType, setActiveType] = useState<string | null>(null)

  const buildContext = () => {
    const stats = {
      total: nodes.length,
      leadership: nodes.filter(n => n.level === "leadership").length,
      management: nodes.filter(n => n.level === "management").length,
      supervision: nodes.filter(n => n.level === "supervision").length,
      execution: nodes.filter(n => n.level === "execution").length,
    }
    const departments = [...new Set(nodes.map(n => n.department))]
    const tree = nodes.map(n => {
      const parent = nodes.find(p => p.id === n.parentId)
      const childCount = nodes.filter(c => c.parentId === n.id).length
      return `- ${n.title} (${n.name}) | القسم: ${n.department} | المستوى: ${LEVEL_LABELS[n.level]} | يتبع: ${parent?.title || "—"} | عدد التابعين: ${childCount}`
    }).join("\n")

    return `## الهيكل التنظيمي الحالي

### الإحصائيات
- إجمالي الموظفين: ${stats.total}
- قيادة: ${stats.leadership} | إدارة: ${stats.management} | إشراف: ${stats.supervision} | تنفيذ: ${stats.execution}
- الأقسام: ${departments.join("، ")}

### تفاصيل الموظفين
${tree}`
  }

  const handleAnalyze = async (type: "analyze" | "suggest") => {
    setIsLoading(true)
    setActiveType(type)
    setResult("")

    try {
      const resp = await fetch(
        `${import.meta.env.VITE_SUPABASE_URL}/functions/v1/org-structure-ai`,
        {
          method: "POST",
          headers: {
            "Content-Type": "application/json",
            Authorization: `Bearer ${import.meta.env.VITE_SUPABASE_PUBLISHABLE_KEY}`,
          },
          body: JSON.stringify({ type, context: buildContext() }),
        }
      )

      if (!resp.ok) {
        const err = await resp.json().catch(() => ({}))
        throw new Error(err.error || "خطأ في الاتصال")
      }

      if (!resp.body) throw new Error("No stream body")

      const reader = resp.body.getReader()
      const decoder = new TextDecoder()
      let buffer = ""
      let accumulated = ""

      while (true) {
        const { done, value } = await reader.read()
        if (done) break
        buffer += decoder.decode(value, { stream: true })

        let newlineIndex: number
        while ((newlineIndex = buffer.indexOf("\n")) !== -1) {
          let line = buffer.slice(0, newlineIndex)
          buffer = buffer.slice(newlineIndex + 1)
          if (line.endsWith("\r")) line = line.slice(0, -1)
          if (!line.startsWith("data: ")) continue
          const jsonStr = line.slice(6).trim()
          if (jsonStr === "[DONE]") break
          try {
            const parsed = JSON.parse(jsonStr)
            const content = parsed.choices?.[0]?.delta?.content
            if (content) {
              accumulated += content
              setResult(accumulated)
            }
          } catch { /* partial */ }
        }
      }
    } catch (e: any) {
      toast.error(e.message || "حدث خطأ أثناء التحليل")
    } finally {
      setIsLoading(false)
    }
  }

  const handleCopy = () => {
    navigator.clipboard.writeText(result)
    toast.success("تم نسخ النتائج")
  }

  const handlePrint = () => {
    const w = window.open("", "_blank")
    if (!w) return
    w.document.write(`<!DOCTYPE html><html dir="rtl" lang="ar"><head><meta charset="UTF-8"><title>تحليل الهيكل التنظيمي</title>
    <style>body{font-family:'Cairo',sans-serif;padding:40px;line-height:1.8;color:#333}h1,h2,h3{color:#1a365d}table{width:100%;border-collapse:collapse;margin:16px 0}th,td{border:1px solid #ddd;padding:8px;text-align:right}th{background:#f5f5f5}</style></head>
    <body><h1>تحليل الهيكل التنظيمي</h1><div>${result.replace(/\n/g, "<br>")}</div></body></html>`)
    w.document.close()
    w.print()
  }

  return (
    <Sheet open={open} onOpenChange={onOpenChange}>
      <SheetContent side="left" className="w-[480px] sm:max-w-[480px] p-0 flex flex-col">
        <SheetHeader className="p-5 pb-3 border-b bg-gradient-to-l from-primary/5 to-secondary/5">
          <SheetTitle className="flex items-center gap-2 text-primary">
            <Sparkles className="h-5 w-5" />
            المساعد الذكي — الهيكل التنظيمي
          </SheetTitle>
        </SheetHeader>

        <div className="p-4 space-y-3 border-b">
          <div className="grid grid-cols-2 gap-2">
            <Button
              variant={activeType === "analyze" ? "default" : "outline"}
              className="gap-2"
              onClick={() => handleAnalyze("analyze")}
              disabled={isLoading}
            >
              {isLoading && activeType === "analyze" ? <Loader2 className="h-4 w-4 animate-spin" /> : <Brain className="h-4 w-4" />}
              تحليل الهيكل
            </Button>
            <Button
              variant={activeType === "suggest" ? "default" : "outline"}
              className="gap-2"
              onClick={() => handleAnalyze("suggest")}
              disabled={isLoading}
            >
              {isLoading && activeType === "suggest" ? <Loader2 className="h-4 w-4 animate-spin" /> : <Lightbulb className="h-4 w-4" />}
              اقتراحات تحسين
            </Button>
          </div>
          <div className="flex items-center gap-2 text-[11px] text-muted-foreground bg-muted/50 rounded-lg px-3 py-2">
            <Users className="h-3.5 w-3.5 shrink-0" />
            <span>يتم تحليل {nodes.length} موظف عبر {[...new Set(nodes.map(n => n.department))].length} قسم</span>
          </div>
        </div>

        <ScrollArea className="flex-1 p-4" dir="ltr">
          <div dir="rtl">
            {result ? (
              <div className="prose prose-sm max-w-none text-right leading-relaxed">
                <ReactMarkdown>{result}</ReactMarkdown>
              </div>
            ) : (
              <div className="text-center text-muted-foreground py-16 space-y-3">
                <Sparkles className="h-12 w-12 mx-auto text-primary/20" />
                <p className="text-sm">اختر نوع التحليل للبدء</p>
                <p className="text-xs">سيتم تحليل الهيكل التنظيمي الحالي وتقديم توصيات مبنية على أفضل الممارسات</p>
              </div>
            )}
          </div>
        </ScrollArea>

        {result && (
          <div className="border-t p-3 flex gap-2 justify-end">
            <Button variant="outline" size="sm" onClick={handleCopy} className="gap-1">
              <Copy className="h-3.5 w-3.5" /> نسخ
            </Button>
            <Button variant="outline" size="sm" onClick={handlePrint} className="gap-1">
              <Printer className="h-3.5 w-3.5" /> طباعة
            </Button>
          </div>
        )}
      </SheetContent>
    </Sheet>
  )
}
