import { useState } from "react"
import { Dialog, DialogContent, DialogHeader, DialogTitle, DialogFooter } from "@/components/ui/dialog"
import { Button } from "@/components/ui/button"
import { Textarea } from "@/components/ui/textarea"
import { Badge } from "@/components/ui/badge"
import { Card, CardContent } from "@/components/ui/card"
import { Separator } from "@/components/ui/separator"
import { toast } from "@/components/ui/sonner"
import { Sparkles, Loader2, Copy, FileText, CheckCircle2 } from "lucide-react"
import { supabase } from "@/integrations/supabase/client"
import { TemplateField } from "./types"

interface TemplateAIResult {
  name?: string
  code?: string
  description?: string
  fields?: TemplateField[]
  signatories?: string[]
}

interface TemplateAIPanelProps {
  open: boolean
  onOpenChange: (o: boolean) => void
  context?: string
  onApply: (result: TemplateAIResult) => void
}

export function TemplateAIPanel({ open, onOpenChange, context, onApply }: TemplateAIPanelProps) {
  const [prompt, setPrompt] = useState("")
  const [loading, setLoading] = useState(false)
  const [result, setResult] = useState<string>("")
  const [parsedResult, setParsedResult] = useState<TemplateAIResult | null>(null)

  const handleGenerate = async () => {
    if (!prompt.trim()) { toast.error("أدخل وصفاً للنموذج المطلوب"); return }
    setLoading(true)
    setResult("")
    setParsedResult(null)

    try {
      const { data, error } = await supabase.functions.invoke("template-ai", {
        body: {
          prompt: prompt.trim(),
          context: context || "general",
          type: "suggest_template"
        }
      })

      if (error) throw error

      const text = data?.result || data?.content || ""
      setResult(text)

      // Try to parse structured result
      if (data?.structured) {
        setParsedResult(data.structured)
      }
    } catch (err: any) {
      console.error("AI error:", err)
      toast.error("فشل في الاتصال بالذكاء الاصطناعي")
    } finally {
      setLoading(false)
    }
  }

  const handleApply = () => {
    if (parsedResult) {
      onApply(parsedResult)
      onOpenChange(false)
      toast.success("تم تطبيق الاقتراح بنجاح")
    }
  }

  const presetPrompts = [
    "أنشئ نموذج محضر استلام أصول ثابتة شامل مع جميع الحقول اللازمة",
    "صمم نموذج جرد دوري للأصول مع حقول المطابقة والفروقات",
    "أنشئ نموذج طلب شطب/استبعاد أصل مع حقول التقييم واللجنة",
    "صمم نموذج نقل أصل بين الفروع مع حقول التتبع والموافقات",
  ]

  return (
    <Dialog open={open} onOpenChange={onOpenChange}>
      <DialogContent className="max-w-2xl max-h-[85vh] overflow-y-auto" dir="rtl">
        <DialogHeader>
          <DialogTitle className="flex items-center gap-2">
            <Sparkles className="h-5 w-5 text-amber-500" />
            مساعد القوالب الذكي
          </DialogTitle>
        </DialogHeader>

        <div className="space-y-4">
          <div className="space-y-2">
            <p className="text-sm text-muted-foreground">
              صف النموذج المطلوب وسيقوم الذكاء الاصطناعي باقتراح الحقول والتوقيعات والإعدادات المناسبة
            </p>
            <Textarea
              value={prompt}
              onChange={e => setPrompt(e.target.value)}
              placeholder="مثال: أريد نموذج محضر جرد أصول ثابتة يحتوي على بيانات الأصل والموقع وحالة المطابقة والفروقات..."
              rows={4}
            />
          </div>

          <div className="space-y-2">
            <p className="text-xs font-medium text-muted-foreground">اقتراحات سريعة:</p>
            <div className="flex flex-wrap gap-2">
              {presetPrompts.map((p, i) => (
                <Badge
                  key={i}
                  variant="outline"
                  className="cursor-pointer hover:bg-primary/10 text-[11px] transition-colors"
                  onClick={() => setPrompt(p)}
                >
                  {p.slice(0, 50)}...
                </Badge>
              ))}
            </div>
          </div>

          <Button onClick={handleGenerate} disabled={loading} className="w-full gap-2">
            {loading ? <Loader2 className="h-4 w-4 animate-spin" /> : <Sparkles className="h-4 w-4" />}
            {loading ? "جاري التوليد..." : "توليد اقتراح ذكي"}
          </Button>

          {result && (
            <>
              <Separator />
              <Card className="border-amber-500/20 bg-amber-500/5">
                <CardContent className="p-4">
                  <div className="flex items-center justify-between mb-3">
                    <h4 className="text-sm font-bold flex items-center gap-2">
                      <CheckCircle2 className="h-4 w-4 text-emerald-500" />
                      نتيجة الذكاء الاصطناعي
                    </h4>
                    <Button variant="ghost" size="sm" className="gap-1 text-xs" onClick={() => {
                      navigator.clipboard.writeText(result)
                      toast.success("تم النسخ")
                    }}>
                      <Copy className="h-3 w-3" /> نسخ
                    </Button>
                  </div>
                  <div className="text-sm whitespace-pre-wrap leading-relaxed bg-background/50 rounded-lg p-3 border max-h-60 overflow-y-auto">
                    {result}
                  </div>
                </CardContent>
              </Card>

              {parsedResult && (
                <Card className="border-primary/20">
                  <CardContent className="p-4 space-y-3">
                    <h4 className="text-sm font-bold flex items-center gap-2">
                      <FileText className="h-4 w-4 text-primary" />
                      بيانات مقترحة جاهزة للتطبيق
                    </h4>
                    {parsedResult.name && <p className="text-xs"><strong>الاسم:</strong> {parsedResult.name}</p>}
                    {parsedResult.fields && (
                      <div>
                        <p className="text-xs font-medium mb-1">الحقول ({parsedResult.fields.length}):</p>
                        <div className="flex flex-wrap gap-1">
                          {parsedResult.fields.map((f, i) => (
                            <Badge key={i} variant="secondary" className="text-[10px]">{f.label}</Badge>
                          ))}
                        </div>
                      </div>
                    )}
                    {parsedResult.signatories && (
                      <div>
                        <p className="text-xs font-medium mb-1">التوقيعات:</p>
                        <div className="flex flex-wrap gap-1">
                          {parsedResult.signatories.map((s, i) => (
                            <Badge key={i} variant="outline" className="text-[10px]">{s}</Badge>
                          ))}
                        </div>
                      </div>
                    )}
                  </CardContent>
                </Card>
              )}
            </>
          )}
        </div>

        <DialogFooter className="gap-2 pt-4">
          <Button variant="outline" onClick={() => onOpenChange(false)}>إغلاق</Button>
          {parsedResult && (
            <Button onClick={handleApply} className="gap-1">
              <CheckCircle2 className="h-4 w-4" /> تطبيق الاقتراح
            </Button>
          )}
        </DialogFooter>
      </DialogContent>
    </Dialog>
  )
}
